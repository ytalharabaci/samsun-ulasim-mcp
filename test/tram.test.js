import { describe, expect, it } from "vitest";
import { headwayTable, stationGroups } from "../src/tram.js";

const row = (fromTime, toTime, direction, segment, minutes, dayType = "hafta_ici") => ({ dayType, fromTime, toTime, direction, segment, minutes });

describe("headwayTable", () => {
	const rows = [
		row("07:00", "07:30", "a_b", "Yurtlar → Eczaneler", 14),
		row("07:00", "07:30", "a_b", "Eczaneler → Tekkeköy", 7),
		row("07:00", "07:30", "b_a", "Tekkeköy → Yurtlar", 16),
		row("06:15", "07:00", "a_b", "Yurtlar → Eczaneler", 10),
		row("06:15", "07:00", "a_b", "Eczaneler → Tekkeköy", 10),
		row("06:15", "07:00", "b_a", "Tekkeköy → Yurtlar", 12),
		row("06:15", "07:00", "a_b", "Yurtlar → Eczaneler", 30, "pazar"),
	];

	it("yönleri ilk ve son kesimden adlandırır", () => {
		expect(headwayTable(rows, "hafta_ici").directions).toEqual([
			{ id: "a_b", label: "Yurtlar → Tekkeköy" },
			{ id: "b_a", label: "Tekkeköy → Yurtlar" },
		]);
	});

	it("aralıkları saate göre sıralar, yön başına en az ve en çok dakikayı verir", () => {
		const { ranges } = headwayTable(rows, "hafta_ici");
		expect(ranges).toEqual([
			{ from: "06:15", to: "07:00", byDirection: { a_b: { min: 10, max: 10 }, b_a: { min: 12, max: 12 } } },
			{ from: "07:00", to: "07:30", byDirection: { a_b: { min: 7, max: 14 }, b_a: { min: 16, max: 16 } } },
		]);
	});

	it("verisi olmayan gün boş tablo döner", () => {
		expect(headwayTable(rows, "cumartesi")).toEqual({ directions: [], ranges: [] });
	});
});

describe("stationGroups", () => {
	const s = (seq, name, zone) => ({ seq, name, zone });

	it("ardışık aynı bölgedeki istasyonları sırayı bozmadan gruplar", () => {
		const groups = stationGroups([s(1, "Yurtlar", "OMÜ Kampüsü"), s(2, "Tıp Fakültesi", "OMÜ Kampüsü"), s(3, "Körfez", "Atakum")]);
		expect(groups.map((g) => [g.zone, g.stations.map((x) => x.seq)])).toEqual([
			["OMÜ Kampüsü", [1, 2]],
			["Atakum", [3]],
		]);
	});

	it("bölgesi olmayan istasyonlar başlıksız grupta kalır", () => {
		expect(stationGroups([s(1, "A", null), s(2, "B", "")])).toEqual([{ zone: null, stations: [s(1, "A", null), s(2, "B", "")] }]);
	});

	it("aynı bölge araya başka bölge girince yeni grup açar", () => {
		const groups = stationGroups([s(1, "A", "X"), s(2, "B", "Y"), s(3, "C", "X")]);
		expect(groups.map((g) => g.zone)).toEqual(["X", "Y", "X"]);
	});

	it("boş liste", () => {
		expect(stationGroups([])).toEqual([]);
	});
});
