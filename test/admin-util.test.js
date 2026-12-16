import { describe, expect, it } from "vitest";
import { dateText, move, parseMoney, parseTimes } from "../src/admin/util.js";

describe("parseTimes", () => {
	it("boşluk, virgül ve noktalı virgülle ayrılmış saatleri sıralar", () => {
		expect(parseTimes("07:40, 06:25;  12:00").times.map((t) => t.time)).toEqual(["06:25", "07:40", "12:00"]);
	});

	it("* dipnotu işaretler, tek haneli saati ve noktayı düzeltir", () => {
		expect(parseTimes("06:25* 7:40 8.05").times).toEqual([
			{ time: "06:25", hasFootnote: true },
			{ time: "07:40", hasFootnote: false },
			{ time: "08:05", hasFootnote: false },
		]);
	});

	it("geçersiz parçaları ayrı döner", () => {
		const r = parseTimes("06:25 25:00 abc 740");
		expect(r.times).toHaveLength(1);
		expect(r.invalid).toEqual(["25:00", "abc", "740"]);
	});

	it("boş metin boş liste verir", () => {
		expect(parseTimes("   ")).toEqual({ times: [], invalid: [] });
	});
});

describe("parseMoney", () => {
	it("virgüllü ve noktalı ondalığı okur, boşu null yapar", () => {
		expect(parseMoney("34,50")).toBe(34.5);
		expect(parseMoney("25.00")).toBe(25);
		expect(parseMoney(" ")).toBeNull();
		expect(parseMoney("on lira")).toBeNaN();
	});
});

describe("move", () => {
	it("komşusuyla yer değiştirir, sınırda listeyi aynen döner", () => {
		const list = ["a", "b", "c"];
		expect(move(list, 1, -1)).toEqual(["b", "a", "c"]);
		expect(move(list, 2, 1)).toBe(list);
		expect(list).toEqual(["a", "b", "c"]);
	});
});

describe("dateText", () => {
	it("D1'in UTC zaman damgasını İstanbul saatine çevirir", () => {
		expect(dateText("2026-12-16 18:30:00")).toContain("21:30");
		expect(dateText(null)).toBe("—");
	});
});
