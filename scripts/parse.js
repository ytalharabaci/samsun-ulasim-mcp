// Snapshot (ham HTML) → data/parsed/bundle.json
// Tek seferlik, yerelde çalışır: `pnpm parse`
import { load } from "cheerio";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { trNormalize } from "../worker/search.js";
import { buildAirport } from "./parse-airport.js";

const DAY_BLOCKS = { haftaIciContent: "hafta_ici", cumartesiContent: "cumartesi", pazarContent: "pazar" };

/** "34.50 TL" | "34,50" → 34.5 */
export const toNumber = (s) => {
	const m = String(s).match(/\d+(?:[.,]\d+)?/);
	return m ? Number(m[0].replace(",", ".")) : null;
};

const clean = (s) => s.replace(/\s+/g, " ").trim();
const round5 = (n) => Math.round(n * 1e5) / 1e5;

/** "50100 - ŞEHİR HASTANESİ ACİL" → { code, name } */
export const parseStopRef = (s) => {
	const m = clean(s).match(/^(\d+)\s*-\s*(.+)$/);
	return m ? { code: m[1], name: m[2] } : null;
};

/**
 * Başlıktan hat kodu: baştaki "GECE" atlanır, rakam içeren ilk kelime koddur.
 * "12 ŞEHİR HASTANESİ - OMÜ" → "12", "Gece E1 Omü - …" → "E1", "SAMSUN - TERME" → ""
 */
export const parseLineCode = (title) => {
	const [first, second] = title.split(" ");
	const token = first.toLocaleUpperCase("tr-TR") === "GECE" ? second : first;
	return /\d/.test(token ?? "") ? token.toLocaleUpperCase("tr-TR") : "";
};

/** Hat detay sayfası → hat + durak + sefer verisi */
export function parseLinePage(html, id) {
	const $ = load(html);
	const title = clean($("title").text().replace(/\s*-\s*Samulaş\s*$/i, ""));
	const code = parseLineCode(title);

	// Sefer saatleri
	const departures = [];
	for (const [blockId, dayType] of Object.entries(DAY_BLOCKS)) {
		$(`#${blockId} .col-4`).each((_, el) => {
			const m = clean($(el).text()).match(/^(\d{2}):(\d{2})\s*(\*)?/);
			if (m) departures.push({ lineId: id, dayType, time: `${m[1]}:${m[2]}`, hasFootnote: Boolean(m[3]) });
		});
	}

	// Ücret ve güzergâh bilgisi: "etiket | değer" satırları
	const rows = {};
	$("#UcretContent .row, #GuzergahContent .row").each((_, row) => {
		const cols = $(row).children("div");
		if (cols.length >= 2) rows[clean($(cols[0]).text())] = $(cols[1]);
	});
	const text = (key) => (rows[key] ? clean(rows[key].text()) : "");
	const fareFull = toNumber(text("Tam Yolcu Bileti"));
	const fareReduced = toNumber(text("İndirimli Yolcu Bileti"));
	const landmarks = rows["Güzergâh Üzerinde Önemli Lokasyonlar"]
		? rows["Güzergâh Üzerinde Önemli Lokasyonlar"]
				.html()
				.split(/<br\s*\/?>|,/i)
				.map((s) => clean(load(s).text()))
				.filter(Boolean)
		: [];

	const pdfHref = $('a[href*="line_pdfs/"]').first().attr("href");

	// Harita verisi: <script> içindeki routeGeoJson ve marker blokları (yorum satırları hariç)
	const script = html
		.split("\n")
		.filter((l) => !l.trim().startsWith("//"))
		.join("\n");

	let shape = [];
	const geo = script.match(/var routeGeoJson = (\{.*?\});\s*$/m);
	if (geo) {
		const { coordinates } = JSON.parse(geo[1]).geometry;
		shape = coordinates
			.map((seg) => seg.map(([lng, lat]) => [round5(lat), round5(lng)]))
			// Aynı noktayı tekrarlayan boş segmentleri at
			.filter((seg) => seg.some(([a, b]) => a !== seg[0][0] || b !== seg[0][1]));
	}

	const stops = [];
	const markerRe =
		/var latLng = \[([\d.]+),\s*([\d.]+)\];[\s\S]*?icon = myIcon;\s*title = "<b>\d+ - (\d+) - ([^<]*)<\/b>";/g;
	for (const m of script.matchAll(markerRe)) {
		stops.push({ code: m[3], name: clean(m[4]), lat: round5(Number(m[1])), lng: round5(Number(m[2])) });
	}

	return {
		line: {
			id,
			code,
			name: title,
			mode: "otobus",
			fareFull: fareFull || null, // 0 TL = ücret bilgisi yok
			fareReduced: fareFull ? fareReduced : null,
			startStop: parseStopRef(text("Güzergâh Başlangıç")),
			endStop: parseStopRef(text("Güzergâh Bitiş")),
			landmarks,
			pdfFile: pdfHref ? basename(pdfHref) : null,
			stopCodes: stops.map((s) => s.code),
			shape,
		},
		stops,
		departures,
	};
}

