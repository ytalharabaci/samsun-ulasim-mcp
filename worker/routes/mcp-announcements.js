// MCP: duyuru aracı. Veri REST API ile aynı servis fonksiyonundan gelir.
import { z } from "zod";
import { listAnnouncements } from "../content-services.js";
import { READ_ONLY, reply, tool } from "./mcp-shared.js";

const date = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeZone: "Europe/Istanbul" });

/**
 * @param {import("@modelcontextprotocol/server").McpServer} server
 * @param {{ DB: D1Database }} env
 * @param {string} origin duyuru bağlantıları için sitenin adresi
 */
export function registerAnnouncementTools(server, env, origin) {
	const db = env.DB;
	server.registerTool(
		"get_announcements",
		{
			title: "Duyurular",
			description:
				"Hat, güzergâh ve sefer değişikliği duyurularını yeniden eskiye döner. " +
				"Kullanıcı bir hattın değişip değişmediğini, güncel duyuruları ya da bir hatla ilgili haber olup olmadığını sorduğunda kullan. " +
				"'line' (hat ID'si ya da kodu, ör. R4) verilirse yalnızca o hatla ilgili duyurular gelir. Her duyurunun tam metni 'url' adresindedir.",
			inputSchema: z.object({
				line: z.string().optional().describe("Hat ID'si ya da kodu (R4, 12); boşsa tüm duyurular"),
				limit: z.number().int().min(1).max(10).optional().describe("En fazla duyuru (varsayılan 5)"),
			}),
			annotations: READ_ONLY,
		},
		tool(env, "get_announcements", async ({ line, limit = 5 }) => {
			const list = await listAnnouncements(db, { line, limit });
			const results = list.map((a) => ({ ...a, url: `${origin}/duyurular/${a.id}` }));
			if (!results.length) return reply(line ? `${line} hattıyla ilgili yayında duyuru yok.` : "Yayında duyuru yok.", { results });
			const text = results
				.map((a) => `- ${date.format(new Date(a.publishedAt))}${a.line ? ` [${a.line.code}]` : ""}: ${a.title}. ${a.summary} (${a.url})`)
				.join("\n");
			return reply(text, { results });
		}),
	);

}
