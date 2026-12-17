// Bir SQL dosyasını hedef ortamın D1'inde çalıştırır (ör. data/content/tram-stations.sql).
// Yorum satırları atılır: "--" ile başlayan değer cf'de bayrak sanılır; değer "--sql=" biçiminde verilir.
//
// Kullanım: node scripts/run-sql.js <dosya.sql> [--local] [--mode staging]

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { modeFromArgs, targetFor } from "../resources.js";

const args = process.argv.slice(2);
const file = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--mode");
if (!file) {
	console.error("Kullanım: node scripts/run-sql.js <dosya.sql> [--local] [--mode staging]");
	process.exit(1);
}

const target = targetFor(modeFromArgs());
const local = args.includes("--local") ? ["--local"] : [];
const cfBin = join(dirname(createRequire(import.meta.url).resolve("cf/package.json")), "bin", "cf");
const sql = readFileSync(file, "utf8")
	.split("\n")
	.filter((line) => !line.trimStart().startsWith("--"))
	.join("\n")
	.trim();

execFileSync(process.execPath, [cfBin, "d1", "raw", target.d1Id, `--sql=${sql}`, ...local, "-q"], { stdio: ["ignore", "ignore", "inherit"] });
console.log(`${file} → ${target.d1Name}${local.length ? " (yerel)" : ""}`);
