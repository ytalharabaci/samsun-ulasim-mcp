import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";
import { track } from "../analytics.js";
import { fareForPlan, findLines, InputError, lineDetail, NotFoundError, resolveLines, tariff } from "../services.js";
import { departures } from "../timetable.js";
import { getCatalog } from "../db.js";

const tl = (n) => `${Number(n).toFixed(2).replace(".", ",")} TL`;
const READ_ONLY = { readOnlyHint: true, openWorldHint: false };

/** Metin + yapılandırılmış veri: model metni okur, istemci veriyi kullanabilir. */
const reply = (text, data) => ({ content: [{ type: "text", text }], structuredContent: data });
const fail = (message) => ({ content: [{ type: "text", text: message }], isError: true });

/**
 * @param {any} env
 * @param {string} name
 * @param {(args: any) => Promise<ReturnType<typeof reply>>} fn
 */
const tool = (env, name, fn) => async (args) => {
	const started = Date.now();
	let status = 200;
	try {
		return await fn(args);
	} catch (e) {
		if (e instanceof InputError || e instanceof NotFoundError) {
			status = 400;
			return fail(e.message);
		}
		status = 500;
		console.error(e);
		return fail("Beklenmeyen bir hata oluştu.");
	} finally {
		track(env, { channel: "mcp", name, line: args?.line ?? null, ms: Date.now() - started, status });
	}
};

