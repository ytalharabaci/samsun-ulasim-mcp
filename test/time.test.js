import { describe, expect, it } from "vitest";
import { cableCarStatusAt, dayTypeOf, istanbulClock, nextDepartures, resolveQueryTime, toMinutes, tramHeadwayAt } from "../worker/time.js";

// 2026-12-18 Cuma, 2026-12-19 Cumartesi, 2026-12-20 Pazar. İstanbul = UTC+3.
const utc = (s) => new Date(`${s}Z`);

describe("istanbulClock", () => {
	it("UTC anını İstanbul saatine çevirir", () => {
		const c = istanbulClock(utc("2026-12-18T07:15:00"));
		expect(c).toMatchObject({ date: "2026-12-18", time: "10:15", minutes: 615, dayType: "hafta_ici" });
	});

	it("UTC'de cuma gecesi, İstanbul'da cumartesi sabahı", () => {
		const c = istanbulClock(utc("2026-12-18T22:30:00"));
		expect(c).toMatchObject({ date: "2026-12-19", time: "01:30", dayType: "cumartesi" });
	});

	it("UTC'de cumartesi gecesi 21:00 = İstanbul'da pazar 00:00", () => {
		expect(istanbulClock(utc("2026-12-19T21:00:00"))).toMatchObject({ time: "00:00", dayType: "pazar" });
		expect(istanbulClock(utc("2026-12-19T20:59:00"))).toMatchObject({ time: "23:59", dayType: "cumartesi" });
	});

	it("gün tipleri", () => {
		expect([0, 1, 5, 6].map(dayTypeOf)).toEqual(["pazar", "hafta_ici", "hafta_ici", "cumartesi"]);
	});
});

describe("resolveQueryTime", () => {
	const now = utc("2026-12-18T07:15:00"); // cuma 10:15

	it("'at' yoksa şu an", () => {
		expect(resolveQueryTime({ now })).toMatchObject({ time: "10:15", dayType: "hafta_ici" });
	});

	it("'HH:MM' bugünün o saati", () => {
		expect(resolveQueryTime({ at: "8:05", now })).toMatchObject({ time: "08:05", minutes: 485, dayType: "hafta_ici" });
	});

	it("'day' gün tipini değiştirir", () => {
		expect(resolveQueryTime({ at: "09:00", day: "pazar", now })).toMatchObject({ dayType: "pazar", weekday: 0 });
	});

	it("geçersiz saat hata verir", () => {
		expect(() => toMinutes("25:00")).toThrow();
		expect(() => resolveQueryTime({ at: "yarın", now })).toThrow();
	});
});

describe("nextDepartures", () => {
	const schedule = {
		hafta_ici: ["06:00", "10:00", "10:20", "23:50"],
		cumartesi: ["07:00", "08:00"],
		pazar: ["09:00"],
	};

	it("bugünün kalan seferleri ve kaç dakika kaldığı", () => {
		const out = nextDepartures(schedule, { minutes: toMinutes("10:00"), weekday: 5, dayType: "hafta_ici" }, 2);
		expect(out).toEqual([
			{ time: "10:00", inMinutes: 0, tomorrow: false },
			{ time: "10:20", inMinutes: 20, tomorrow: false },
		]);
	});

	it("gece yarısını geçer: cuma 23:55 → cumartesi seferleri", () => {
		const out = nextDepartures(schedule, { minutes: toMinutes("23:55"), weekday: 5, dayType: "hafta_ici" }, 2);
		expect(out).toEqual([
			{ time: "07:00", inMinutes: 5 + 7 * 60, tomorrow: true },
			{ time: "08:00", inMinutes: 5 + 8 * 60, tomorrow: true },
		]);
	});

	it("cumartesi gecesi → pazar tarifesi", () => {
		const out = nextDepartures(schedule, { minutes: toMinutes("22:00"), weekday: 6, dayType: "cumartesi" });
		expect(out).toEqual([{ time: "09:00", inMinutes: 120 + 540, tomorrow: true }]);
	});

	it("bugün sefer yoksa (boş liste) hata vermez", () => {
		expect(nextDepartures({ hafta_ici: [], cumartesi: [], pazar: [] }, { minutes: 0, weekday: 1, dayType: "hafta_ici" })).toEqual([]);
	});
});

describe("tramHeadwayAt", () => {
	const row = (fromTime, toTime, minutes, direction = "yurtlar_tekkekoy", segment = "Yurtlar → Eczaneler") => ({
		dayType: "hafta_ici",
		fromTime,
		toTime,
		direction,
		segment,
		minutes,
	});
	const headways = [row("06:15", "07:00", 14), row("09:00", "10:00", 7), row("09:00", "17:00", 9), row("09:00", "17:00", 12, "tekkekoy_yurtlar", "Tekkeköy → Belediye Evleri")];

	it("çakışan aralıklarda en dar olanı seçer", () => {
		const h = tramHeadwayAt(headways, { minutes: toMinutes("09:30"), dayType: "hafta_ici" });
		expect(h).toMatchObject({ running: true, from: "09:00", to: "10:00" });
		expect(h.segments).toEqual([{ direction: "yurtlar_tekkekoy", segment: "Yurtlar → Eczaneler", minutes: 7 }]);
	});

	it("tek aralıkta tüm segmentler", () => {
		const h = tramHeadwayAt(headways, { minutes: toMinutes("12:00"), dayType: "hafta_ici" });
		expect(h.segments.map((s) => s.minutes)).toEqual([9, 12]);
	});

	it("sefer saatleri dışında ilk seferi söyler", () => {
		expect(tramHeadwayAt(headways, { minutes: toMinutes("02:00"), dayType: "hafta_ici" })).toEqual({ running: false, firstAt: "06:15", segments: [] });
	});
});

describe("cableCarStatusAt", () => {
	const hours = { open: "10:30", close: "22:00" };
	const at = (time) => ({ minutes: toMinutes(time) });

	it("açılıştan önce: kapalı, bugün açılır", () => {
		expect(cableCarStatusAt(hours, at("09:00"))).toEqual({ running: false, open: "10:30", close: "22:00", opensToday: true, inMinutes: 90 });
	});

	it("açılış anı dahil, kapanış anı hariç", () => {
		expect(cableCarStatusAt(hours, at("10:30"))).toEqual({ running: true, open: "10:30", close: "22:00", inMinutes: 690 });
		expect(cableCarStatusAt(hours, at("22:00"))).toMatchObject({ running: false, opensToday: false });
	});

	it("kapanıştan sonra: yarın açılır, kalan süre gece yarısını geçer", () => {
		expect(cableCarStatusAt(hours, at("23:00"))).toEqual({ running: false, open: "10:30", close: "22:00", opensToday: false, inMinutes: 690 });
	});

	it("saat girilmemişse bilinmiyor", () => {
		expect(cableCarStatusAt({ open: null, close: null }, at("12:00"))).toEqual({ running: false, open: null, close: null, unknown: true });
	});
});
