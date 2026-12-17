import { airportStatements } from "./airport-import.js";
import { trNormalize } from "./search.js";

// D1: statement başına en fazla 100 bağlı parametre.
const MAX_PARAMS = 100;

/**
 * Çok satırlı INSERT statement'ları üretir, her biri parametre limitinin altında kalır.
 * @param {D1Database} db
 * @param {string} table
 * @param {string[]} cols
 * @param {unknown[][]} rows
 */
export function insertMany(db, table, cols, rows) {
	const perStmt = Math.floor(MAX_PARAMS / cols.length);
	const tuple = `(${cols.map(() => "?").join(",")})`;
	const stmts = [];
	for (let i = 0; i < rows.length; i += perStmt) {
		const chunk = rows.slice(i, i + perStmt);
		const sql = `INSERT INTO ${table} (${cols.join(",")}) VALUES ${chunk.map(() => tuple).join(",")}`;
		stmts.push(db.prepare(sql).bind(...chunk.flat()));
	}
	return stmts;
}

const UPSERT_SETTING = "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value";

/**
 * parse çıktısını (bundle.json) D1'e yükler. Tek bir batch = tek transaction:
 * ya hepsi yazılır ya hiçbiri. Panelden girilen tramvay istasyonlarına dokunulmaz.
 * @param {D1Database} db
 * @param {any} bundle
 */
export async function importBundle(db, bundle) {
	const { lines, stops, departures, tariffs, transferRules, tramHeadways } = bundle;
	if (!Array.isArray(lines) || !lines.length) throw new Error("Geçersiz bundle: hat listesi boş");

	const stmts = [
		// Çocuk tablolar önce (foreign key)
		...["line_stops", "line_shapes", "departures", "lines", "stops", "tariffs", "transfer_rules", "tram_headways"].map(
			(t) => db.prepare(`DELETE FROM ${t}`),
		),

		...insertMany(
			db,
			"stops",
			["code", "name", "name_norm", "lat", "lng"],
			stops.map((s) => [s.code, s.name, trNormalize(s.name), s.lat, s.lng]),
		),

		...insertMany(
			db,
			"lines",
			[
				"id", "code", "name", "name_norm", "mode", "category", "is_night", "fare_full", "fare_reduced",
				"start_stop_code", "end_stop_code", "landmarks", "landmarks_norm", "pdf_key",
			],
			lines.map((l) => [
				l.id,
				l.code,
				l.name,
				trNormalize(`${l.code} ${l.name}`),
				l.mode,
				l.category,
				l.isNight ? 1 : 0,
				l.fareFull,
				l.fareReduced,
				l.startStop?.code ?? null,
				l.endStop?.code ?? null,
				JSON.stringify(l.landmarks),
				trNormalize(l.landmarks.join(" ")),
				l.pdfFile ? `pdfs/${l.pdfFile}` : null,
			]),
		),

		...insertMany(
			db,
			"line_stops",
			["line_id", "seq", "stop_code"],
			lines.flatMap((l) => l.stopCodes.map((code, i) => [l.id, i, code])),
		),

		// Geometri satırları uzun: her biri kendi statement'ında (100 KB SQL limiti parametreye işlemez)
		...lines
			.filter((l) => l.shape.length)
			.map((l) => db.prepare("INSERT INTO line_shapes (line_id, coords) VALUES (?, ?)").bind(l.id, JSON.stringify(l.shape))),

		...insertMany(
			db,
			"departures",
			["line_id", "day_type", "time", "has_footnote"],
			departures.map((d) => [d.lineId, d.dayType, d.time, d.hasFootnote ? 1 : 0]),
		),

		...insertMany(
			db,
			"tariffs",
			["mode", "tier", "label", "full", "reduced"],
			tariffs.map((t) => [t.mode, t.tier, t.label, t.full, t.reduced]),
		),

		...insertMany(db, "transfer_rules", ["key", "value"], Object.entries(transferRules)),

		...insertMany(
			db,
			"tram_headways",
			["day_type", "from_time", "to_time", "direction", "segment", "minutes"],
			tramHeadways.map((h) => [h.dayType, h.fromTime, h.toTime, h.direction, h.segment, h.minutes]),
		),

		// Yedekten geri yüklemede tramvay istasyonları da gelir; parse çıktısında yoktur, o zaman dokunulmaz.
		...(Array.isArray(bundle.tramStations)
			? [
					db.prepare("DELETE FROM tram_stations"),
					...insertMany(
						db,
						"tram_stations",
						["seq", "name", "lat", "lng", "zone"],
						bundle.tramStations.map((s) => [s.seq, s.name, s.lat ?? null, s.lng ?? null, s.zone ?? null]),
					),
				]
			: []),

		// Duyurular ve SSS de yalnızca yedekte var; parse çıktısıyla gelen import onlara dokunmaz.
		...(Array.isArray(bundle.announcements)
			? [
					db.prepare("DELETE FROM announcements"),
					...insertMany(
						db,
						"announcements",
						["id", "title", "summary", "body", "image_key", "line_code", "published", "published_at", "created_at", "updated_at"],
						bundle.announcements.map((a) => [a.id, a.title, a.summary, a.body, a.image_key ?? null, a.line_code ?? null, a.published, a.published_at, a.created_at, a.updated_at]),
					),
				]
			: []),
		...(Array.isArray(bundle.faq)
			? [db.prepare("DELETE FROM faq"), ...insertMany(db, "faq", ["seq", "question", "answer"], bundle.faq.map((f) => [f.seq, f.question, f.answer]))]
			: []),

		// Havalimanı servisi (eski bundle'larda yok; o zaman mevcut veri kalır)
		...(bundle.airport ? airportStatements(db, bundle.airport) : []),

		// Feribot kalkışları ve gece çarpanı (eski bundle'larda yok; o zaman mevcut veri kalır)
		...(bundle.ferry?.departures
			? [
					db.prepare("DELETE FROM ferry_departures"),
					...insertMany(
						db,
						"ferry_departures",
						["pier", "time"],
						Object.entries(bundle.ferry.departures).flatMap(([pier, times]) => times.map((t) => [pier, t])),
					),
					...(bundle.ferry.nightMultiplier ? [db.prepare(UPSERT_SETTING).bind("ferry_night_multiplier", String(bundle.ferry.nightMultiplier))] : []),
				]
			: []),

		// Teleferik çalışma saatleri (eski bundle'larda yok; o zaman mevcut değerler kalır)
		...(bundle.cableCar?.open && bundle.cableCar?.close
			? [
					db.prepare(UPSERT_SETTING).bind("cable_car_open", bundle.cableCar.open),
					db.prepare(UPSERT_SETTING).bind("cable_car_close", bundle.cableCar.close),
				]
			: []),

		bumpVersion(db),
		db
			.prepare("INSERT INTO settings (key, value) VALUES ('last_import', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value")
			.bind(new Date().toISOString()),
		// Verinin derlendiği an (footer'daki "Veri tarihi")
		db
			.prepare("INSERT INTO settings (key, value) VALUES ('data_date', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value")
			.bind(bundle.generatedAt ?? new Date().toISOString()),
	];

	await db.batch(stmts);

	return {
		lines: lines.length,
		stops: stops.length,
		departures: departures.length,
		statements: stmts.length,
	};
}

/**
 * data_version'ı artırır: okuma önbellekleri bu değere göre anahtarlanır, böylece eskiler kendiliğinden düşer.
 * @param {D1Database} db
 */
export function bumpVersion(db) {
	return db.prepare("UPDATE settings SET value = CAST(value AS INTEGER) + 1 WHERE key = 'data_version'");
}
