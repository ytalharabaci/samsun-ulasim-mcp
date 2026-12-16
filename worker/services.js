// REST API ve MCP'nin ortak iş mantığı. İki arayüz de yalnızca bu fonksiyonları çağırır.
import { getCatalog, getSchedule, getShape } from "./db.js";
import { busFare, calculateFare, tramFare } from "./fare.js";
import { searchLines, searchStops, trNormalize } from "./search.js";
import { nextDepartures, resolveQueryTime, tramHeadwayAt } from "./time.js";

export class NotFoundError extends Error {}
export class InputError extends Error {}

export const TRAM_REF = "tramvay";
const DAY_LABEL = { hafta_ici: "Hafta içi", cumartesi: "Cumartesi", pazar: "Pazar" };

/** Liste görünümü için kısa hat özeti */
const summary = (l) => ({
	id: l.id,
	code: l.code,
	name: l.name,
	category: l.category,
	isNight: Boolean(l.is_night),
});

/**
 * Hat referansını çözer: sitenin sayısal ID'si ya da hat kodu ("R4", "12").
 * Bir kod genelde iki yönü (iki hattı) karşılar, bu yüzden dizi döner.
 * @param {import("./db.js").Catalog} catalog
 * @param {string | number} ref
 */
export function resolveLines(catalog, ref) {
	const s = String(ref).trim();
	if (/^\d+$/.test(s) && catalog.linesById.has(Number(s))) return [catalog.linesById.get(Number(s))];
	const code = trNormalize(s);
	const byCode = catalog.lines.filter((l) => l.code && trNormalize(l.code) === code);
	if (byCode.length) return byCode.sort((a, b) => a.id - b.id);
	throw new NotFoundError(`Hat bulunamadı: ${s}`);
}

/** @param {D1Database} db @param {string} q */
export async function findLines(db, q, limit = 20) {
	const catalog = await getCatalog(db);
	// Boş sorgu: tüm hatlar (ana sayfa listesi)
	if (!trNormalize(q)) {
		return catalog.lines
			.map(summary)
			.sort((a, b) => a.code.localeCompare(b.code, "tr", { numeric: true }) || a.id - b.id);
	}
	return searchLines(catalog, q, limit).map(({ line, match, matchedStop }) => ({
		...summary(line),
		match,
		...(matchedStop && { matchedStop }),
	}));
}

/** @param {D1Database} db @param {string} q */
export async function findStops(db, q, limit = 20) {
	const catalog = await getCatalog(db);
	return searchStops(catalog, q, limit).map(({ code, name, lat, lng }) => ({ code, name, lat, lng }));
}

/** Hattın ücreti (tam + indirimli) ve kaynağı */
function lineFares(line, tariffs) {
	const full = busFare(line, tariffs, "tam");
	const reduced = busFare(line, tariffs, "indirimli");
	return { tam: full.fare, indirimli: reduced.fare, source: full.source };
}

/**
 * Hat detayı: güzergâh, duraklar, ücret, opsiyonel geometri.
 * @param {D1Database} db
 * @param {number} id
 * @param {{ shape?: boolean }} [opts]
 */
export async function lineDetail(db, id, { shape = true } = {}) {
	const catalog = await getCatalog(db);
	const line = catalog.linesById.get(Number(id));
	if (!line) throw new NotFoundError(`Hat bulunamadı: ${id}`);

	const stopRef = (code) => {
		const s = catalog.stops.get(code);
		return s ? { code, name: s.name } : code ? { code, name: null } : null;
	};
	const stops = (catalog.lineStops.get(line.id) ?? []).map((code, seq) => {
		const s = catalog.stops.get(code);
		return { seq, code, name: s?.name ?? null, lat: s?.lat ?? null, lng: s?.lng ?? null };
	});
	// Aynı koddaki diğer yön(ler)
	const otherDirections = catalog.lines.filter((l) => l.code && l.code === line.code && l.id !== line.id).map(summary);

	return {
		...summary(line),
		mode: line.mode,
		fare: lineFares(line, catalog.tariffs),
		start: stopRef(line.start_stop_code),
		end: stopRef(line.end_stop_code),
		landmarks: line.landmarks,
		stops,
		otherDirections,
		pdfUrl: line.pdf_key ? `/pdf/${line.pdf_key.replace(/^pdfs\//, "")}` : null,
		...(shape && { shape: await getShape(db, line.id) }),
	};
}

/**
 * Sıradaki seferler (İstanbul saati). Tramvay için sefer sıklığı döner.
 * @param {D1Database} db
 * @param {string | number} ref hat ID'si, hat kodu ya da "tramvay"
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
 * Yolculuk planının ücreti.
 * @param {D1Database} db
 * @param {{ passenger: "tam" | "indirimli", legs: { line?: string | number, tram?: "1-24" | "1-42" | "kampus", atMin: number }[] }} plan
 */
export async function fareForPlan(db, plan) {
	const passenger = plan.passenger === "indirimli" ? "indirimli" : plan.passenger === "tam" ? "tam" : null;
	if (!passenger) throw new InputError("passenger: tam | indirimli");
	if (!Array.isArray(plan.legs) || !plan.legs.length) throw new InputError("legs: en az bir biniş gerekli");

	const catalog = await getCatalog(db);
	const legs = plan.legs.map((leg, i) => {
		const atMin = Number(leg.atMin ?? 0);
		if (!Number.isFinite(atMin) || atMin < 0) throw new InputError(`legs[${i}].atMin geçersiz`);
		if (leg.tram) {
			if (!catalog.tariffs.some((t) => t.mode === "tramvay" && t.tier === leg.tram)) {
				throw new InputError(`legs[${i}].tram: 1-24 | 1-42 | kampus`);
			}
			const { fare, label } = tramFare(leg.tram, catalog.tariffs, passenger);
			return { label, fare, atMin };
		}
		if (leg.line == null) throw new InputError(`legs[${i}]: 'line' ya da 'tram' gerekli`);
		const [line] = resolveLines(catalog, leg.line); // kodun iki yönü aynı ücrettedir
		const { fare, source } = busFare(line, catalog.tariffs, passenger);
		return { label: `${line.name}${source === "genel_tarife" ? " (genel tarife)" : ""}`, fare, atMin };
	});

	try {
		return { passenger, ...calculateFare(legs, catalog.rules) };
	} catch (e) {
		throw new InputError(e.message);
	}
}

/** Genel tarife + aktarma kuralı @param {D1Database} db */
export async function tariff(db) {
	const { tariffs, rules } = await getCatalog(db);
	return {
		tramvay: tariffs.filter((t) => t.mode === "tramvay").map(({ tier, label, full, reduced }) => ({ tier, label, tam: full, indirimli: reduced })),
		otobus: tariffs.filter((t) => t.mode === "otobus").map(({ tier, label, full, reduced }) => ({ tier, label, tam: full, indirimli: reduced })),
		aktarma: {
			ucretsizPencereDk: rules.free_window_min,
			ucretsizAktarmaSayisi: rules.free_transfer_count,
			ucretliAktarmaTL: rules.paid_transfer_fee,
			farkAlinir: Boolean(rules.charge_difference),
		},
		not: "Hatların kendi ücreti genel tarifeyi ezer. İndirimli = öğrenci/eğitim.",
	};
}
