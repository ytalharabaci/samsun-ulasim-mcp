// Cloudflare kaynakları, ortam (mod) başına. cloudflare.config.ts ve scripts/*.js buradan okur;
// kimlikler tek yerde durur. Bunlar gizli değildir (hesap dışında işe yaramaz), secret'lar burada yok.

/** @typedef {{ worker: string, d1Id: string, d1Name: string, dataset: string, filesPrefix: string, url: string, adminUrl: string, domains: string[], limitNamespaces: { api: string, mcp: string } }} Target */

export const BUCKET = "samsun-ulasim-files"; // iki ortamda ortak; staging kendi önekiyle yazar

/** @type {Record<"production" | "staging", Target>} */
export const TARGETS = {
	production: {
		worker: "samsun-ulasim",
		d1Id: "6d7567ee-ef78-4c64-9a74-3e6c542d1e42",
		d1Name: "samsun-ulasim",
		dataset: "samsun_ulasim_events",
		filesPrefix: "",
		// Asıl adres. workers.dev adresi de açık kalır (eski MCP bağlantıları bozulmasın); sayfalar canonical ile buraya işaret eder.
		url: "https://samsunulasim.com",
		// Yönetim paneli ayrı host'ta (aynı Worker). Sitedeki /admin buraya yönlenir (scripts/redirect-rules.js).
		adminUrl: "https://admin.samsunulasim.com",
		domains: ["samsunulasim.com", "admin.samsunulasim.com"],
		// İstek sınırı sayaçları; hesap içinde benzersiz tam sayı. Ortamlar sayaç paylaşmasın diye ayrı.
		limitNamespaces: { api: "1101", mcp: "1102" },
	},
	staging: {
		worker: "samsun-ulasim-staging",
		d1Id: "b0ae7252-0b08-42fb-bf80-161f6c1f4c38",
		d1Name: "samsun-ulasim-staging",
		dataset: "samsun_ulasim_events_staging",
		filesPrefix: "staging/",
		// workers.dev adresi de açık kalır. Staging indekslenmez (robots.txt: Disallow: /).
		url: "https://staging.samsunulasim.com",
		// admin.staging… değil: ücretsiz sertifika yalnızca tek seviye alt alan adını kapsar.
		adminUrl: "https://staging-admin.samsunulasim.com",
		domains: ["staging.samsunulasim.com", "staging-admin.samsunulasim.com"],
		limitNamespaces: { api: "2101", mcp: "2102" },
	},
};

/**
 * Moddan hedef: "staging" dışındaki her mod (production, development, tanımsız) production kaynaklarını kullanır.
 * Yerel geliştirme zaten yerel simülasyonda çalışır.
 * @param {string | undefined} mode
 */
export const targetFor = (mode) => (mode === "staging" ? TARGETS.staging : TARGETS.production);

/** Script argümanlarından mod: `--mode staging` ya da `--mode=staging`. */
export function modeFromArgs(argv = process.argv) {
	const i = argv.findIndex((a) => a === "--mode" || a.startsWith("--mode="));
	if (i < 0) return "production";
	return argv[i].includes("=") ? argv[i].split("=")[1] : argv[i + 1];
}
