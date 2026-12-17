// Havalimanı servisi (Samair): REST ve MCP'nin ortak iş mantığı. Saatler İstanbul saati.
import { addDays, matchAirportStops, nextShuttles } from "./airport.js";
import { cached } from "./db.js";
import { InputError, NotFoundError } from "./services.js";
import { resolveQueryTime } from "./time.js";

/** Güncel sefer saatleri ve rezervasyon: veri tek seferlik derlendiği için kaynağa yönlendirilir. */
export const SAMAIR_URL = "https://samair.samsun.bel.tr/seferler";
const LINE_CODES = ["H1", "H2", "H3", "H4"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Hatlar, sıralı duraklar ve güzergâh. data_version anahtarlı önbellekte. @param {D1Database} db */
export function airportLines(db) {
	return cached(db, "airport-lines", async () => {
		const [lines, stops] = await db.batch([
			db.prepare("SELECT code, name, color, shape FROM airport_lines ORDER BY code"),
			db.prepare("SELECT line_code, seq, code, name, lat, lng, fare FROM airport_stops ORDER BY line_code, seq"),
		]);
		return lines.results.map((l) => ({
			code: l.code,
			name: l.name,
			color: l.color,
			shape: JSON.parse(l.shape),
			stops: stops.results.filter((s) => s.line_code === l.code).map(({ line_code, ...s }) => s),
		}));
	});
}

/**
 * Sorgu anı. `date` verilirse o günün `at` saati (yoksa 00:00), verilmezse resolveQueryTime.
 * @param {{ date?: string, at?: string, now?: Date }} opts
 */
function queryClock({ date, at, now }) {
	if (date && !DATE.test(date)) throw new InputError("date: YYYY-MM-DD");
	let clock;
	try {
		clock = resolveQueryTime({ at: at || (date ? "00:00" : undefined), now });
	} catch (e) {
		throw new InputError(e.message);
	}
	return date ? { ...clock, date } : clock;
}

/**
 * Sıradaki servisler, isteğe bağlı hat ya da biniş durağı (ad) filtresiyle.
 * Sefer yoksa `lastDate` elimizdeki son sefer tarihini söyler (veri tek seferlik).
 * @param {D1Database} db
 * @param {{ line?: string, from?: string, date?: string, at?: string, limit?: number, now?: Date }} [opts]
 */
export async function airportNext(db, { line, from, date, at, limit = 5, now } = {}) {
	const code = line?.toUpperCase();
	if (code && !LINE_CODES.includes(code)) throw new InputError("line: H1 | H2 | H3 | H4");
	const clock = queryClock({ date, at, now });
	const lines = await airportLines(db);
	const matches = from ? matchAirportStops(lines, from) : null;
	if (matches && !matches.length) throw new NotFoundError(`"${from}" adında bir havalimanı servisi durağı yok.`);

	const [trips, last] = await db.batch([
		db.prepare("SELECT line_code AS line, date, depart, arrive, airlines, flights FROM airport_trips WHERE date IN (?, ?)").bind(clock.date, addDays(clock.date, 1)),
		db.prepare("SELECT MAX(date) AS date FROM airport_trips"),
	]);
	const lineCodes = code ? [code] : matches ? [...new Set(matches.map((m) => m.line.code))] : LINE_CODES;
	const next = nextShuttles(
		trips.results.filter((t) => lineCodes.includes(t.line)),
		clock,
		{ limit },
	);
	return {
		when: { date: clock.date, time: clock.time, timezone: "Europe/Istanbul" },
		matches,
		next,
		lastDate: last.results[0]?.date ?? null,
		source: SAMAIR_URL,
	};
}

/**
 * Bir günün (days = 2 ise ertesi günün de) tüm seferleri. Sayfa bunu bir kez alır, listeyi ve "sıradaki"yi kendisi kurar.
 * @param {D1Database} db
 * @param {{ date?: string, days?: number, now?: Date }} [opts]
 */
export async function airportTrips(db, { date, days = 1, now } = {}) {
	if (days !== 1 && days !== 2) throw new InputError("days: 1 | 2");
	const clock = queryClock({ date, now });
	const [trips, last] = await db.batch([
		db
			.prepare("SELECT line_code AS line, date, depart, arrive, airlines, flights FROM airport_trips WHERE date BETWEEN ? AND ? ORDER BY date, depart, line_code")
			.bind(clock.date, addDays(clock.date, days - 1)),
		db.prepare("SELECT MAX(date) AS date FROM airport_trips"),
	]);
	return {
		when: { date: clock.date, time: clock.time, timezone: "Europe/Istanbul" },
		trips: trips.results,
		lastDate: last.results[0]?.date ?? null,
		source: SAMAIR_URL,
	};
}
