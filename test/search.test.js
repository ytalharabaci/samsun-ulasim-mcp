import { describe, expect, it } from "vitest";
import { searchLines, searchStops, trNormalize } from "../worker/search.js";

describe("trNormalize", () => {
	it("Türkçe büyük/küçük harf ve aksanlar", () => {
		expect(trNormalize("ŞEHİR Hastanesi-ACİL")).toBe("sehir hastanesi acil");
		expect(trNormalize("IRMAK")).toBe("irmak"); // I → ı → i
		expect(trNormalize("Omü")).toBe("omu");
		expect(trNormalize("  ATAKENT  ")).toBe(trNormalize("atakent"));
		expect(trNormalize(null)).toBe("");
	});
});

const stop = (code, name) => [code, { code, name, name_norm: trNormalize(name) }];
const line = (id, code, name, landmarks = "") => ({ id, code, name, name_norm: trNormalize(`${code} ${name}`), landmarks_norm: trNormalize(landmarks) });

const catalog = {
	lines: [
		line(1, "R4", "R4 ATAKENT - GAR", "100. YIL BULVARI"),
		line(2, "R40", "R40 KURUPELİT - OMÜ"),
		line(3, "12", "12 ŞEHİR HASTANESİ - OMÜ", "BELEDİYE EVLERİ"),
		line(4, "E1", "Gece E1 Omü - Şehir Hastanesi"),
	],
	stops: new Map([stop("10001", "ATAKENT TRAMVAY"), stop("10002", "İLKADIM BELEDİYESİ")]),
	lineStops: new Map([
		[2, ["10001"]],
		[3, ["10002"]],
	]),
};

const ids = (r) => r.map((x) => [x.line.id, x.match]);

describe("searchLines", () => {
	it("tam kod eşleşmesi en üstte, kod öneki sonra", () => {
		expect(ids(searchLines(catalog, "r4"))).toEqual([
			[1, "code"],
			[2, "code_prefix"],
		]);
	});

	it("hat adında arama, büyük/küçük ve Türkçe karakter duyarsız", () => {
		expect(ids(searchLines(catalog, "sehir hastanesi"))).toEqual([
			[3, "name"],
			[4, "name"],
		]);
	});

	it("önemli lokasyonda arama", () => {
		expect(ids(searchLines(catalog, "belediye evleri"))).toEqual([[3, "landmark"]]);
	});

	it("durak adında arama, eşleşen durağı döner", () => {
		const r = searchLines(catalog, "Atakent");
		expect(ids(r)).toEqual([
			[1, "name"],
			[2, "stop"],
		]);
		expect(r[1].matchedStop).toEqual({ code: "10001", name: "ATAKENT TRAMVAY" });
	});

	it("İ/ı: 'ilkadım' ve 'İLKADIM'", () => {
		expect(ids(searchLines(catalog, "ilkadım"))).toEqual([[3, "stop"]]);
		expect(ids(searchLines(catalog, "İLKADIM"))).toEqual([[3, "stop"]]);
	});

	it("boş sorgu ve eşleşmeyen sorgu", () => {
		expect(searchLines(catalog, "  ")).toEqual([]);
		expect(searchLines(catalog, "zzz")).toEqual([]);
	});
});

describe("searchStops", () => {
	it("durak adına göre", () => {
		expect(searchStops(catalog, "atakent").map((s) => s.code)).toEqual(["10001"]);
	});
});
