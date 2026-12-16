import { describe, expect, it } from "vitest";
import { categoryFilter, groupDirections, groupNext, nextText, TRAM_GROUP, titleCaseTr } from "../src/lines.js";

describe("titleCaseTr", () => {
	it("büyük harfli adı Türkçe kurallarla başlık biçimine çevirir", () => {
		expect(titleCaseTr("ŞEHİR HASTANESİ - IŞIKLAR")).toBe("Şehir Hastanesi - Işıklar");
	});

	it("bilinen kısaltmaları büyük bırakır", () => {
		expect(titleCaseTr("ŞEHİR HASTANESİ - OMÜ")).toBe("Şehir Hastanesi - OMÜ");
		expect(titleCaseTr("KAMALI TOKİ")).toBe("Kamalı TOKİ");
		expect(titleCaseTr("Omü - Şehir Hastanesi")).toBe("OMÜ - Şehir Hastanesi");
	});

	it("'ve' ile 'ile' bağlaçlarını küçük yazar, ilk kelimede büyütür", () => {
		expect(titleCaseTr("SANAYİ VE TİCARET")).toBe("Sanayi ve Ticaret");
		expect(titleCaseTr("VE SONRA")).toBe("Ve Sonra");
	});

	it("sayıları, rakamlı kodları ve parantezleri korur", () => {
		expect(titleCaseTr("19 MAYIS SANAYİ (B2 KAPISI)")).toBe("19 Mayıs Sanayi (B2 Kapısı)");
	});

	it("kesme işaretinden sonraki eki küçük yazar", () => {
		expect(titleCaseTr("SAMSUN'UN MERKEZİ")).toBe("Samsun'un Merkezi");
	});
});

const line = (id, code, name, extra = {}) => ({ id, code, name, category: "normal", isNight: false, ...extra });

describe("groupDirections", () => {
	it("aynı koddaki gidiş ve dönüşü tek satırda birleştirir, küçük ID önce", () => {
		const groups = groupDirections([line(366, "12", "12 OMÜ - ŞEHİR HASTANESİ"), line(365, "12", "12 ŞEHİR HASTANESİ - OMÜ")]);
		expect(groups).toHaveLength(1);
		expect(groups[0].ids).toEqual([365, 366]);
		expect(groups[0].title).toBe("Şehir Hastanesi - OMÜ");
	});

	it("gece yönlerini gündüz hattından ayırır", () => {
		const groups = groupDirections([
			line(1, "E1", "E1 ŞEHİR HASTANESİ - OMÜ", { category: "ekspres" }),
			line(2, "E1", "E1 OMÜ - ŞEHİR HASTANESİ", { category: "ekspres" }),
			line(3, "E1", "Gece E1 Omü - Şehir Hastanesi", { category: "gece", isNight: true }),
		]);
		expect(groups.map((g) => g.ids)).toEqual([[1, 2], [3]]);
		expect(groups[1].title).toBe("OMÜ - Şehir Hastanesi");
	});

	it("kodsuz hatları tek tek bırakır ve giriş sırasını korur", () => {
		const groups = groupDirections([line(9, "", "KAMPÜS"), line(8, "", "LİMAN"), line(1, "R4", "R4 BARUTHANE - KALKANCA - BARUTHANE")]);
		expect(groups.map((g) => g.ids)).toEqual([[9], [8], [1]]);
	});
});

describe("categoryFilter", () => {
	const day = { mode: "otobus", isNight: false };
	const night = { mode: "otobus", isNight: true };

	it("Tümü her şeyi gösterir, bilinmeyen değer Tümü sayılır", () => {
		for (const g of [day, night, TRAM_GROUP]) {
			expect(categoryFilter(g, "tumu")).toBe(true);
			expect(categoryFilter(g, "bilinmeyen")).toBe(true);
		}
	});

	it("Otobüs gündüz otobüslerini, Gece gece hatlarını, Tramvay tramvayı gösterir", () => {
		expect([day, night, TRAM_GROUP].map((g) => categoryFilter(g, "otobus"))).toEqual([true, false, false]);
		expect([day, night, TRAM_GROUP].map((g) => categoryFilter(g, "gece"))).toEqual([false, true, false]);
		expect([day, night, TRAM_GROUP].map((g) => categoryFilter(g, "tramvay"))).toEqual([false, false, true]);
	});
});

describe("groupNext", () => {
	it("yönlerin en erken seferini seçer; bugünkü sefer yarınkinden önce gelir", () => {
		const g = { ids: [1, 2, 3] };
		expect(groupNext(g, { 1: { time: "06:00", inMinutes: 500, tomorrow: true }, 2: { time: "23:10", inMinutes: 40, tomorrow: false } })).toEqual({ time: "23:10", inMinutes: 40, tomorrow: false });
		expect(groupNext(g, {})).toBeNull();
	});
});

describe("nextText", () => {
	it("sıradaki seferi kısa metne çevirir", () => {
		expect(nextText(null)).toBe("Sefer bilgisi yok");
		expect(nextText({ time: "06:40", inMinutes: 515, tomorrow: true })).toBe("Yarın 06:40");
		expect(nextText({ inMinutes: 0 })).toBe("Şimdi");
		expect(nextText({ inMinutes: 12 })).toBe("12 dk sonra");
		expect(nextText({ inMinutes: 95 })).toBe("1 sa 35 dk sonra");
	});
});
