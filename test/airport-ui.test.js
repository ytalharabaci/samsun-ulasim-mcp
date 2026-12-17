import { describe, expect, it } from "vitest";
import { boardingStops, whenText } from "../src/airport.js";

describe("whenText", () => {
	it("bugün: dakika ya da saat + dakika; yarın: yarın", () => {
		expect(whenText({ inMinutes: 8, tomorrow: false })).toBe("8 dk sonra");
		expect(whenText({ inMinutes: 128, tomorrow: false })).toBe("2 sa 8 dk sonra");
		expect(whenText({ inMinutes: 60, tomorrow: false })).toBe("1 sa sonra");
		expect(whenText({ inMinutes: 700, tomorrow: true })).toBe("yarın");
	});
});

describe("boardingStops", () => {
	it("havalimanını (ücretsiz son durak) ayırır, ücret aralığını verir", () => {
		const stops = [
			{ seq: 1, name: "A", fare: 200 },
			{ seq: 2, name: "B", fare: 175 },
			{ seq: 3, name: "Çarşamba Havalimanı", fare: null },
		];
		expect(boardingStops(stops)).toEqual({ stops: stops.slice(0, 2), airport: stops[2], minFare: 175, maxFare: 200 });
	});
});
