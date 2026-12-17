// D1 erişimi + isolate içi önbellek. Okuma verisi küçük (80 hat, ~1500 durak) ve nadiren değişir:
// katalog tek batch ile okunur ve data_version'a göre bellekte tutulur. Panel her yazmada
// data_version'ı artırır; versiyon en fazla VERSION_TTL_MS'de bir kontrol edilir.

import { FERRY_MULTIPLIER_SQL, FERRY_SQL, ferryData } from "./ferry.js";

const VERSION_TTL_MS = 10_000;
const MAX_LINE_CACHE = 200;

let versionMemo = { value: 0, checkedAt: 0 };
/** @type {{ version: number, data: Catalog } | null} */
let catalogMemo = null;
/** @type {Map<string, any>} */
const lineCache = new Map();

/** Teleferik çalışma saatleri settings tablosunda bu anahtarlarla durur. */
export const CABLE_CAR_SQL = "SELECT key, value FROM settings WHERE key IN ('cable_car_open', 'cable_car_close')";

/** settings satırları → { open, close } (girilmemişse null) @param {{ key: string, value: string }[]} rows */
export function cableCarHours(rows) {
	const get = (key) => rows.find((r) => r.key === key)?.value ?? null;
	return { open: get("cable_car_open"), close: get("cable_car_close") };
}

/** @param {D1Database} db */
export async function getVersion(db) {
	const now = Date.now();
	if (now - versionMemo.checkedAt < VERSION_TTL_MS) return versionMemo.value;
	const row = await db.prepare("SELECT value FROM settings WHERE key = 'data_version'").first();
	versionMemo = { value: Number(row?.value ?? 0), checkedAt: now };
	return versionMemo.value;
}

/** Yazma işlemlerinden sonra çağrılır: bu isolate'te önbellek hemen düşer. */
export function invalidate() {
	versionMemo = { value: 0, checkedAt: 0 };
	catalogMemo = null;
	lineCache.clear();
}

/**
 * @typedef {object} Catalog
 * @property {any[]} lines
 * @property {Map<number, any>} linesById
 * @property {Map<string, any>} stops
 * @property {Map<number, string[]>} lineStops
 * @property {any[]} tariffs
 * @property {Record<string, number>} rules
 * @property {any[]} tramHeadways
 * @property {any[]} tramStations
 * @property {{ open: string | null, close: string | null }} cableCar
 * @property {ReturnType<typeof ferryData>} ferry
 * @property {number} version
 */

/** @param {D1Database} db @returns {Promise<Catalog>} */
export async function getCatalog(db) {
	const version = await getVersion(db);
	if (catalogMemo?.version === version) return catalogMemo.data;

	const [lines, stops, lineStops, tariffs, rules, headways, stations, cableCar, ferryRows, ferryMultiplier] = await db.batch([
		db.prepare(
			"SELECT id, code, name, name_norm, mode, category, is_night, fare_full, fare_reduced, start_stop_code, end_stop_code, landmarks, landmarks_norm, pdf_key FROM lines",
		),
		db.prepare("SELECT code, name, name_norm, lat, lng FROM stops"),
		db.prepare("SELECT line_id, stop_code FROM line_stops ORDER BY line_id, seq"),
		db.prepare("SELECT mode, tier, label, full, reduced FROM tariffs"),
		db.prepare("SELECT key, value FROM transfer_rules"),
		db.prepare("SELECT day_type, from_time, to_time, direction, segment, minutes FROM tram_headways"),
		db.prepare("SELECT seq, name, lat, lng, zone FROM tram_stations ORDER BY seq"),
		db.prepare(CABLE_CAR_SQL),
		db.prepare(FERRY_SQL),
		db.prepare(FERRY_MULTIPLIER_SQL),
	]);

	const lineStopMap = new Map();
	for (const r of lineStops.results) {
		if (!lineStopMap.has(r.line_id)) lineStopMap.set(r.line_id, []);
		lineStopMap.get(r.line_id).push(r.stop_code);
	}

	const lineRows = lines.results.map((l) => ({ ...l, landmarks: JSON.parse(l.landmarks) }));
	/** @type {Catalog} */
	const data = {
		version,
		lines: lineRows,
		linesById: new Map(lineRows.map((l) => [l.id, l])),
		stops: new Map(stops.results.map((s) => [s.code, s])),
		lineStops: lineStopMap,
		tariffs: tariffs.results,
		rules: Object.fromEntries(rules.results.map((r) => [r.key, r.value])),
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
		ferry: ferryData(ferryRows.results, ferryMultiplier.results),
	};
	catalogMemo = { version, data };
	return data;
}

/** Versiyon anahtarlı küçük LRU benzeri önbellek. */
export async function cached(db, key, load) {
	const version = await getVersion(db);
	const k = `${version}:${key}`;
	if (lineCache.has(k)) return lineCache.get(k);
	const value = await load();
	if (lineCache.size >= MAX_LINE_CACHE) lineCache.delete(lineCache.keys().next().value);
	lineCache.set(k, value);
	return value;
}

/**
 * Hattın tüm sefer saatleri, gün tipine göre.
 * @param {D1Database} db
 * @param {number} lineId
 * @returns {Promise<Record<"hafta_ici" | "cumartesi" | "pazar", string[]>>}
 */
export function getSchedule(db, lineId) {
	return cached(db, `schedule:${lineId}`, async () => {
		const { results } = await db
			.prepare("SELECT day_type, time FROM departures WHERE line_id = ? ORDER BY time")
			.bind(lineId)
			.all();
		const out = { hafta_ici: [], cumartesi: [], pazar: [] };
		for (const r of results) out[r.day_type].push(r.time);
		return out;
	});
}

/**
 * Tüm hatların sefer saatleri (hat ID'si → gün tipi → saatler). İsolate başına, veri sürümü başına bir kez okunur
 * (~4.400 satır); sonraki her "sıradaki sefer" listesi bellekten hesaplanır.
 * @param {D1Database} db
 */
export function getAllSchedules(db) {
	return cached(db, "schedules", async () => {
		// Birincil anahtar sırası (line_id, day_type, time): sıralama için ayrı tarama yok, her satır bir kez okunur.
		const { results } = await db.prepare("SELECT line_id, day_type, time FROM departures ORDER BY line_id, day_type, time").all();
		const out = {};
		for (const r of results) {
			out[r.line_id] ??= { hafta_ici: [], cumartesi: [], pazar: [] };
			out[r.line_id][r.day_type].push(r.time);
		}
		return out;
	});
}

/**
 * Hattın rota geometrisi: [[[lat, lng], ...], ...]
 * @param {D1Database} db
 * @param {number} lineId
 */
export function getShape(db, lineId) {
	return cached(db, `shape:${lineId}`, async () => {
		const row = await db.prepare("SELECT coords FROM line_shapes WHERE line_id = ?").bind(lineId).first();
		return row ? JSON.parse(row.coords) : [];
	});
}
