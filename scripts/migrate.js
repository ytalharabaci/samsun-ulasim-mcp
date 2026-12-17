// D1 migrasyonlarını hedef ortamın veritabanına uygular. Kimlikler resources.js'te.
//
// Kullanım: node scripts/migrate.js [--local] [--mode staging]

import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { modeFromArgs, targetFor } from "../resources.js";

const target = targetFor(modeFromArgs());
const local = process.argv.includes("--local") ? ["--local"] : [];
const cfBin = join(dirname(createRequire(import.meta.url).resolve("cf/package.json")), "bin", "cf");

console.log(`D1 migrasyonları: ${target.d1Name}${local.length ? " (yerel)" : ""}`);
execFileSync(process.execPath, [cfBin, "d1", "migrations", "apply", target.d1Id, ...local], { stdio: "inherit" });
