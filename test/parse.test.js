import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseCableCarPage, parseFerryPage, parseLineCode, parseLinePage, parseStopRef, parseTariffPage, parseTramPage, toNumber } from "../scripts/parse.js";

const SNAP = new URL("../samulas/samulas-snapshot/", import.meta.url);
const hasSnapshot = existsSync(SNAP);
const read = (f) => readFileSync(new URL(f, SNAP), "utf8");

describe("yardımcılar", () => {
	it("ücret metnini sayıya çevirir", () => {
		expect(toNumber("34.50 TL")).toBe(34.5);
		expect(toNumber("5,75")).toBe(5.75);
		expect(toNumber("yok")).toBeNull();
	});

	it("başlıktan hat kodunu çıkarır", () => {
		expect(parseLineCode("12 ŞEHİR HASTANESİ - OMÜ")).toBe("12");
		expect(parseLineCode("R11B OMÜ - BAFRA KAMPÜSÜ")).toBe("R11B");
		expect(parseLineCode("Gece E1 Omü - Şehir Hastanesi")).toBe("E1");
		expect(parseLineCode("GECE 24A OMÜ - OTOGAR")).toBe("24A");
		expect(parseLineCode("SAMSUN - TERME")).toBe("");
	});

	it("durak referansını ayırır", () => {
		expect(parseStopRef(" 50100 - ŞEHİR HASTANESİ ACİL ")).toEqual({ code: "50100", name: "ŞEHİR HASTANESİ ACİL" });
		expect(parseStopRef("")).toBeNull();
	});
});

// Snapshot git'e girmez; yoksa bu testler atlanır.
describe.skipIf(!hasSnapshot)("snapshot", () => {
	it("hat sayfası (365 / hat 12): durak sırası, seferler, ücret", () => {
		const { line, stops, departures } = parseLinePage(read("otobus-detay/365.html"), 365);
		expect(line.code).toBe("12");
		expect(line.name).toBe("12 ŞEHİR HASTANESİ - OMÜ");
		expect(line.fareFull).toBe(34.5);
		expect(line.fareReduced).toBe(23);
		expect(line.startStop).toEqual({ code: "50100", name: "ŞEHİR HASTANESİ ACİL" });
		expect(line.endStop?.code).toBe("31791");
		expect(line.pdfFile).toBe("hat_207_6b0e3ef4a3056.pdf");

		// Yorum satırlarındaki kopya marker'lar sayılmaz
		expect(stops).toHaveLength(82);
		expect(stops[0]).toMatchObject({ code: "50100", lat: 41.24207, lng: 36.32113 });
		expect(stops.at(-1)?.code).toBe("31791");

		// Boş (tek noktalı) geometri segmentleri atılır
		expect(line.shape).toHaveLength(1);
		expect(line.shape[0][0]).toEqual([41.24242, 36.32192]);

		const weekday = departures.filter((d) => d.dayType === "hafta_ici");
		expect(weekday).toHaveLength(50);
		expect(weekday[0]).toEqual({ lineId: 365, dayType: "hafta_ici", time: "06:25", hasFootnote: true });
		expect(departures.filter((d) => d.dayType === "pazar")).toHaveLength(24);
	});

	it("'Sefer saatleri henüz eklenmemiştir' boş liste olur", () => {
		const { departures } = parseLinePage(read("otobus-detay/422.html"), 422);
		expect(departures.filter((d) => d.dayType === "pazar")).toEqual([]);
		expect(departures.some((d) => d.dayType === "hafta_ici")).toBe(true);
	});

	it("tarife sayfası: tramvay kademeleri, otobüs tipleri, aktarma ücreti", () => {
		const { tariffs, transferRules } = parseTariffPage(read("ucret-tarifeleri.html"));
		expect(tariffs).toContainEqual({ mode: "tramvay", tier: "1-42", label: "1-42 istasyon", full: 39, reduced: 23 });
		expect(tariffs).toContainEqual({ mode: "otobus", tier: "ring", label: "Ring", full: 25, reduced: 18.5 });
		expect(transferRules.paid_transfer_fee).toBe(9);
	});

	it("tarife sayfası: teleferik (tam + eğitim tek satır, ücretsiz kart ayrı)", () => {
		const { tariffs } = parseTariffPage(read("ucret-tarifeleri.html"));
		expect(tariffs.filter((t) => t.mode === "teleferik")).toEqual([
			{ mode: "teleferik", tier: "tek-yon", label: "Tek yön", full: 50, reduced: 30 },
			{ mode: "teleferik", tier: "ucretsiz-kart", label: "Ücretsiz kart, tek yön", full: 30, reduced: 30 },
		]);
	});

	it("tarife sayfası: Samsunum gezi gemileri", () => {
		const { tariffs } = parseTariffPage(read("ucret-tarifeleri.html"));
		expect(tariffs.filter((t) => t.mode === "gemi")).toEqual([
			{ mode: "gemi", tier: "samsunum-1", label: "Samsunum-1 (Merkez)", full: 250, reduced: 200 },
			{ mode: "gemi", tier: "samsunum-2", label: "Samsunum-2 (Ayvacık)", full: 250, reduced: 200 },
			{ mode: "gemi", tier: "samsunum-3", label: "Samsunum-3 (Vezirköprü)", full: 250, reduced: 200 },
		]);
	});

	it("deniz araçları sayfası: feribot saatleri, 8 araç ücreti, gece çarpanı", () => {
		const f = parseFerryPage(read("deniz-araclari.html"));
		expect(f.departures.kayikbasi).toHaveLength(6);
		expect(f.departures.kurucay).toEqual(["07:30", "08:30", "11:00", "15:30", "18:30", "20:30"]);
		expect(f.tariffs.filter((t) => t.mode === "feribot-arac")).toHaveLength(8);
		expect(f.nightMultiplier).toBe(1.5);
	});

	it("teleferik sayfası: çalışma saatleri", () => {
		expect(parseCableCarPage(read("teleferik.html"))).toEqual({ open: "10:30", close: "22:00" });
	});

	it("tramvay sayfası: sefer sıklıkları", () => {
		const rows = parseTramPage(read("tramvay.html"));
		const first = rows.find((r) => r.dayType === "hafta_ici");
		expect(first).toEqual({
			dayType: "hafta_ici",
			fromTime: "06:15",
			toTime: "07:00",
			direction: "yurtlar_tekkekoy",
			segment: "Yurtlar → Eczaneler",
			minutes: 14,
		});
		expect(rows.filter((r) => r.dayType === "pazar")).toHaveLength(5 * 6);
	});
});
