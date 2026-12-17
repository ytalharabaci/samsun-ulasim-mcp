import { describe, expect, it } from "vitest";
import { boardingStops } from "../src/airport.js";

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
