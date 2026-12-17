// Altınkaya 55 feribotu (Kayıkbaşı ↔ Kuruçay): saf fonksiyonlar. Kalkış saatleri her gün aynı, saatler İstanbul saati.
import { nextDepartures } from "./time.js";

/** İskeleler, kalkış yönüyle. Sıra sabit: sayfada ve MCP'de önce Kayıkbaşı. */
export const PIERS = {
	kayikbasi: { name: "Kayıkbaşı", to: "Kuruçay" },
	kurucay: { name: "Kuruçay", to: "Kayıkbaşı" },
};

export const FERRY_SQL = "SELECT pier, time FROM ferry_departures ORDER BY pier, time";
/** Sefer saatleri dışındaki geçişlerde gündüz ücretinin bu katı alınır (settings, panelden değişir). */
export const FERRY_MULTIPLIER_SQL = "SELECT value FROM settings WHERE key = 'ferry_night_multiplier'";

/** İki sorgunun sonucu → { piers, nightMultiplier } @param {any[]} departureRows @param {{ value: string }[]} multiplierRows */
export const ferryData = (departureRows, multiplierRows) => ({
	piers: ferryPiers(departureRows),
	nightMultiplier: multiplierRows[0] ? Number(multiplierRows[0].value) : null,
});

/**
 * D1 satırları → iskele başına sıralı kalkış saatleri.
 * @param {{ pier: string, time: string }[]} rows
 */
export function ferryPiers(rows) {
	return Object.entries(PIERS).map(([id, p]) => ({
		id,
		...p,
		times: rows
			.filter((r) => r.pier === id)
			.map((r) => r.time)
			.sort(),
	}));
}

/**
 * İskele başına sıradaki kalkışlar. Saatler her gün aynı olduğu için üç gün tipine de aynı liste verilir;
 * günün son seferinden sonra ertesi günün ilk seferlerine geçilir.
 * @param {ReturnType<typeof ferryPiers>} piers
 * @param {{ minutes: number, weekday: number, dayType: string }} clock
 */
export function ferryNext(piers, clock, limit = 3) {
	return piers.map((p) => ({ ...p, next: nextDepartures({ hafta_ici: p.times, cumartesi: p.times, pazar: p.times }, clock, limit) }));
}
