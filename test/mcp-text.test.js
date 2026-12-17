import { describe, expect, it } from "vitest";
import { airportText } from "../worker/routes/mcp-airport.js";
import { cableCarText } from "../worker/routes/mcp-shared.js";

describe("cableCarText", () => {
	it("açık: kapanış saati ve kalan süre", () => {
		const text = cableCarText({ running: true, open: "10:30", close: "22:00", inMinutes: 45 });
		expect(text).toContain("Teleferik şu an çalışıyor");
		expect(text).toContain("Kapanış: 22:00 (45 dk sonra)");
	});

	it("kapalı, bugün açılacak", () => {
		const text = cableCarText({ running: false, open: "10:30", close: "22:00", opensToday: true, inMinutes: 90 });
		expect(text).toContain("Teleferik şu an kapalı");
		expect(text).toContain("Açılış: bugün 10:30 (90 dk sonra)");
	});

	it("kapalı, yarın açılacak", () => {
		const text = cableCarText({ running: false, open: "10:30", close: "22:00", opensToday: false, inMinutes: 690 });
		expect(text).toContain("Açılış: yarın 10:30");
	});

	it("saatler girilmemiş", () => {
		expect(cableCarText({ running: false, open: null, close: null, unknown: true })).toBe("Teleferik çalışma saatleri yayımlanmamış.");
	});
});

describe("airportText", () => {
	const base = { when: { date: "2026-12-17", time: "11:21" }, lastDate: "2026-12-20", source: "https://samair.samsun.bel.tr/seferler" };
	const atakent = { line: { code: "H1", name: "Üniversite / Rektörlük - Havalimanı" }, stop: { name: "Atakent", fare: 200 } };

	it("durak eşleşmesi + ücret + sıradaki servisler uçuş bilgisiyle", () => {
		const text = airportText({
			...base,
			matches: [atakent],
			next: [{ line: "H1", depart: "11:30", arrive: "12:45", airlines: "PEGASUS", flights: "14:20", tomorrow: false, inMinutes: 9 }],
		});
		expect(text).toContain("Atakent: H1 Üniversite / Rektörlük - Havalimanı, 200,00 TL");
		expect(text).toContain("H1 11:30 (9 dk sonra) → havalimanı 12:45; uçuşlar: PEGASUS 14:20");
		expect(text).toContain("hattın ilk durağından");
	});

	it("sefer yoksa son tarih ve kaynak bağlantısı", () => {
		const text = airportText({ ...base, when: { date: "2026-12-25", time: "10:00" }, matches: null, next: [] });
		expect(text).toContain("2026-12-25 ve ertesi gün için sefer bilgisi yok");
		expect(text).toContain("2026-12-20");
		expect(text).toContain("https://samair.samsun.bel.tr/seferler");
	});
});
