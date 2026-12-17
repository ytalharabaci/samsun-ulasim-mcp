// Sefer saatleri: sıradaki seferler, tüm hatların özet listesi, tramvay sıklığı. Saatler hep İstanbul saati.
import { getAllSchedules, getCatalog, getSchedule } from "./db.js";
import { trNormalize } from "./search.js";
import { ferryNext } from "./ferry.js";
import { CABLE_CAR_REF, FERRY_REF, fareRows, InputError, resolveLines, summary, TRAM_REF } from "./services.js";
import { cableCarStatusAt, DAY_LABEL, istanbulClock, nextDepartures, nextForAll, resolveQueryTime, tramHeadwayAt, whenOf } from "./time.js";

/**
 * Sıradaki seferler (İstanbul saati). Tramvay için sefer sıklığı, teleferik için açık/kapalı durumu,
 * feribot için iki iskelenin sıradaki kalkışları döner.
 * @param {D1Database} db
 * @param {string | number} ref hat ID'si, hat kodu, "tramvay", "teleferik" ya da "feribot"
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
	const when = whenOf(clock);
	const catalog = await getCatalog(db);

	if (trNormalize(String(ref)) === TRAM_REF) {
		return { mode: "tramvay", when, headway: tramHeadwayAt(catalog.tramHeadways, clock) };
	}
	if (trNormalize(String(ref)) === CABLE_CAR_REF) {
		return { mode: "teleferik", when, status: cableCarStatusAt(catalog.cableCar, clock) };
	}
	if (trNormalize(String(ref)) === FERRY_REF) {
		return { mode: "feribot", when, piers: ferryNext(catalog.ferry.piers, clock, limit) };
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
 * Tüm hatların sıradaki seferi (İstanbul saati): bugünün kalan ilk seferi, yoksa ertesi günün ilki.
 * D1'i taramaz; isolate belleğindeki sefer tablosundan hesaplanır.
 * @param {D1Database} db
 * @param {{ now?: Date }} [opts]
 */
export async function nextForAllLines(db, { now } = {}) {
	const clock = istanbulClock(now);
	const { dayLabel, ...when } = whenOf(clock);
	return { when, next: nextForAll(await getAllSchedules(db), clock) };
}

/**
 * Tüm hatların sefer tablosu (hat ID'si → gün tipi → saatler). Arayüz bunu bir kez alır ve "sıradaki sefer"i
 * kendisi hesaplar; veri sürümüne bağlı olduğu için ETag ile doğrulanır.
 * @param {D1Database} db
 */
export async function timetableAll(db) {
	return { lines: await getAllSchedules(db) };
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

/**
 * Deniz ulaşımı sayfası: feribot kalkış saatleri (her gün aynı), yolcu ve araç ücretleri, gece tarifesi çarpanı,
 * Samsunum gezi gemilerinin ücretleri. "Sıradaki kalkış"ı arayüz hesaplar; yanıt veri sürümüne bağlı (ETag).
 * @param {D1Database} db
 */
export async function ferryInfo(db) {
	const { ferry, tariffs } = await getCatalog(db);
	return {
		piers: ferry.piers,
		nightMultiplier: ferry.nightMultiplier,
		fares: { yolcu: fareRows(tariffs, "feribot"), arac: fareRows(tariffs, "feribot-arac").sort((a, b) => a.tam - b.tam), gemi: fareRows(tariffs, "gemi") },
	};
}
