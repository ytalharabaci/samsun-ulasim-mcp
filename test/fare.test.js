import { describe, expect, it } from "vitest";
import { busFare, calculateFare, tramFare } from "../worker/fare.js";

// Kaynaktaki değerler (ucret-tarifeleri)
const rules = { free_window_min: 60, free_transfer_count: 1, paid_transfer_fee: 9, charge_difference: 1 };
const tariffs = [
	{ mode: "tramvay", tier: "1-24", label: "1-24 istasyon", full: 30, reduced: 21 },
	{ mode: "tramvay", tier: "1-42", label: "1-42 istasyon", full: 39, reduced: 23 },
	{ mode: "tramvay", tier: "kampus", label: "Kampüs içi", full: 5.75, reduced: 3.5 },
	{ mode: "otobus", tier: "normal", label: "Otobüs hatları", full: 34.5, reduced: 23 },
	{ mode: "otobus", tier: "ring", label: "Ring", full: 25, reduced: 18.5 },
];

describe("calculateFare", () => {
	it("tek biniş", () => {
		const r = calculateFare([{ label: "R4", fare: 34.5, atMin: 0 }], rules);
		expect(r.total).toBe(34.5);
		expect(r.totalText).toBe("34,50 TL");
	});

	it("demo: öğrenci, otobüs + 40 dk sonra tramvay (1-42) → aktarma ücretsiz, toplam 23 TL", () => {
		const r = calculateFare(
			[
				{ label: "Otobüs", fare: 23, atMin: 0 },
				{ label: "Tramvay (1-42 istasyon)", fare: 23, atMin: 40 },
			],
			rules,
		);
		expect(r.total).toBe(23);
		expect(r.steps[1]).toMatchObject({ charged: 0, rule: "ucretsiz_aktarma" });
	});

	it("ucuz hattan pahalıya geçişte fark alınır: ring 25 → tramvay 39", () => {
		const r = calculateFare(
			[
				{ label: "Ring", fare: 25, atMin: 0 },
				{ label: "Tramvay", fare: 39, atMin: 30 },
			],
			rules,
		);
		expect(r.steps[1]).toMatchObject({ charged: 14, rule: "ucretsiz_aktarma_fark" });
		expect(r.total).toBe(39);
	});

	it("pahalıdan ucuza geçişte ücret alınmaz", () => {
		const r = calculateFare(
			[
				{ label: "Otobüs", fare: 34.5, atMin: 0 },
				{ label: "Ring", fare: 25, atMin: 10 },
			],
			rules,
		);
		expect(r.total).toBe(34.5);
	});

	it("1 saati geçen aktarma sabit aktarma ücretli", () => {
		const r = calculateFare(
			[
				{ label: "Otobüs", fare: 34.5, atMin: 0 },
				{ label: "Tramvay", fare: 39, atMin: 75 },
			],
			rules,
		);
		expect(r.steps[1]).toMatchObject({ charged: 9, rule: "ucretli_aktarma_sure" });
		expect(r.total).toBe(43.5);
	});

	it("tam 60. dakika hâlâ pencere içinde", () => {
		const r = calculateFare(
			[
				{ label: "A", fare: 34.5, atMin: 0 },
				{ label: "B", fare: 34.5, atMin: 60 },
			],
			rules,
		);
		expect(r.steps[1].rule).toBe("ucretsiz_aktarma");
	});

	it("2. aktarma ücretli; fark en yüksek ödenmiş ücrete göre", () => {
		const r = calculateFare(
			[
				{ label: "Ring", fare: 25, atMin: 0 },
				{ label: "Otobüs", fare: 34.5, atMin: 15 },
				{ label: "Tramvay", fare: 39, atMin: 35 },
			],
			rules,
		);
		expect(r.steps.map((s) => [s.charged, s.rule])).toEqual([
			[25, "ilk_binis"],
			[9.5, "ucretsiz_aktarma_fark"],
			[9, "ucretli_aktarma_sayi"],
		]);
		expect(r.total).toBe(43.5);
	});

	it("kural parametreleri veriden: fark alınmıyorsa ücretsiz", () => {
		const r = calculateFare(
			[
				{ label: "Ring", fare: 25, atMin: 0 },
				{ label: "Tramvay", fare: 39, atMin: 30 },
			],
			{ ...rules, charge_difference: 0 },
		);
		expect(r.total).toBe(25);
	});

	it("açıklamalar Türkçe ve rakamlı", () => {
		const r = calculateFare(
			[
				{ label: "Ring", fare: 25, atMin: 0 },
				{ label: "Tramvay", fare: 39, atMin: 30 },
			],
			rules,
		);
		expect(r.steps[1].explanation).toContain("39,00 TL − 25,00 TL = 14,00 TL");
	});

	it("geçersiz girdiler", () => {
		expect(() => calculateFare([], rules)).toThrow();
		expect(() =>
			calculateFare(
				[
					{ label: "A", fare: 1, atMin: 30 },
					{ label: "B", fare: 1, atMin: 10 },
				],
				rules,
			),
		).toThrow();
	});
});

describe("busFare / tramFare", () => {
	it("hattın kendi ücreti genel tarifeyi ezer (R11B 75 TL)", () => {
		expect(busFare({ fare_full: 75, fare_reduced: 75, category: "ozel" }, tariffs, "tam")).toEqual({ fare: 75, source: "hat" });
	});

	it("indirimli ücret", () => {
		expect(busFare({ fare_full: 34.5, fare_reduced: 23, category: "normal" }, tariffs, "indirimli").fare).toBe(23);
	});

	it("ücreti olmayan hat kategorisinin genel tarifesine düşer", () => {
		expect(busFare({ fare_full: null, fare_reduced: null, category: "ring" }, tariffs, "tam")).toEqual({ fare: 25, source: "genel_tarife" });
		expect(busFare({ fare_full: null, fare_reduced: null, category: "ozel" }, tariffs, "tam").fare).toBe(34.5);
	});

	it("tramvay kademesi", () => {
		expect(tramFare("1-24", tariffs, "indirimli")).toEqual({ fare: 21, label: "Tramvay (1-24 istasyon)" });
		expect(() => tramFare("1-99", tariffs, "tam")).toThrow();
	});
});
