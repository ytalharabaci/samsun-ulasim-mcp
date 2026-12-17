// Havalimanı servisi verisi ↔ D1: bundle import'u, yedek ve seed-remote --only-airport aynı ifadeleri kullanır.
import { insertMany } from "./importer.js";

/**
 * airport bölümünü yazan ifadeler. Önce eski veri silinir (çocuk tablolar önce).
 * @param {D1Database} db
 * @param {{ lines: any[], trips: any[] }} airport
 */
export function airportStatements(db, airport) {
	return [
		...["airport_trips", "airport_stops", "airport_lines"].map((t) => db.prepare(`DELETE FROM ${t}`)),
		...insertMany(db, "airport_lines", ["code", "name", "color", "shape"], airport.lines.map((l) => [l.code, l.name, l.color, JSON.stringify(l.shape)])),
		...insertMany(
			db,
			"airport_stops",
			["line_code", "seq", "code", "name", "lat", "lng", "fare"],
			airport.lines.flatMap((l) => l.stops.map((s) => [l.code, s.seq, s.code, s.name, s.lat, s.lng, s.fare])),
		),
		...insertMany(
			db,
			"airport_trips",
			["line_code", "date", "depart", "arrive", "airlines", "flights"],
			airport.trips.map((t) => [t.line, t.date, t.depart, t.arrive, t.airlines, t.flights]),
		),
	];
}

/** D1 → bundle'ın airport bölümü (yedek için). @param {D1Database} db */
export async function exportAirport(db) {
	const [lines, stops, trips] = await db.batch([
		db.prepare("SELECT code, name, color, shape FROM airport_lines ORDER BY code"),
		db.prepare("SELECT line_code, seq, code, name, lat, lng, fare FROM airport_stops ORDER BY line_code, seq"),
		db.prepare("SELECT line_code, date, depart, arrive, airlines, flights FROM airport_trips ORDER BY date, depart"),
	]);
	return {
		lines: lines.results.map((l) => ({
			code: l.code,
			name: l.name,
			color: l.color,
			shape: JSON.parse(l.shape),
			stops: stops.results.filter((s) => s.line_code === l.code).map(({ line_code, ...s }) => s),
		})),
		trips: trips.results.map(({ line_code, ...t }) => ({ line: line_code, ...t })),
	};
}
