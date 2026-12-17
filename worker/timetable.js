// Sefer saatleri: sıradaki seferler, tüm hatların özet listesi, tramvay sıklığı. Saatler hep İstanbul saati.
import { getCatalog, getSchedule } from "./db.js";
import { trNormalize } from "./search.js";
import { CABLE_CAR_REF, fareRows, InputError, resolveLines, summary, TRAM_REF } from "./services.js";
import { cableCarStatusAt, istanbulClock, nextDayType, nextDepartures, resolveQueryTime, toMinutes, tramHeadwayAt } from "./time.js";

const DAY_LABEL = { hafta_ici: "Hafta içi", cumartesi: "Cumartesi", pazar: "Pazar" };

/**
 * Sıradaki seferler (İstanbul saati). Tramvay için sefer sıklığı, teleferik için açık/kapalı durumu döner.
 * @param {D1Database} db
 * @param {string | number} ref hat ID'si, hat kodu, "tramvay" ya da "teleferik"
 * @param {{ at?: string, day?: any, limit?: number, now?: Date }} [opts]
 */
export async function departures(db, ref, { at, day, limit = 5, now } = {}) {
	if (day && !DAY_LABEL[day]) throw new InputError("day: hafta_ici | cumartesi | pazar");
	let clock;
	try {
		clock = resolveQueryTime({ at, day, now });
	} catch (e) {
		throw new InputError(e.message);
	}
	const when = { date: clock.date, time: clock.time, dayType: clock.dayType, dayLabel: DAY_LABEL[clock.dayType], timezone: "Europe/Istanbul" };
	const catalog = await getCatalog(db);

	if (trNormalize(String(ref)) === TRAM_REF) {
		return { mode: "tramvay", when, headway: tramHeadwayAt(catalog.tramHeadways, clock) };
	}
	if (trNormalize(String(ref)) === CABLE_CAR_REF) {
		return { mode: "teleferik", when, status: cableCarStatusAt(catalog.cableCar, clock) };
	}

	const lines = resolveLines(catalog, ref);
	const directions = await Promise.all(
		lines.map(async (line) => {
			const schedule = await getSchedule(db, line.id);
			return {
				...summary(line),
				from: catalog.stops.get(line.start_stop_code)?.name ?? null,
				next: nextDepartures(schedule, clock, limit),
				today: schedule[clock.dayType],
				hasSchedule: Object.values(schedule).some((d) => d.length),
			};
		}),
	);
	return { mode: "otobus", when, directions };
}

/**
 * Tüm hatların sıradaki seferi (İstanbul saati). Liste ekranı için tek D1 batch'i:
 * bugünün kalan ilk seferi, yoksa ertesi günün ilk seferi. İkisi de yoksa hat sonuçta yer almaz.
 * @param {D1Database} db
 * @param {{ now?: Date }} [opts]
 */
export async function nextForAllLines(db, { now } = {}) {
	const clock = istanbulClock(now);
	const [today, tomorrow] = await db.batch([
		db.prepare("SELECT line_id, MIN(time) AS time FROM departures WHERE day_type = ? AND time >= ? GROUP BY line_id").bind(clock.dayType, clock.time),
		db.prepare("SELECT line_id, MIN(time) AS time FROM departures WHERE day_type = ? GROUP BY line_id").bind(nextDayType(clock.weekday)),
	]);
	const next = {};
	for (const r of tomorrow.results) next[r.line_id] = { time: r.time, inMinutes: 1440 - clock.minutes + toMinutes(r.time), tomorrow: true };
	for (const r of today.results) next[r.line_id] = { time: r.time, inMinutes: toMinutes(r.time) - clock.minutes, tomorrow: false };
	return { when: { date: clock.date, time: clock.time, dayType: clock.dayType, timezone: "Europe/Istanbul" }, next };
}

/** Tramvay sayfası: gün bazlı sefer sıklığı, panelden girilen istasyonlar ve kademe ücretleri. @param {D1Database} db */
export async function tramInfo(db) {
	const { tramHeadways, tramStations, tariffs } = await getCatalog(db);
	return {
		headways: tramHeadways,
		stations: tramStations,
		fares: fareRows(tariffs, "tramvay"),
	};
}

/**
 * Teleferik sayfası: çalışma saatleri, şu anki durum (İstanbul saati) ve ücretler.
 * @param {D1Database} db
 * @param {{ now?: Date }} [opts]
 */
export async function cableCarInfo(db, { now } = {}) {
	const { cableCar, tariffs } = await getCatalog(db);
	const clock = istanbulClock(now);
	return {
		when: { date: clock.date, time: clock.time, timezone: "Europe/Istanbul" },
		status: cableCarStatusAt(cableCar, clock),
		fares: fareRows(tariffs, "teleferik"),
	};
}
