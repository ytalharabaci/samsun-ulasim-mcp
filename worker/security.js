// Güvenlik başlıkları. İki yerden uygulanır:
// - statik dosyalar (sayfa, JS, CSS): public/_headers; Workers Static Assets onu okur
// - Worker yanıtları (API, MCP, PDF, görsel): aşağıdaki middleware
// _headers Worker yanıtlarına uygulanmadığı için ikisi de gerekir; test/security.test.js ikisinin aynı kaldığını denetler.

const CSP = [
	"default-src 'self'",
	"script-src 'self' https://static.cloudflareinsights.com", // Web Analytics beacon'ı (varsa)
	// Satır içi stil yok: Leaflet ve React stili JS ile (el.style) verir, CSP bunu engellemez.
	"style-src 'self'",
	"img-src 'self' data: blob: https://tile.openstreetmap.org", // blob: panelde seçilen kapak görselinin önizlemesi
	"connect-src 'self' https://cloudflareinsights.com",
	"object-src 'none'",
	"base-uri 'self'",
	"form-action 'self'",
	"frame-ancestors 'none'",
].join("; ");

/** @type {Record<string, string>} */
export const SECURITY_HEADERS = {
	"Content-Security-Policy": CSP,
	"Strict-Transport-Security": "max-age=31536000; includeSubDomains",
	"X-Content-Type-Options": "nosniff",
	"Referrer-Policy": "strict-origin-when-cross-origin",
	"Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
	"Cross-Origin-Opener-Policy": "same-origin",
	"Cross-Origin-Resource-Policy": "same-origin",
};

/** Hono middleware: Worker'ın ürettiği her yanıta başlıkları ekler (zaten varsa dokunmaz). */
export async function securityHeaders(c, next) {
	await next();
	for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
		if (!c.res.headers.has(name)) c.res.headers.set(name, value);
	}
}
