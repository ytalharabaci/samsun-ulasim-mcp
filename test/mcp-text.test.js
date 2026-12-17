import { describe, expect, it } from "vitest";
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
