// Başlangıç içeriğini (projeyi tanıtan duyurular + SSS) D1'e, kapak görsellerini R2'ye yükler. Bir kez çalıştırılır;
// sonrası panelden yönetilir. Tekrar çalıştırmak duyuruları ve SSS'yi başlangıç hâline döndürür.
//
// Kullanım: node scripts/seed-content.js [--local] [--mode staging]

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { BUCKET, modeFromArgs, targetFor } from "../resources.js";

const target = targetFor(modeFromArgs());
const DATABASE_ID = target.d1Id;
const IMAGES = "data/content/images";

const local = process.argv.includes("--local") ? ["--local"] : [];
// .cmd kabuğu üzerinden değil, doğrudan node ile (kabuk uzun argümanı keser)
const cfBin = join(dirname(createRequire(import.meta.url).resolve("cf/package.json")), "bin", "cf");
const cf = (...args) => execFileSync(process.execPath, [cfBin, ...args, ...local, "-q"], { stdio: ["ignore", "ignore", "inherit"] });

for (const file of readdirSync(IMAGES).filter((f) => f.endsWith(".webp"))) {
	// D1'deki image_key mantıksal (öneksiz); R2'de ortam öneki eklenir (worker/files.js ile aynı kural)
	cf("r2", "objects", "put", `${target.filesPrefix}images/announcements/${file}`, "--bucket-name", BUCKET, "--file", join(IMAGES, file), "--content-type", "image/webp");
	console.log(`R2: ${target.filesPrefix}images/announcements/${file}`);
}

// Yorum satırları atılır ("--" ile başlayan değer bayrak sanılır); değer "--sql=" biçiminde verilir.
const sql = readFileSync("data/content/seed.sql", "utf8")
	.split("\n")
	.filter((line) => !line.startsWith("--"))
	.join("\n")
	.trim();
cf("d1", "raw", DATABASE_ID, `--sql=${sql}`);
console.log(`D1: duyurular ve SSS yüklendi (${target.d1Name}, ${local.length ? "yerel" : "uzak"}).`);
