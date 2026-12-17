// Uzak D1'i data/parsed/bundle.json'dan doldurur (ilk kurulum).
//
// Normalde veri panelden "R2'den içe aktar" ile yüklenir; o uç nokta Access arkasındadır.
// İlk kurulumda (ya da panele erişim yokken) aynı importBundle mantığı burada çalışır:
// ifadeler toplanır, değerler SQL'e gömülür ve `cf d1 raw --batch` ile parça parça gönderilir.
//
// Tek transaction değildir (komut satırı ~32 KB ile sınırlı). Script önce tabloları sildiği için
// yarıda kalırsa baştan çalıştırmak güvenlidir.
//
// --only-airport: yalnızca havalimanı servisi tablolarını yazar (diğer veriye ve panel düzenlemelerine dokunmaz).
//
// Kullanım: node scripts/seed-remote.js [bundle.json] [--mode staging | --local] [--only-airport]

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { modeFromArgs, targetFor } from "../resources.js";
import { airportStatements } from "../worker/airport-import.js";
import { bumpVersion, importBundle } from "../worker/importer.js";

const DATABASE_ID = targetFor(modeFromArgs()).d1Id;
const MAX_ARG = 30_000; // Windows CreateProcess sınırı 32 767 karakter

/** Bağlı parametreyi SQL sabitine çevirir. */
function literal(v) {
	if (v === null || v === undefined) return "NULL";
	if (typeof v === "number") {
		if (!Number.isFinite(v)) throw new Error(`Geçersiz sayı: ${v}`);
		return String(v);
	}
	if (typeof v === "boolean") return v ? "1" : "0";
	return `'${String(v).replaceAll("'", "''")}'`;
}

function inline(sql, params) {
	let i = 0;
	const out = sql.replace(/\?/g, () => literal(params[i++]));
	if (i !== params.length) throw new Error(`Parametre sayısı uyuşmuyor: ${sql.slice(0, 60)}`);
	return out;
}

/** D1 arayüzünün importBundle'ın kullandığı kadarını taklit eder, ifadeleri toplar. */
function recordingDb() {
	const statements = [];
	const prepare = (sql) => ({
		sql,
		params: [],
		bind(...params) {
			return { sql, params };
		},
	});
	return {
		statements,
		prepare,
		async batch(stmts) {
			for (const s of stmts) statements.push(inline(s.sql, s.params));
			return [];
		},
	};
}

/** İfadeleri komut satırına sığan parçalara böler. */
function chunk(statements) {
	const chunks = [];
	let current = [];
	let size = 2;
	for (const sql of statements) {
		const item = JSON.stringify({ sql });
		if (item.length > MAX_ARG) throw new Error(`Tek ifade çok büyük (${item.length} karakter)`);
		if (size + item.length + 1 > MAX_ARG && current.length) {
			chunks.push(current);
			current = [];
			size = 2;
		}
		current.push(item);
		size += item.length + 1;
	}
	if (current.length) chunks.push(current);
	return chunks.map((items) => `[${items.join(",")}]`);
}

const args = process.argv.slice(2);
const local = args.includes("--local") ? ["--local"] : [];
const bundlePath = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--mode") ?? "data/parsed/bundle.json";
const bundle = JSON.parse(readFileSync(bundlePath, "utf8"));
const onlyAirport = args.includes("--only-airport");
const db = recordingDb();
const summary = onlyAirport ? await db.batch([...airportStatements(db, bundle.airport), bumpVersion(db)]) : await importBundle(db, bundle);

// .cmd kabuğu üzerinden değil, doğrudan node ile: kabuk 8 KB'ta keser.
const cfBin = join(dirname(createRequire(import.meta.url).resolve("cf/package.json")), "bin", "cf");
const batches = chunk(db.statements);
console.log(`${db.statements.length} ifade, ${batches.length} parça gönderilecek…`);

batches.forEach((batch, i) => {
	execFileSync(process.execPath, [cfBin, "d1", "raw", DATABASE_ID, "--batch", batch, ...local, "-q"], { stdio: ["ignore", "ignore", "inherit"] });
	process.stdout.write(`\r${i + 1}/${batches.length}`);
});
console.log(onlyAirport ? `\nTamam: havalimanı servisi, ${bundle.airport.trips.length} sefer.` : `\nTamam: ${summary.lines} hat, ${summary.stops} durak, ${summary.departures} sefer.`);
