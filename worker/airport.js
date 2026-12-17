// Havalimanı servisi (Samair): saf fonksiyonlar. Seferler tarih bazlıdır (uçuşlara göre), saatler İstanbul saati.
import { trNormalize } from "./search.js";
import { toMinutes } from "./time.js";

/** "2026-12-31" + 1 → "2027-01-01" (UTC üzerinden, saat dilimi kayması yok) */
export function addDays(date, n) {
	const d = new Date(`${date}T00:00:00Z`);
	d.setUTCDate(d.getUTCDate() + n);
	return d.toISOString().slice(0, 10);
}

/**
 * Sıradaki servisler: bugünün kalanları, sonra yarınınkiler. Kalkış hattın ilk durağındandır.
 * @param {{ line: string, date: string, depart: string }[]} trips
 * @param {{ date: string, time: string, minutes: number }} clock
 * @param {{ line?: string, limit?: number }} [opts]
 */
export function nextShuttles(trips, clock, { line, limit = 5 } = {}) {
	const tomorrow = addDays(clock.date, 1);
	const pick = (date) =>
		trips.filter((t) => t.date === date && (!line || t.line === line)).sort((a, b) => a.depart.localeCompare(b.depart));
	return [
		...pick(clock.date)
			.filter((t) => t.depart >= clock.time)
			.map((t) => ({ ...t, tomorrow: false, inMinutes: toMinutes(t.depart) - clock.minutes })),
		...pick(tomorrow).map((t) => ({ ...t, tomorrow: true, inMinutes: 1440 - clock.minutes + toMinutes(t.depart) })),
	].slice(0, limit);
}

/**
 * Durak adına göre servis durakları. Ücreti olmayan son durak (havalimanı) binilen durak sayılmaz.
 * @param {{ code: string, name: string, stops: { name: string, fare: number | null }[] }[]} lines
 * @param {string} query
 */
export function matchAirportStops(lines, query) {
	const q = trNormalize(query);
	if (!q) return [];
	return lines.flatMap((l) =>
		l.stops.filter((s) => s.fare != null && trNormalize(s.name).includes(q)).map((stop) => ({ line: { code: l.code, name: l.name }, stop })),
	);
}
