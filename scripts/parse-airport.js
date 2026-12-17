// Samair havalimanı servisi snapshot'ı (samulas/samair-snapshot) → bundle'ın airport bölümü.
// Hat sayfalarında güzergâh ve duraklar window.HAT_HARITA içinde JSON olarak gömülü; seferler tarih bazlı bir tablo.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { load } from "cheerio";

const round5 = (n) => Math.round(Number(n) * 1e5) / 1e5;
const clean = (s) => s.replace(/\s+/g, " ").trim();

/** "200 ₺" → 200, "1.250,50 ₺" → 1250.5, boş ya da "—" → null */
export function parsePrice(text) {
	const m = String(text).match(/[\d.]+(,\d+)?/);
	return m ? Number(m[0].replace(/\./g, "").replace(",", ".")) : null;
}

/**
 * hat/hN.html → hat, sıralı duraklar ve güzergâh. Son durak havalimanıdır (ücreti yok).
 * @param {string} html
 * @param {string} code "H1"…
 */
export function parseAirportLinePage(html, code) {
	const data = html.match(/window\.HAT_HARITA = (\{.*?\});/s);
	if (!data) throw new Error(`${code}: HAT_HARITA bulunamadı`);
	const map = JSON.parse(data[1]);
	return {
		code,
		name: clean(load(html)("h1").first().text()),
		color: map.renk,
		shape: map.cizgi.map(([lat, lng]) => [round5(lat), round5(lng)]),
		stops: map.duraklar.map((d) => ({ seq: d.sira, code: d.kod, name: clean(d.ad), lat: round5(d.lat), lng: round5(d.lng), fare: parsePrice(d.fiyat) })),
	};
}

/** seferler.html → tarih bazlı seferler (kalkış hattın ilk durağından, varış havalimanına). */
export function parseAirportTrips(html) {
	const $ = load(html);
	return $("table.sefer-tablo tbody tr[data-tarih]")
		.toArray()
		.map((tr) => {
			const cell = (label) => clean($(tr).children(`td[data-etiket="${label}"]`).text());
			const time = (label) => cell(label).match(/\d{2}:\d{2}/)?.[0] ?? "";
			return {
				line: clean($(tr).find("a.rozet").text()),
				date: $(tr).attr("data-tarih"),
				depart: time("Kalkış"),
				arrive: time("Varış"),
				airlines: cell("Uçak firması"),
				flights: cell("Uçuş bilgisi"),
			};
		});
}

/** Samair snapshot klasörü → { lines, trips }. Klasör yoksa null (bundle'da airport bölümü olmaz). */
export function buildAirport(dir) {
	if (!existsSync(dir)) return null;
	const read = (f) => readFileSync(join(dir, f), "utf8");
	const lines = ["H1", "H2", "H3", "H4"].map((code) => parseAirportLinePage(read(`hat/${code.toLowerCase()}.html`), code));
	return { lines, trips: parseAirportTrips(read("seferler.html")) };
}
