// Deniz ulaşımı sayfasının saf yardımcıları. "Sıradaki kalkış" sunucudaki fonksiyonla tarayıcıda hesaplanır.
import { ferryNext } from "../worker/ferry.js";

export const ferryNow = (piers, clock, limit = 3) => ferryNext(piers, clock, limit);

const number = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

/** Gece tarifesi notu; çarpan D1'den gelir (panelden değişir). */
export const nightNote = (multiplier) =>
	multiplier ? `Sefer saatleri dışındaki geçişlerde gece tarifesi uygulanır: gündüz ücretinin ${number.format(multiplier)} katı.` : null;

/**
 * Samsunum gezi gemileri: kalkış yeri ve tur süresi (kaynak sitenin deniz araçları sayfası). Ücretler D1'de (tariffs, mode = gemi).
 * Sezonluk çalışır; sefer saati yayımlanmaz, doluluğa göre kalkar.
 */
export const SHIPS = [
	{ tier: "samsunum-1", name: "Samsunum-1", pier: "Samsun Limanı", duration: "1 saat 15 dakika" },
	{ tier: "samsunum-2", name: "Samsunum-2", pier: "Ayvacık", duration: "yaklaşık 1 saat" },
	{ tier: "samsunum-3", name: "Samsunum-3", pier: "Vezirköprü Kanyonu", duration: "1 saat 15 dakika" },
];
export const SHIPS_SEASON = "2026 sezonu sona erdi. Yeni sezonun saatleri açıklandığında burada yer alacak.";

/** Gemi + ücret satırı (yoksa null). @param {{ tier: string, tam: number, indirimli: number }[]} fares */
export const shipsWithFares = (fares) => SHIPS.map((s) => ({ ...s, fare: fares.find((f) => f.tier === s.tier) ?? null }));
