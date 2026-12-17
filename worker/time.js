// Europe/Istanbul saat yardımcıları. Workers UTC'de çalışır; gün tipi ve "sıradaki sefer"
// her zaman İstanbul saatine çevrilerek hesaplanır.

export const TZ = "Europe/Istanbul";

/** @typedef {"hafta_ici" | "cumartesi" | "pazar"} DayType */

const fmt = new Intl.DateTimeFormat("en-GB", {
	timeZone: TZ,
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
	hour: "2-digit",
	minute: "2-digit",
	weekday: "short",
	hourCycle: "h23",
});

const WEEKDAYS = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 0 };

/**
 * Bir anın İstanbul'daki takvim bilgisi.
 * @param {Date} [date]
 */
export function istanbulClock(date = new Date()) {
	const p = Object.fromEntries(fmt.formatToParts(date).map((x) => [x.type, x.value]));
	const weekday = WEEKDAYS[p.weekday];
	const minutes = Number(p.hour) * 60 + Number(p.minute);
	return {
		date: `${p.year}-${p.month}-${p.day}`,
		time: `${p.hour}:${p.minute}`,
		minutes,
		weekday,
		dayType: dayTypeOf(weekday),
	};
}

/** @param {number} weekday 0 = pazar … 6 = cumartesi @returns {DayType} */
export function dayTypeOf(weekday) {
	if (weekday === 6) return "cumartesi";
	if (weekday === 0) return "pazar";
	return "hafta_ici";
}

/** "HH:MM" → gece yarısından itibaren dakika */
export function toMinutes(hhmm) {
	const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
	if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) throw new Error(`Geçersiz saat: ${hhmm}`);
	return Number(m[1]) * 60 + Number(m[2]);
}

/** dakika → "HH:MM" */
export const fromMinutes = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/**
 * Sorgu anını çözer. `at` verilmezse şu an; "HH:MM" ise bugünün o saati (İstanbul);
 * ISO tarih ise o an. `day` ile gün tipi elle seçilebilir.
 * @param {{ at?: string, day?: DayType, now?: Date }} [opts]
 */
export function resolveQueryTime({ at, day, now = new Date() } = {}) {
	let clock;
	if (!at) clock = istanbulClock(now);
	else if (/^\d{1,2}:\d{2}$/.test(at)) clock = { ...istanbulClock(now), time: fromMinutes(toMinutes(at)), minutes: toMinutes(at) };
	else {
		const d = new Date(at);
		if (Number.isNaN(d.getTime())) throw new Error(`Geçersiz zaman: ${at}`);
		clock = istanbulClock(d);
	}
	if (day) clock = { ...clock, dayType: day, weekday: day === "cumartesi" ? 6 : day === "pazar" ? 0 : 1 };
	return clock;
}

/** Ertesi günün gün tipi. @param {number} weekday */
export const nextDayType = (weekday) => dayTypeOf((weekday + 1) % 7);

/**
 * Sıradaki seferler. Bugünün kalan seferleri bitince ertesi günün gün tipindeki seferlere geçer
 * (cumartesi gecesi → pazar tarifesi). Saatler takvim gününe göre yorumlanır.
 *
 * @param {Record<DayType, string[]>} schedule gün tipine göre sıralı "HH:MM" listeleri
 * @param {{ minutes: number, weekday: number, dayType: DayType }} clock
 * @param {number} [limit]
 */
export function nextDepartures(schedule, clock, limit = 5) {
	const today = (schedule[clock.dayType] ?? []).map(toMinutes).filter((m) => m >= clock.minutes);
	const out = today.map((m) => ({ time: fromMinutes(m), inMinutes: m - clock.minutes, tomorrow: false }));

	if (out.length < limit) {
		const tomorrowType = nextDayType(clock.weekday);
		for (const m of (schedule[tomorrowType] ?? []).map(toMinutes)) {
			out.push({ time: fromMinutes(m), inMinutes: 1440 - clock.minutes + m, tomorrow: true });
		}
	}
	return out.slice(0, limit);
}

/**
 * Teleferik açık mı? Açılış dahil, kapanış hariç. inMinutes: açıksa kapanışa, kapalıysa açılışa kalan dakika.
 *
 * @param {{ open: string | null, close: string | null }} hours
 * @param {{ minutes: number }} clock
 */
export function cableCarStatusAt({ open, close }, clock) {
	if (!open || !close) return { running: false, open: null, close: null, unknown: true };
	const [from, to] = [toMinutes(open), toMinutes(close)];
	if (from <= clock.minutes && clock.minutes < to) return { running: true, open, close, inMinutes: to - clock.minutes };
	const opensToday = clock.minutes < from;
	return { running: false, open, close, opensToday, inMinutes: opensToday ? from - clock.minutes : 1440 - clock.minutes + from };
}

/**
 * Tramvay sefer sıklığı. Kaynakta aralıklar çakışabiliyor (09:00-10:00 ve 09:00-17:00);
 * o durumda en dar aralık seçilir.
 *
 * @param {{ dayType: string, fromTime: string, toTime: string, direction: string, segment: string, minutes: number }[]} headways
 * @param {{ minutes: number, dayType: DayType }} clock
 */
export function tramHeadwayAt(headways, clock) {
	const rows = headways.filter((h) => h.dayType === clock.dayType);
	const ranges = [...new Map(rows.map((h) => [`${h.fromTime}-${h.toTime}`, h])).values()]
		.map((h) => ({ from: toMinutes(h.fromTime), to: toMinutes(h.toTime), key: `${h.fromTime}-${h.toTime}` }))
		.filter((r) => r.from <= clock.minutes && clock.minutes < r.to)
		.sort((a, b) => a.to - a.from - (b.to - b.from));

	if (!ranges.length) {
		const first = rows.map((h) => h.fromTime).sort()[0];
		return { running: false, firstAt: first ?? null, segments: [] };
	}
	const [from, to] = ranges[0].key.split("-");
	return {
		running: true,
		from,
		to,
		segments: rows
			.filter((h) => h.fromTime === from && h.toTime === to)
			.map(({ direction, segment, minutes }) => ({ direction, segment, minutes })),
	};
}
