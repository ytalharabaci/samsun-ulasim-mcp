// Arama motorları için robots.txt ve sitemap.xml. Build sırasında moda göre üretilir (vite.config.js):
// production alan adını tanıtır, staging hiç taranmaz. Saf fonksiyonlar, testli.

/** Halka açık sayfalar (hat sayfaları bundle'dan eklenir). */
export const PUBLIC_PATHS = ["/", "/hatlar", "/tramvay", "/teleferik", "/havalimani", "/deniz", "/ucret", "/duyurular", "/sefer-bilgilendirme", "/sss", "/hakkinda"];

/**
 * @param {{ indexable: boolean, site: string }} opts
 */
export function robotsTxt({ indexable, site }) {
	if (!indexable) return "User-agent: *\nDisallow: /\n";
	return ["User-agent: *", "Disallow: /admin", "Disallow: /api/", "Disallow: /mcp", "", `Sitemap: ${site}/sitemap.xml`, ""].join("\n");
}

/**
 * @param {string} site "https://example.com" (sonda / yok)
 * @param {string[]} paths
 */
export function sitemapXml(site, paths) {
	const urls = paths.map((p) => `  <url><loc>${site}${p}</loc></url>`).join("\n");
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
