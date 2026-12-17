// MCP: havalimanı servisi (Samair) aracı. Veri REST API ile aynı servis fonksiyonundan gelir.
import { z } from "zod";
import { airportNext } from "../airport-services.js";
import { READ_ONLY, reply, tl, tool } from "./mcp-shared.js";

/**
 * Model için düz metin: eşleşen duraklar ve ücretleri, sıradaki servisler, veri yoksa kaynağa yönlendirme.
 * @param {Awaited<ReturnType<typeof airportNext>>} r
 */
export function airportText(r) {
	const out = [`${r.when.date} saat ${r.when.time} (İstanbul) itibarıyla:`];
	if (r.matches) {
		out.push("Biniş durakları:", ...r.matches.map((m) => `- ${m.stop.name}: ${m.line.code} ${m.line.name}, ${tl(m.stop.fare)}`));
	}
	if (!r.next.length) {
		out.push(
			`${r.when.date} ve ertesi gün için sefer bilgisi yok.${r.lastDate ? ` Elimizdeki son sefer tarihi ${r.lastDate}.` : ""}`,
			`Sefer saatleri uçuşlara göre belirlenir; güncel saatler ve rezervasyon: ${r.source}`,
		);
		return out.join("\n");
	}
	out.push(
		"Sıradaki servisler:",
		...r.next.map(
			(t) => `- ${t.line} ${t.depart}${t.tomorrow ? " (yarın)" : ""} (${t.inMinutes} dk sonra) → havalimanı ${t.arrive}; uçuşlar: ${t.airlines} ${t.flights}`,
		),
		"Kalkış saati hattın ilk durağındandır; ara duraklardan geçiş saati yayımlanmıyor, durakta en az 10 dk önce olun.",
		`Ücret araçta ödenir. Rezervasyon (ücretsiz) ve güncel saatler: ${r.source}`,
	);
	return out.join("\n");
}

/**
 * @param {import("@modelcontextprotocol/server").McpServer} server
 * @param {{ DB: D1Database }} env
 */
export function registerAirportTools(server, env) {
	server.registerTool(
		"get_airport_shuttle",
		{
			title: "Havalimanı servisi",
			description:
				"Çarşamba Havalimanı'na giden servis otobüslerini (Samair; H1 Üniversite, H2 Otogar/TTTM, H3 Yakakent-Bafra, H4 Terme-Çarşamba) döner: " +
				"hangi duraktan binilir, ücret (durağa göre) ve sıradaki servisler uçuş bilgisiyle. " +
				"Kullanıcı havalimanına nasıl gideceğini, servis saatini ya da ücretini sorduğunda kullan. " +
				"'from' bir semt ya da durak adıdır (\"Atakent\", \"Bafra\"); 'date' (YYYY-MM-DD) ve 'at' (HH:MM) başka bir an için. " +
				"Seferler tarih bazlıdır, uçuşlara göre değişir; elde olmayan tarihler için kaynak site bağlantısı döner.",
			inputSchema: z.object({
				from: z.string().min(2).optional().describe("Biniş durağı ya da semt adı"),
				line: z.enum(["H1", "H2", "H3", "H4"]).optional().describe("Hat kodu"),
				date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("Tarih, YYYY-MM-DD. Boşsa bugün."),
				at: z.string().regex(/^\d{1,2}:\d{2}$/).optional().describe("Saat, HH:MM (İstanbul). Boşsa şu an (tarih verildiyse 00:00)."),
				limit: z.number().int().min(1).max(10).optional().describe("En fazla servis (varsayılan 5)"),
			}),
			annotations: READ_ONLY,
		},
		tool(env, "get_airport_shuttle", async (args) => {
			const r = await airportNext(env.DB, args);
			return reply(airportText(r), r);
		}),
	);
}
