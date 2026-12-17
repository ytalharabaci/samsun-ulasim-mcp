import { describe, expect, it } from "vitest";
import { addDays, matchAirportStops, nextShuttles } from "../worker/airport.js";

const trip = (line, date, depart, arrive = "05:00") => ({ line, date, depart, arrive, airlines: "PEGASUS", flights: "06:00" });

describe("addDays", () => {
	it("ay ve yıl sınırını geçer", () => {
		expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
		expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
	});
});

describe("nextShuttles", () => {
	const trips = [trip("H1", "2026-12-17", "06:15"), trip("H1", "2026-12-17", "13:30"), trip("H2", "2026-12-17", "14:00"), trip("H1", "2026-12-18", "01:30")];
	const clock = { date: "2026-12-17", time: "13:00", minutes: 780 };

	it("bugünün kalan seferleri, saat sırasıyla, kalan dakikayla", () => {
		const r = nextShuttles(trips, clock, { limit: 2 });
		expect(r).toEqual([
			{ ...trips[1], tomorrow: false, inMinutes: 30 },
			{ ...trips[2], tomorrow: false, inMinutes: 60 },
		]);
	});

	it("bugün bitince yarının seferlerine geçer; hat filtresi", () => {
		const r = nextShuttles(trips, { ...clock, time: "15:00", minutes: 900 }, { line: "H1" });
		expect(r).toEqual([{ ...trips[3], tomorrow: true, inMinutes: 540 + 90 }]);
	});

	it("o tarihler için sefer yoksa boş liste", () => {
		expect(nextShuttles(trips, { date: "2026-12-25", time: "10:00", minutes: 600 })).toEqual([]);
	});
});

describe("matchAirportStops", () => {
	const lines = [
		{ code: "H1", name: "Üniversite / Rektörlük - Havalimanı", stops: [{ seq: 6, name: "Atakent", fare: 200 }, { seq: 20, name: "Çarşamba Havalimanı", fare: null }] },
		{ code: "H3", name: "Yakakent - Alaçam - Bafra - Havalimanı", stops: [{ seq: 4, name: "Bafra Otogar", fare: 275 }] },
	];

	it("Türkçe karakter ve büyük/küçük harf duyarsız; havalimanının kendisi binilen durak sayılmaz", () => {
		expect(matchAirportStops(lines, "ATAKENT")).toEqual([{ line: { code: "H1", name: lines[0].name }, stop: lines[0].stops[0] }]);
		expect(matchAirportStops(lines, "bafra")).toEqual([{ line: { code: "H3", name: lines[1].name }, stop: lines[1].stops[0] }]);
		expect(matchAirportStops(lines, "havalimanı")).toEqual([]);
	});
});
