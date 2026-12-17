// Yayın sonrası smoke testi: ortamın gerçekten ayakta olduğunu ve demonun 1-2. adımının
// (MCP'den sıradaki sefer ve aktarmalı ücret) doğru cevap verdiğini doğrular. CI her deploy'dan sonra çalıştırır.
//
// Kullanım: node scripts/smoke-remote.js [--mode staging] [--url https://...]
// --url verilirse panel de o adreste denetlenir, panel host'una yönlendirme kontrolü atlanır.

import { modeFromArgs, targetFor } from "../resources.js";
import { mcpToolText } from "./smoke-lib.js";

const urlArg = process.argv.indexOf("--url");
const target = targetFor(modeFromArgs());
const base = (urlArg > 0 ? process.argv[urlArg + 1] : target.url).replace(/\/$/, "");
// Yönetim paneli ayrı host'ta; sitedeki /admin oraya yönlenir (scripts/redirect-rules.js).
const adminBase = urlArg > 0 ? base : target.adminUrl;

async function get(path, init, origin = base) {
	return fetch(origin + path, { redirect: "manual", signal: AbortSignal.timeout(15_000), ...init });
}

async function mcp(name, args) {
	const res = await get("/mcp", {
		method: "POST",
		headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
		body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
	});
	if (!res.ok) throw new Error(`/mcp ${res.status}`);
	return mcpToolText(await res.text());
}

function expectStatus(res, status) {
	if (res.status !== status) throw new Error(`beklenen ${status}, gelen ${res.status}`);
}

/** @type {[string, () => Promise<void>][]} */
const checks = [
	["sağlık: /api/health veri sürümü dolu", async () => {
		const res = await get("/api/health");
		expectStatus(res, 200);
		const health = await res.json();
		if (!(health.dataVersion > 0)) throw new Error(`dataVersion ${health.dataVersion}`);
	}],
	...["/", "/hatlar", "/teleferik", "/havalimani", "/deniz", "/duyurular", "/sss"].map((path) => [`sayfa: ${path} açılıyor`, async () => expectStatus(await get(path), 200)]),
	["güvenlik: sayfada CSP başlığı var", async () => {
		const csp = (await get("/")).headers.get("content-security-policy") ?? "";
		if (!csp.includes("frame-ancestors 'none'")) throw new Error("CSP eksik");
	}],
	["indeksleme: robots.txt var", async () => {
		const res = await get("/robots.txt");
		expectStatus(res, 200);
		if (!(await res.text()).includes("User-agent")) throw new Error("robots.txt içeriği beklenmedik");
	}],
	...["/admin", "/api/admin/lines"].map((path) => [`panel: ${adminBase}${path} Access'e yönleniyor`, async () => expectStatus(await get(path, {}, adminBase), 302)]),
	...(adminBase === base
		? []
		: [["panel: sitedeki /admin panel host'una yönleniyor", async () => {
				const res = await get("/admin");
				expectStatus(res, 302);
				if (!res.headers.get("location")?.startsWith(`${adminBase}/admin`)) throw new Error(`location: ${res.headers.get("location")}`);
			}]]),
	["MCP: R4 sıradaki seferler", async () => {
		const text = await mcp("get_next_departures", { line: "R4" });
		if (!/\(İstanbul\) itibarıyla/.test(text) || !text.includes("R4")) throw new Error(text.slice(0, 120));
	}],
	["MCP: R4 + tramvay 1-42, 40. dk, indirimli = 23,00 TL", async () => {
		const text = await mcp("calculate_fare", { passenger: "indirimli", legs: [{ line: "R4", atMin: 0 }, { tram: "1-42", atMin: 40 }] });
		if (!text.includes("Toplam: 23,00 TL")) throw new Error(text.slice(0, 200));
	}],
];

/**
 * Özel alan adı ilk bağlandığında DNS ve sertifika birkaç dakika sürebilir: adres cevap verene kadar bekle (en fazla ~5 dk).
 * Sonraki yayınlarda ilk denemede geçer.
 */
async function waitUntilUp(origin, tries = 30) {
	for (let i = 1; i <= tries; i++) {
		try {
			if ((await get("/api/health", {}, origin)).ok) return;
		} catch {
			// DNS ya da TLS henüz hazır değil
		}
		if (i < tries) await new Promise((resolve) => setTimeout(resolve, 10_000));
	}
}

console.log(`Smoke: ${base}`);
await waitUntilUp(base);
if (adminBase !== base) await waitUntilUp(adminBase);
let failed = 0;
for (const [name, run] of checks) {
	try {
		await run();
		console.log(`  ✓ ${name}`);
	} catch (error) {
		failed++;
		console.log(`  ✗ ${name}: ${error.message}`);
	}
}
if (failed) {
	console.error(`${failed} kontrol başarısız.`);
	process.exit(1);
}
console.log("Tüm kontroller geçti.");
