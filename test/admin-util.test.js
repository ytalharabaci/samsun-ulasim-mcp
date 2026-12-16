import { describe, expect, it } from "vitest";
import { dateText, isValidStopCode, move, parseCoord, parseMoney, parseTimes } from "../src/admin/util.js";
import { announcementStatus, fromLocalInput, toLocalInput } from "../src/admin/util.js";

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

describe("isValidStopCode", () => {
	it("tam 5 haneli rakamı kabul eder", () => {
		expect(isValidStopCode("32582")).toBe(true);
		expect(["3258", "325821", "32a82", "", " 32582"].map(isValidStopCode)).toEqual([false, false, false, false, false]);
	});
});

describe("parseCoord", () => {
	it("virgüllü ve noktalı ondalığı okur, boşu null sayar", () => {
		expect(parseCoord("41,2867", "lat")).toEqual({ value: 41.2867, error: null });
		expect(parseCoord(" 36.33 ", "lng")).toEqual({ value: 36.33, error: null });
		expect(parseCoord("", "lat")).toEqual({ value: null, error: null });
	});

	it("sayı olmayanı ve Samsun dışını reddeder", () => {
		expect(parseCoord("abc", "lat").error).toMatch(/sayı/);
		expect(parseCoord("36.3", "lat").error).toMatch(/40/);
		expect(parseCoord("41.2", "lng").error).toMatch(/34/);
	});
});

describe("İstanbul tarih-saat alanı", () => {
	it("ISO → datetime-local değeri (İstanbul saati)", () => {
		expect(toLocalInput("2026-12-15T07:00:00.000Z")).toBe("2026-12-15T10:00");
		expect(toLocalInput("2026-12-31T22:30:00.000Z")).toBe("2027-01-01T01:30");
	});
	it("datetime-local değeri → ISO (İstanbul UTC+3)", () => {
		expect(fromLocalInput("2026-12-15T10:00")).toBe("2026-12-15T07:00:00.000Z");
		expect(fromLocalInput("2027-01-01T01:30")).toBe("2026-12-31T22:30:00.000Z");
	});
	it("geçersiz ya da boş değer null", () => {
		expect(fromLocalInput("")).toBeNull();
		expect(fromLocalInput("2026-13-40T99:00")).toBeNull();
	});
});

describe("announcementStatus", () => {
	const now = new Date("2026-12-16T12:00:00.000Z");
	it("yayında, zamanlanmış, taslak", () => {
		expect(announcementStatus({ published: true, publishedAt: "2026-12-15T07:00:00.000Z" }, now)).toBe("Yayında");
		expect(announcementStatus({ published: true, publishedAt: "2026-12-20T07:00:00.000Z" }, now)).toBe("Zamanlanmış");
		expect(announcementStatus({ published: false, publishedAt: "2026-12-15T07:00:00.000Z" }, now)).toBe("Taslak");
	});
});
