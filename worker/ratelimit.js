// İstek sınırı: halka açık API ve MCP kimlik doğrulamasız; kötüye kullanım ücretsiz kotayı tüketmesin.
// Sınırlar cloudflare.config.ts'te (Workers Rate Limiting binding'i), lokasyon başına ve yaklaşıktır.
// Panel Access arkasında olduğu için, PDF ve görseller de tarayıcıda uzun süre önbellekte durduğu için sınırlanmaz.

/** Yola göre binding adı; sınırlanmayan yollar için null. @param {string} path */
export function limiterFor(path) {
	if (path === "/mcp" || path.startsWith("/mcp/")) return "MCP_LIMIT";
	if (path.startsWith("/api/admin")) return null;
	if (path.startsWith("/api/")) return "API_LIMIT";
	return null;
}

/** Hono middleware'i. Binding yoksa (ör. birim testi) istek olduğu gibi geçer. */
export async function rateLimit(c, next) {
	const binding = c.env[limiterFor(c.req.path)];
	if (!binding) return next();
	// Hesap yok; ziyaretçiyi ayırt etmenin tek yolu bağlantı adresi. Adres saklanmaz, yalnızca sayaç anahtarıdır.
	const key = c.req.header("cf-connecting-ip") ?? "yerel";
	const { success } = await binding.limit({ key });
	if (success) return next();
	return c.json({ error: "Çok fazla istek gönderildi. Bir dakika sonra yeniden deneyin." }, 429, { "retry-after": "60", "cache-control": "no-store" });
}