/** ucret-tarifeleri.html → tarifeler + aktarma kuralı */
export function parseTariffPage(html) {
	const $ = load(html);
	const tariffs = [];
	let transferFee = null;

	$("table").each((_, table) => {
		// Bu sayfadaki tablolarda <thead> yok: başlık da veri de düz <tr>
		const head = clean($(table).text());
		const rows = $(table)
			.find("tr")
			.toArray()
			.map((tr) =>
				$(tr)
					.children("td, th")
					.toArray()
					.map((td) => clean($(td).text())),
			);

		if (/İstasyon sayısı/i.test(head) && /Hafif Raylı/i.test(head)) {
			const tiers = { "1-24 istasyon": "1-24", "1-42 istasyon": "1-42", "Kampüs içi": "kampus" };
			for (const [label, full, reduced] of rows) {
				if (tiers[label]) tariffs.push({ mode: "tramvay", tier: tiers[label], label, full: toNumber(full), reduced: toNumber(reduced) });
			}
		} else if (/Hat Adı/i.test(head)) {
			const tiers = { "Otobüs hatları": "normal", Ekspres: "ekspres", Ring: "ring" };
			for (const [label, full, reduced] of rows) {
				if (tiers[label]) tariffs.push({ mode: "otobus", tier: tiers[label], label, full: toNumber(full), reduced: toNumber(reduced) });
			}
		} else if (/^Teleferik/i.test(head)) {
			// Kaynakta üç kart tipi var; tam ve eğitim tek satırın tam/indirimli değeri olur, ücretsiz kart ayrı satır.
			const fare = (re) => toNumber(rows.find(([label]) => re.test(label ?? ""))?.[1] ?? "");
			tariffs.push(
				{ mode: "teleferik", tier: "tek-yon", label: "Tek yön", full: fare(/^Tam/i), reduced: fare(/^Eğitim/i) },
				{ mode: "teleferik", tier: "ucretsiz-kart", label: "Ücretsiz kart, tek yön", full: fare(/^Ücretsiz/i), reduced: fare(/^Ücretsiz/i) },
			);
		} else if (/^Gezinti Tekneleri/i.test(head)) {
			// Samsunum gezi gemileri: "Samsunum-1 (Merkez)" → samsunum-1
			for (const [label, full, reduced] of rows) {
				const tier = label?.match(/^Samsunum-\d/i)?.[0].toLocaleLowerCase("tr-TR");
				if (tier) tariffs.push({ mode: "gemi", tier, label, full: toNumber(full), reduced: toNumber(reduced) });
			}
		} else if (/^Aktarma/i.test(head)) {
			const fee = rows.flat().find((c) => /\d+[.,]\d+\s*TL/.test(c));
			if (fee) transferFee = toNumber(fee);
		}
	});

	return {
		tariffs,
		// Kaynakta iki metin var: tarife sayfası (1 saat içi ücretsiz, sonrası ücretli) ve
		// hat sayfaları (ilk aktarma ücretsiz, 2. aktarma ücretli). İkisi birleştirildi.
		transferRules: {
			free_window_min: 60,
			free_transfer_count: 1,
			paid_transfer_fee: transferFee,
			charge_difference: 1,
		},
	};
}

/** teleferik.html → çalışma saatleri. Teleferikte sefer listesi ya da sıklık yok, saat aralığında sürekli çalışır. */
export function parseCableCarPage(html) {
	const text = clean(load(html)("body").text());
	const time = (label) => text.match(new RegExp(`${label} saati:\\s*(\\d{2}:\\d{2})`, "i"))?.[1] ?? null;
	return { open: time("Başlangıç"), close: time("Bitiş") };
}

