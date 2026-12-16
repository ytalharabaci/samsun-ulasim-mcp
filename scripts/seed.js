// data/parsed/bundle.json'u çalışan Worker'ın import uç noktasına gönderir.
// Kullanım: pnpm seed [url]   (varsayılan: http://localhost:5173, `pnpm dev` açıkken)
import { readFileSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:5173";
const body = readFileSync(new URL("../data/parsed/bundle.json", import.meta.url));

const res = await fetch(`${base}/api/admin/import`, {
	method: "POST",
	headers: { "content-type": "application/json" },
	body,
});
console.log(res.status, await res.text());
if (!res.ok) process.exit(1);