/** @param {{ DB: D1Database }} env */
function createServer(env) {
	const db = env.DB;
	const server = new McpServer({ name: "samsun-ulasim", version: "1.0.0" });

	server.registerTool(
		"search_lines",
		{
			title: "Hat ara",
			description:
				"Samsun otobüs hatlarını hat koduna (R4, 12, E1), hat adına, güzergâhtaki önemli lokasyona veya durak adına göre arar. " +
				"Kullanıcı bir yer adı söylediğinde (\"Atakent'ten geçen hatlar\", \"Üniversiteye giden otobüs\") önce bunu çağır. " +
				"Türkçe karakter ve büyük/küçük harf duyarsızdır. Dönen 'id' ya da 'code' diğer araçlarda kullanılır. " +
				"Aynı kod genelde iki yönü (iki ayrı hat kaydı) karşılar.",
			inputSchema: z.object({
				query: z.string().min(1).describe("Hat kodu, hat adı, lokasyon ya da durak adı"),
				limit: z.number().int().min(1).max(30).optional().describe("En fazla sonuç (varsayılan 10)"),
			}),
			annotations: READ_ONLY,
		},
		tool(env, "search_lines", async ({ query, limit = 10 }) => {
			const results = await findLines(db, query, limit);
			if (!results.length) return reply(`"${query}" için hat bulunamadı.`, { results });
			const why = { code: "kod", code_prefix: "kod", name: "hat adı", landmark: "önemli lokasyon", stop: "durak" };
			const lines = results.map(
				(r) => `- [${r.id}] ${r.name}${r.isNight ? " (gece)" : ""} — eşleşme: ${why[r.match]}${r.matchedStop ? ` (${r.matchedStop.name})` : ""}`,
			);
			return reply(`${results.length} hat:\n${lines.join("\n")}`, { results });
		}),
	);

	server.registerTool(
		"get_line",
		{
			title: "Hat detayı",
			description:
				"Bir hattın detayını döner: güzergâh başı ve sonu, önemli lokasyonlar, sıralı durak listesi, tam ve indirimli (öğrenci) ücret. " +
				"'line' olarak hat ID'si ya da hat kodu verilebilir; kod iki yönü kapsıyorsa iki yön de döner.",
			inputSchema: z.object({
				line: z.string().describe("Hat ID'si (\"365\") ya da kodu (\"R4\")"),
				includeStops: z.boolean().optional().describe("Tüm durak listesini ekle (varsayılan true)"),
			}),
			annotations: READ_ONLY,
		},
		tool(env, "get_line", async ({ line, includeStops = true }) => {
			const catalog = await getCatalog(db);
			const details = await Promise.all(resolveLines(catalog, line).map((l) => lineDetail(db, l.id, { shape: false })));
			const text = details
				.map((d) => {
					const head = [
						`[${d.id}] ${d.name}`,
						`Güzergâh: ${d.start?.name ?? "?"} → ${d.end?.name ?? "?"}`,
						d.landmarks.length ? `Önemli lokasyonlar: ${d.landmarks.join(", ")}` : null,
						`Ücret: tam ${tl(d.fare.tam)}, indirimli ${tl(d.fare.indirimli)}${d.fare.source === "genel_tarife" ? " (hattın ücreti yok, genel tarife)" : ""}`,
						`Durak sayısı: ${d.stops.length}`,
					];
					if (includeStops) head.push(`Duraklar: ${d.stops.map((s) => s.name).join(" → ")}`);
					return head.filter(Boolean).join("\n");
				})
				.join("\n\n");
			const data = details.map(({ stops, ...d }) => (includeStops ? { ...d, stops: stops.map(({ code, name }) => ({ code, name })) } : d));
			return reply(text, { lines: data });
		}),
	);

	server.registerTool(
		"get_next_departures",
		{
			title: "Sıradaki seferler",
			description:
				"Bir hattın İstanbul saatine (Europe/Istanbul) göre sıradaki seferlerini ve kaç dakika kaldığını döner; " +
				"bugünün seferleri bittiyse ertesi günün seferlerine geçer. Gün tipi (hafta içi / cumartesi / pazar) otomatik belirlenir. " +
				"Başka bir saat için 'at' (\"HH:MM\"), başka bir gün tipi için 'day' ver. " +
				"Tramvay için line = \"tramvay\": tramvayda saat listesi yoktur, o andaki sefer sıklığı (kaç dakikada bir) döner.",
			inputSchema: z.object({
				line: z.string().describe("Hat ID'si, hat kodu (\"R4\") ya da \"tramvay\""),
				at: z.string().optional().describe("Sorgu saati, \"HH:MM\" (İstanbul). Boşsa şu an."),
				day: z.enum(["hafta_ici", "cumartesi", "pazar"]).optional().describe("Gün tipi. Boşsa bugün."),
				limit: z.number().int().min(1).max(20).optional().describe("Yön başına sefer sayısı (varsayılan 5)"),
			}),
			annotations: READ_ONLY,
		},
		tool(env, "get_next_departures", async ({ line, at, day, limit = 5 }) => {
			const r = await departures(db, line, { at, day, limit });
			const head = `${r.when.dayLabel}, saat ${r.when.time} (İstanbul) itibarıyla:`;

			if (r.mode === "tramvay") {
				const h = r.headway;
				if (!h.running) return reply(`${head}\nTramvay şu an çalışmıyor. İlk sefer ${h.firstAt}.`, r);
				const segs = h.segments.map((s) => `- ${s.segment}: ${s.minutes} dakikada bir`);
				return reply(`${head}\nTramvay ${h.from}–${h.to} aralığında sefer sıklığı:\n${segs.join("\n")}\n(Tramvay için saat listesi yayımlanmıyor.)`, r);
			}

			const blocks = r.directions.map((d) => {
				const title = `[${d.id}] ${d.name}${d.from ? ` — kalkış: ${d.from}` : ""}`;
				if (!d.hasSchedule) return `${title}\n  Bu hat için sefer saati yayımlanmamış.`;
				if (!d.next.length) return `${title}\n  Yakında sefer yok.`;
				const items = d.next.map((n) => `${n.time}${n.tomorrow ? " (yarın)" : ""} — ${n.inMinutes} dk sonra`);
				return `${title}\n  ${items.join("\n  ")}`;
			});
			return reply(`${head}\n\n${blocks.join("\n\n")}`, r);
		}),
	);

	server.registerTool(
		"calculate_fare",
		{
			title: "Ücret hesapla",
			description:
				"Bir yolculuk planının toplam ücretini aktarma kuralını uygulayarak ve adım adım açıklayarak hesaplar. " +
				"Her biniş için 'line' (otobüs hattı ID/kodu) ya da 'tram' (tramvay istasyon kademesi: \"1-24\", \"1-42\", \"kampus\") ve " +
				"'atMin' (ilk binişten kaç dakika sonra binildiği; ilk biniş 0) ver. " +
				"passenger: \"tam\" ya da \"indirimli\" (öğrenci/eğitim). Tramvay kademesi bilinmiyorsa \"1-42\" (en geniş) kullan ve bunu kullanıcıya söyle. " +
				"Kural: 60 dk içindeki ilk aktarma ücretsiz, daha pahalı hatta geçilirse fark alınır; sonraki ya da 60 dk sonraki aktarmalar sabit aktarma ücretlidir.",
			inputSchema: z.object({
				passenger: z.enum(["tam", "indirimli"]),
				legs: z
					.array(
						z.object({
							line: z.string().optional().describe("Otobüs hattı ID'si ya da kodu"),
							tram: z.enum(["1-24", "1-42", "kampus"]).optional().describe("Tramvay kademesi"),
							atMin: z.number().min(0).describe("İlk binişten itibaren dakika"),
						}),
					)
					.min(1)
					.max(6),
			}),
			annotations: READ_ONLY,
		},
		tool(env, "calculate_fare", async (plan) => {
			const r = await fareForPlan(db, plan);
			const steps = r.steps.map((s, i) => `${i + 1}. ${s.label}: ${tl(s.charged)} — ${s.explanation}`);
			return reply(`Yolcu: ${r.passenger}\n${steps.join("\n")}\nToplam: ${r.totalText}`, r);
		}),
	);

	server.registerTool(
		"get_fare_tariff",
		{
			title: "Ücret tarifesi",
			description: "Genel ücret tarifesini (tramvay istasyon kademeleri, otobüs hat tipleri; tam ve indirimli) ve aktarma kuralını döner.",
			inputSchema: z.object({}),
			annotations: READ_ONLY,
		},
		tool(env, "get_fare_tariff", async () => {
			const t = await tariff(db);
			const row = (x) => `- ${x.label}: tam ${tl(x.tam)}, indirimli ${tl(x.indirimli)}`;
			const a = t.aktarma;
			const text = [
				"Tramvay:",
				...t.tramvay.map(row),
				"Otobüs:",
				...t.otobus.map(row),
				`Aktarma: ${a.ucretsizPencereDk} dk içindeki ilk ${a.ucretsizAktarmaSayisi} aktarma ücretsiz${a.farkAlinir ? " (pahalı hatta geçişte fark alınır)" : ""}; diğerleri ${tl(a.ucretliAktarmaTL)}.`,
				t.not,
			].join("\n");
			return reply(text, t);
		}),
	);

	return server;
}

/**
 * @param {Request} request
 * @param {any} env
 * @param {ExecutionContext} ctx
 */
export function handleMcp(request, env, ctx) {
	return createMcpHandler(() => createServer(env), {
		allowedHostnames: env.MCP_HOSTNAMES ? String(env.MCP_HOSTNAMES).split(",") : undefined,
	})(request, env, ctx);
}
