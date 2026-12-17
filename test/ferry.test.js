import { describe, expect, it } from "vitest";
import { parseFerryPage } from "../scripts/parse.js";
import { ferryNow, nightNote } from "../src/ferry.js";
import { ferryNext, ferryPiers } from "../worker/ferry.js";
import { ferryText } from "../worker/routes/mcp-shared.js";
import { istanbulClock } from "../worker/time.js";

// 2026-12-18 Cuma. İstanbul = UTC+3.
const at = (s) => istanbulClock(new Date(`${s}Z`));

// Kaynak sayfanın feribot bölümüyle aynı düz metin (snapshot'ı olmayan ortamda da çalışsın diye)
const PAGE = `<html><body><main>
<h3>ALTINKAYA 55 FERİBOT</h3>
<p>Kayıkbaşı Kalkış</p><p>06:30 - 08:00 - 09:30 - 14:00 - 17:30 - 19:30</p>
<p>Kuruçay Kalkış</p><p>07:30 - 08:30 - 11:00 - 15:30 - 18:30 - 20:30</p>
<p>Sefer Saati</p><p>Sefer Ücretleri</p>
<p>Tam Kişi : 20,00 TL</p><p>Öğrenci : 10,00 TL</p><p>Otomobil, Minibüs, Römorksuz Traktör : 100,00 TL</p><p>Kamyon(Dolu) : 750,00 TL</p>
<p>İş Makinası : 950,00 TL (Kamu araçlarında %50 indirim uygulanır. İş makinası, itfaiye, cankurtaran, resmi kurum cenaze aracı ve kolluk güçlerinin araçlarından ücret alınmaz.)</p>
<p>Otobüs(10m üstü) : 500,00 TL</p>
<p>** Feribot Hattında, sefer tarifesinin dışındaki zaman dilimlerinde gece tarifesi üzerinden ücretlendirme yapılmaktadır. Gece tarifesi ücreti; gündüz tarifesi ücretinin 1,5 katı olarak uygulanmaktadır.</p>
<p>Konum</p>
</main></body></html>`;

describe("parseFerryPage", () => {
	const ferry = parseFerryPage(PAGE);

	it("iki iskelenin kalkış saatleri", () => {
		expect(ferry.departures.kayikbasi).toEqual(["06:30", "08:00", "09:30", "14:00", "17:30", "19:30"]);
		expect(ferry.departures.kurucay).toEqual(["07:30", "08:30", "11:00", "15:30", "18:30", "20:30"]);
	});

	it("yolcu ücreti tam ve öğrenci tek satırda", () => {
		expect(ferry.tariffs).toContainEqual({ mode: "feribot", tier: "yolcu", label: "Yolcu", full: 20, reduced: 10 });
	});

	it("araç ücretleri: açıklama parantezi etiketi bozmaz", () => {
		const cars = ferry.tariffs.filter((t) => t.mode === "feribot-arac");
		expect(cars).toContainEqual({ mode: "feribot-arac", tier: "otomobil-minibus-romorksuz-traktor", label: "Otomobil, Minibüs, Römorksuz Traktör", full: 100, reduced: 100 });
		expect(cars).toContainEqual({ mode: "feribot-arac", tier: "is-makinasi", label: "İş Makinası", full: 950, reduced: 950 });
		expect(cars).toContainEqual({ mode: "feribot-arac", tier: "otobus-10m-ustu", label: "Otobüs (10m üstü)", full: 500, reduced: 500 });
		expect(cars.map((c) => c.tier)).not.toContain("tam-kisi");
	});

	it("gece tarifesi çarpanı", () => {
		expect(ferry.nightMultiplier).toBe(1.5);
	});
});

describe("ferryPiers / ferryNext", () => {
	const piers = ferryPiers([
		{ pier: "kurucay", time: "07:30" },
		{ pier: "kayikbasi", time: "06:30" },
		{ pier: "kayikbasi", time: "19:30" },
	]);

	it("iskeleler sabit sırada, varış yönüyle", () => {
		expect(piers.map((p) => [p.id, p.name, p.to])).toEqual([
			["kayikbasi", "Kayıkbaşı", "Kuruçay"],
			["kurucay", "Kuruçay", "Kayıkbaşı"],
		]);
		expect(piers[0].times).toEqual(["06:30", "19:30"]);
	});

	it("sıradaki kalkışlar; günün son seferinden sonra ertesi güne geçer (her gün aynı saatler)", () => {
		const [k, c] = ferryNext(piers, at("2026-12-18T17:00:00"), 2); // cuma 20:00
		expect(k.next).toEqual([{ time: "06:30", inMinutes: 630, tomorrow: true }, { time: "19:30", inMinutes: 1410, tomorrow: true }]);
		expect(c.next[0]).toMatchObject({ time: "07:30", tomorrow: true });
	});

	it("istemci aynı hesabı yapar", () => {
		expect(ferryNow(piers, at("2026-12-18T16:00:00"), 1)[0].next).toEqual([{ time: "19:30", inMinutes: 30, tomorrow: false }]); // cuma 19:00
	});
});

describe("ferryText", () => {
	it("model için iki yönün sıradaki kalkışları", () => {
		const text = ferryText(ferryNext(ferryPiers([{ pier: "kayikbasi", time: "19:30" }]), at("2026-12-18T16:00:00"), 3));
		expect(text).toContain("Kayıkbaşı → Kuruçay: 19:30 (30 dk sonra)");
		expect(text).toContain("Kuruçay → Kayıkbaşı: sefer saati yayımlanmamış");
	});
});

describe("nightNote", () => {
	it("çarpanı Türkçe biçimde yazar", () => {
		expect(nightNote(1.5)).toBe("Sefer saatleri dışındaki geçişlerde gece tarifesi uygulanır: gündüz ücretinin 1,5 katı.");
		expect(nightNote(null)).toBeNull();
	});
});