/**
 * deniz-araclari.html → Altınkaya 55 feribotu: iki iskelenin kalkış saatleri, yolcu ve araç ücretleri, gece tarifesi çarpanı.
 * Sayfa yapısız metin; etiketler ("Kayıkbaşı Kalkış", "Tam Kişi : 20,00 TL") üzerinden okunur.
 */
export function parseFerryPage(html) {
	const text = clean(load(html)("body").text());
	const ferry = text.slice(text.search(/ALTINKAYA 55 FER[İI]BOT/i));
	const times = (label) => [...(ferry.match(new RegExp(`${label} Kalkış\\s*([\\d:\\s-]+)`))?.[1] ?? "").matchAll(/\d{2}:\d{2}/g)].map((m) => m[0]);
	const money = (s) => Number(s.replace(/\./g, "").replace(",", "."));

	const fares = ferry.slice(ferry.indexOf("Sefer Ücretleri"), ferry.indexOf("**"));
	const person = (label) => money(fares.match(new RegExp(`${label}\\s*:\\s*([\\d.]+,\\d{2})`))?.[1] ?? "");
	const tariffs = [{ mode: "feribot", tier: "yolcu", label: "Yolcu", full: person("Tam Kişi"), reduced: person("Öğrenci") }];

	// Araçlar: yolcu satırlarından sonra "Etiket : 100,00 TL" dizisi. Açıklama parantezi (kamu indirimi) etiket değildir.
	const vehicles = fares.slice(fares.indexOf("Öğrenci")).replace(/^Öğrenci\s*:\s*[\d.,]+\s*TL/, "").replace(/\(Kamu[^)]*\)/g, "");
	for (const [, raw, amount] of vehicles.matchAll(/([^:]+?)\s*:\s*([\d.]+,\d{2})\s*TL/g)) {
		const label = clean(raw).replace(/\s*\(/g, " (");
		const fare = money(amount);
		tariffs.push({ mode: "feribot-arac", tier: trNormalize(label).replace(/ /g, "-"), label, full: fare, reduced: fare });
	}

	const multiplier = ferry.match(/(\d+(?:,\d+)?)\s*katı/)?.[1];
	return {
		departures: { kayikbasi: times("Kayıkbaşı"), kurucay: times("Kuruçay") },
		tariffs,
		nightMultiplier: multiplier ? Number(multiplier.replace(",", ".")) : null,
	};
}

/** tramvay.html → gün tipi / saat aralığı / segment bazında sefer sıklığı */
export function parseTramPage(html) {
	const $ = load(html);
	const headways = [];
	for (const [blockId, dayType] of Object.entries(DAY_BLOCKS)) {
		const table = $(`#${blockId} table`);
		const segments = table
			.find("thead tr")
			.last()
			.children("th")
			.toArray()
			.map((th) => $(th).html().split(/<br\s*\/?>/i).map((s) => clean(load(s).text())).join(" → "));
		table.find("tbody tr").each((_, tr) => {
			const cells = $(tr).children("td").toArray().map((td) => clean($(td).text()));
			const [from, to, ...mins] = cells;
			mins.forEach((m, i) => {
				headways.push({
					dayType,
					fromTime: from.slice(0, 5),
					toTime: to.slice(0, 5),
					direction: i < 3 ? "yurtlar_tekkekoy" : "tekkekoy_yurtlar",
					segment: segments[i],
					minutes: toNumber(m),
				});
			});
		});
	}
	return headways;
}

/** Liste sayfaları → gece hatlarının ID kümesi + listede görünen tüm ID'ler */
export function parseListPages(files) {
	const night = new Set();
	const listed = new Set();
	for (const { name, html } of files) {
		for (const m of html.matchAll(/otobus-detay\/(\d+)/g)) {
			listed.add(Number(m[1]));
			if (name.includes("tip=gece")) night.add(Number(m[1]));
		}
	}
	return { night, listed };
}

/** Hattın kategorisini ücretinden ve adından çıkarır */
export function categorize(line, tariffs, isNight) {
	if (isNight) return "gece";
	const ring = tariffs.find((t) => t.mode === "otobus" && t.tier === "ring");
	const normal = tariffs.find((t) => t.mode === "otobus" && t.tier === "normal");
	if (/EKSPRES/i.test(line.name)) return "ekspres";
	if (ring && line.fareFull === ring.full) return "ring";
	if (normal && line.fareFull === normal.full) return "normal";
	return "ozel";
}

