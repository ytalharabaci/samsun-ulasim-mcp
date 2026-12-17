import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseAirportLinePage, parseAirportTrips, parsePrice } from "../scripts/parse-airport.js";

const SNAP = new URL("../samulas/samair-snapshot/", import.meta.url);
const read = (f) => readFileSync(new URL(f, SNAP), "utf8");

describe("parsePrice", () => {
	it("'200 ₺' ve '1.250,50 ₺' biçimleri", () => {
		expect(parsePrice("200 ₺")).toBe(200);
		expect(parsePrice("1.250,50 ₺")).toBe(1250.5);
		expect(parsePrice("")).toBeNull();
	});
});

// Snapshot git'e girmez; yoksa bu testler atlanır.
describe.skipIf(!existsSync(SNAP))("Samair snapshot", () => {
	it("hat sayfası: ad, renk, sıralı duraklar (kod, konum, ücret), güzergâh", () => {
		const line = parseAirportLinePage(read("hat/h1.html"), "H1");
		expect(line).toMatchObject({ code: "H1", name: "Üniversite / Rektörlük - Havalimanı", color: "#d90e15" });
		expect(line.stops).toHaveLength(20);
		expect(line.stops.at(-1)).toMatchObject({ name: "Çarşamba Havalimanı", fare: null });
		expect(line.stops[0]).toEqual({ seq: 1, code: "31632", name: "Rektörlük Tramvay İstasyonu", lat: 41.37189, lng: 36.22532, fare: 200 });
		expect(line.shape.length).toBeGreaterThan(200);
		expect(line.shape[0]).toEqual([41.37143, 36.22564]);
	});

	it("sefer listesi: tarih, hat, kalkış/varış, uçuş bilgisi", () => {
		const trips = parseAirportTrips(read("seferler.html"));
		expect(trips).toHaveLength(119);
		expect(trips[0]).toEqual({ line: "H3", date: "2026-12-17", depart: "02:00", arrive: "04:00", airlines: "AJET / PEGASUS", flights: "05:05 / 05:45" });
		// Sıradaki seferin hücresinde "sıradaki" etiketi de var; saat yalnızca HH:MM olmalı
		expect(trips.every((t) => /^\d{2}:\d{2}$/.test(t.depart) && /^\d{2}:\d{2}$/.test(t.arrive))).toBe(true);
		expect(trips.filter((t) => t.line === "H1" && t.date === "2026-12-19").map((t) => t.depart)).toEqual(["03:00", "05:45", "07:00", "13:30", "17:30", "19:00"]);
	});
});
