// D1 ↔ R2 yedekleme. Yedek, parse çıktısıyla aynı "bundle" formatındadır (+ tramStations, announcements, faq),
// böylece geri yükleme de importBundle ile tek atomik batch olarak yapılır.
import { CABLE_CAR_SQL, cableCarHours } from "./db.js";
import { exportAirport } from "./airport-import.js";
import { FERRY_MULTIPLIER_SQL, FERRY_SQL, ferryData } from "./ferry.js";
import { fileKey } from "./files.js";

export const BACKUP_PREFIX = "backups/";

/**
 * D1'in tamamını bundle formatında dışa aktarır.
 * @param {D1Database} db
 */
export async function exportBundle(db) {
	const [lines, stops, lineStops, shapes, departures, tariffs, rules, headways, stations, cableCar, ferryRows, ferryMultiplier, announcements, faq] = await db.batch([
		db.prepare("SELECT * FROM lines ORDER BY id"),
		db.prepare("SELECT code, name, lat, lng FROM stops"),
		db.prepare("SELECT line_id, stop_code FROM line_stops ORDER BY line_id, seq"),
		db.prepare("SELECT line_id, coords FROM line_shapes"),
		db.prepare("SELECT line_id, day_type, time, has_footnote FROM departures ORDER BY line_id, day_type, time"),
		db.prepare("SELECT mode, tier, label, full, reduced FROM tariffs"),
		db.prepare("SELECT key, value FROM transfer_rules"),
		db.prepare("SELECT * FROM tram_headways"),
		db.prepare("SELECT seq, name, lat, lng, zone FROM tram_stations ORDER BY seq"),
		db.prepare(CABLE_CAR_SQL),
		db.prepare(FERRY_SQL),
		db.prepare(FERRY_MULTIPLIER_SQL),
		db.prepare("SELECT * FROM announcements ORDER BY id"),
		db.prepare("SELECT seq, question, answer FROM faq ORDER BY seq"),
	]);

	const stopName = new Map(stops.results.map((s) => [s.code, s.name]));
	const ref = (code) => (code ? { code, name: stopName.get(code) ?? "" } : null);
	const byLine = (rows, pick) => {
		const m = new Map();
		for (const r of rows) {
			if (!m.has(r.line_id)) m.set(r.line_id, []);
			m.get(r.line_id).push(pick(r));
		}
		return m;
	};
	const stopCodes = byLine(lineStops.results, (r) => r.stop_code);
	const shapeOf = new Map(shapes.results.map((s) => [s.line_id, JSON.parse(s.coords)]));

	const airport = await exportAirport(db);

	return {
		generatedAt: new Date().toISOString(),
		source: "d1-export",
		lines: lines.results.map((l) => ({
			id: l.id,
			code: l.code,
			name: l.name,
			mode: l.mode,
			category: l.category,
			isNight: Boolean(l.is_night),
			fareFull: l.fare_full,
			fareReduced: l.fare_reduced,
			startStop: ref(l.start_stop_code),
			endStop: ref(l.end_stop_code),
			landmarks: JSON.parse(l.landmarks),
			pdfFile: l.pdf_key ? l.pdf_key.replace(/^pdfs\//, "") : null,
			stopCodes: stopCodes.get(l.id) ?? [],
			shape: shapeOf.get(l.id) ?? [],
		})),
		stops: stops.results,
		departures: departures.results.map((d) => ({ lineId: d.line_id, dayType: d.day_type, time: d.time, hasFootnote: Boolean(d.has_footnote) })),
		tariffs: tariffs.results,
		transferRules: Object.fromEntries(rules.results.map((r) => [r.key, r.value])),
		tramHeadways: headways.results.map((h) => ({
			dayType: h.day_type,
			fromTime: h.from_time,
			toTime: h.to_time,
			direction: h.direction,
			segment: h.segment,
			minutes: h.minutes,
		})),
		tramStations: stations.results,
		cableCar: cableCarHours(cableCar.results),
		ferry: ferryBundle(ferryData(ferryRows.results, ferryMultiplier.results)),
		airport,
		// Panel içeriği: görseller R2'de kalır, burada yalnızca anahtarları var
		announcements: announcements.results,
		faq: faq.results,
	};
}

/** Katalogdaki feribot verisi → bundle biçimi ({ departures: { iskele: saatler }, nightMultiplier }) */
const ferryBundle = ({ piers, nightMultiplier }) => ({ departures: Object.fromEntries(piers.map((p) => [p.id, p.times])), nightMultiplier });

/**
 * Yedeği R2'ye yazar. Dönen anahtar mantıksaldır (ortam öneki yok); R2'de fileKey ile öneklenir.
 * @param {D1Database} db
 * @param {{ FILES: R2Bucket, FILES_PREFIX?: string }} env
 * @param {string} [by] yedeği alanın e-postası (metadata)
 */
export async function createBackup(db, env, by = "") {
	const bundle = await exportBundle(db);
	const key = `${BACKUP_PREFIX}${bundle.generatedAt.replace(/[:.]/g, "-")}.json`;
	const body = JSON.stringify(bundle);
	await env.FILES.put(fileKey(env, key), body, {
		httpMetadata: { contentType: "application/json" },
		customMetadata: { by, lines: String(bundle.lines.length) },
	});
	return { key, size: body.length, lines: bundle.lines.length };
}

/** @param {{ FILES: R2Bucket, FILES_PREFIX?: string }} env */
export async function listBackups(env) {
	const prefix = fileKey(env, BACKUP_PREFIX);
	const { objects } = await env.FILES.list({ prefix, include: ["customMetadata"] });
	return objects
		.map((o) => ({ key: BACKUP_PREFIX + o.key.slice(prefix.length), size: o.size, uploaded: o.uploaded.toISOString(), by: o.customMetadata?.by ?? "", lines: Number(o.customMetadata?.lines ?? 0) }))
		.sort((a, b) => b.uploaded.localeCompare(a.uploaded));
}
