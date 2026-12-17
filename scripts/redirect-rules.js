// Zone'un yönlendirme kurallarını (http_request_dynamic_redirect giriş noktası) iki ortamın panel host'larına göre yazar.
// Fazdaki kuralların tamamını değiştirir: bu fazda bu projenin kuralları dışında kural yoktur.
//
// Kullanım: node scripts/redirect-rules.js            (önizleme: --dry-run, hiçbir şey gönderilmez)
//           node scripts/redirect-rules.js --check    (Cloudflare kuralları doğrular, yazmaz: --validate-only)
//           node scripts/redirect-rules.js --apply    (yazar)

import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { TARGETS } from "../resources.js";
import { redirectRules } from "./redirects.js";

const ZONE = new URL(TARGETS.production.url).host;
const body = JSON.stringify({ rules: [...redirectRules(TARGETS.production), ...redirectRules(TARGETS.staging)] });

const mode = process.argv.includes("--apply") ? [] : process.argv.includes("--check") ? ["--validate-only"] : ["--dry-run"];
const cfBin = join(dirname(createRequire(import.meta.url).resolve("cf/package.json")), "bin", "cf");
execFileSync(process.execPath, [cfBin, "rulesets", "entrypoint", "replace", "http_request_dynamic_redirect", "--zone", ZONE, "--body", body, ...mode], { stdio: "inherit" });