export function buildBundle(dir) {
	const read = (f) => readFileSync(join(dir, f), "utf8");
	const report = { warnings: [] };

	const { tariffs, transferRules } = parseTariffPage(read("ucret-tarifeleri.html"));
	const tramHeadways = parseTramPage(read("tramvay.html"));
	const cableCar = parseCableCarPage(read("teleferik.html"));
	const ferryPage = parseFerryPage(read("deniz-araclari.html"));
	tariffs.push(...ferryPage.tariffs);
	const ferry = { departures: ferryPage.departures, nightMultiplier: ferryPage.nightMultiplier };
	// Havalimanı servisi ayrı bir siteden (Samair), kendi snapshot klasöründe
	const airport = buildAirport(join(dir, "..", "samair-snapshot"));
	const listFiles = readdirSync(dir)
		// Windows'ta "?" dosya adında olamadığı için wget onu U+F03F ile değiştirmiş; ikisini de kabul et
		.filter((f) => /^otobusler([?].*)?\.html$/.test(f) && !f.includes("${"))
		.map((name) => ({ name, html: read(name) }));
	const { night, listed } = parseListPages(listFiles);

	const pdfDir = join(dir, "assets/uploaded/line_pdfs");
	const pdfs = new Set(existsSync(pdfDir) ? readdirSync(pdfDir) : []);

	const lines = [];
	const stopsByCode = new Map();
	const departures = [];

	const detailFiles = readdirSync(join(dir, "otobus-detay")).filter((f) => f.endsWith(".html"));
	for (const file of detailFiles) {
		const id = Number(basename(file, ".html"));
		const parsed = parseLinePage(read(join("otobus-detay", file)), id);
		const line = parsed.line;
		line.isNight = night.has(id);
		line.category = categorize(line, tariffs, line.isNight);
		if (line.pdfFile && !pdfs.has(line.pdfFile)) {
			report.warnings.push(`${id}: PDF snapshot'ta yok (${line.pdfFile})`);
			line.pdfFile = null;
		}
		for (const s of parsed.stops) {
			const prev = stopsByCode.get(s.code);
			if (!prev) stopsByCode.set(s.code, s);
			else if (prev.name !== s.name) report.warnings.push(`Durak ${s.code} farklı adla: "${prev.name}" / "${s.name}"`);
		}
		lines.push(line);
		departures.push(...parsed.departures);
	}
	lines.sort((a, b) => a.id - b.id);

	const ids = new Set(lines.map((l) => l.id));
	report.lineCount = lines.length;
	report.stopCount = stopsByCode.size;
	report.departureCount = departures.length;
	report.missingDetail = [...listed].filter((id) => !ids.has(id)).sort((a, b) => a - b);
	report.notListed = [...ids].filter((id) => !listed.has(id)).sort((a, b) => a - b);
	report.withoutStops = lines.filter((l) => !l.stopCodes.length).map((l) => l.id);
	report.withoutShape = lines.filter((l) => !l.shape.length).map((l) => l.id);
	report.withoutDepartures = lines.filter((l) => !departures.some((d) => d.lineId === l.id)).map((l) => l.id);
	report.withoutFare = lines.filter((l) => !l.fareFull).map((l) => l.id);
	report.categories = lines.reduce((acc, l) => ({ ...acc, [l.category]: (acc[l.category] || 0) + 1 }), {});

	return {
		generatedAt: new Date().toISOString(),
		lines,
		stops: [...stopsByCode.values()],
		departures,
		tariffs,
		transferRules,
		tramHeadways,
		cableCar,
		ferry,
		...(airport && { airport }),
		report,
	};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const root = fileURLToPath(new URL("..", import.meta.url));
	const bundle = buildBundle(join(root, "samulas/samulas-snapshot"));
	mkdirSync(join(root, "data/parsed"), { recursive: true });
	const out = join(root, "data/parsed/bundle.json");
	writeFileSync(out, JSON.stringify(bundle));
	const { warnings, ...summary } = bundle.report;
	console.log(JSON.stringify(summary, null, 2));
	if (warnings.length) console.log(`\n${warnings.length} uyarı:\n- ${warnings.slice(0, 20).join("\n- ")}`);
	console.log(`\n→ ${out} (${(JSON.stringify(bundle).length / 1024).toFixed(0)} KB)`);
}
