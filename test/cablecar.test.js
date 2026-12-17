import { describe, expect, it } from "vitest";
import { fareList, statusText } from "../src/cablecar.js";

describe("statusText", () => {
	it("açık: kapanışa kalan süre", () => {
		expect(statusText({ running: true, open: "10:30", close: "22:00", inMinutes: 45 })).toEqual({ title: "Şu an çalışıyor", detail: "Kapanış 22:00, 45 dk sonra" });
	});

	it("kapalı, yarın açılacak", () => {
		expect(statusText({ running: false, open: "10:30", close: "22:00", opensToday: false, inMinutes: 690 })).toEqual({ title: "Şu an kapalı", detail: "Açılış yarın 10:30" });
	});
});

describe("fareList", () => {
	it("tam ve indirimli farklıysa iki satır, aynıysa tek satır", () => {
		const fares = [
			{ tier: "tek-yon", label: "Tek yön", tam: 50, indirimli: 30 },
			{ tier: "ucretsiz-kart", label: "Ücretsiz kart, tek yön", tam: 30, indirimli: 30 },
		];
		expect(fareList(fares)).toEqual([
			{ key: "tek-yon-tam", label: "Tek yön, tam", amount: 50 },
			{ key: "tek-yon-indirimli", label: "Tek yön, öğrenci (eğitim kartı)", amount: 30 },
			{ key: "ucretsiz-kart", label: "Ücretsiz kart, tek yön", amount: 30 },
		]);
	});
});
