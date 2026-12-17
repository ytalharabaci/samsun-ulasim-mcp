// "Şu an"a bağlı hesaplar tarayıcıda yapılır: veri bir kez alınır, saat ilerledikçe yalnızca yeniden hesaplanır
// (her dakika sunucuya istek gitmez). Sunucudaki saf fonksiyonların aynısı kullanılır; saat her zaman İstanbul saati.
import { nextShuttles } from "../worker/airport.js";
import { cableCarStatusAt, nextDepartures, TZ, tramHeadwayAt, whenOf } from "../worker/time.js";

const EMPTY = { hafta_ici: [], cumartesi: [], pazar: [] };

/**
 * Hat detayı: sıradaki seferler, saatin gün tipindeki liste, tarife var mı.
 * @param {Record<string, string[]> | undefined} schedule
 * @param {ReturnType<import("../worker/time.js").istanbulClock>} clock
 */
export function lineNow(schedule = EMPTY, clock, limit = 3) {
	return {
		next: nextDepartures(schedule, clock, limit),
		today: schedule[clock.dayType] ?? [],
		hasSchedule: Object.values(schedule).some((d) => d.length > 0),
	};
}

/** Tramvayın şu anki sıklığı; /api/tram/departures yanıtıyla aynı şekil. */
export const tramNow = (headways, clock) => ({ when: whenOf(clock), headway: tramHeadwayAt(headways, clock) });

/** Teleferik açık mı; saatler /api/cable-car yanıtındaki status'tan gelir. */
export const cableCarNow = ({ open, close }, clock) => cableCarStatusAt({ open, close }, clock);

/** Havalimanı servisi: bugünün kalanları, sonra yarınınkiler; /api/airport/next yanıtıyla aynı şekil. */
export const shuttlesNow = (trips, clock, limit) => ({
	when: { date: clock.date, time: clock.time, timezone: TZ },
	next: nextShuttles(trips, clock, { limit }),
});
