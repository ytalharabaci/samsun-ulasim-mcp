import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { readFileSync } from "node:fs";
import { VitePWA } from "vite-plugin-pwa";
import { TARGETS } from "./resources.js";
import { PUBLIC_PATHS, robotsTxt, sitemapXml } from "./scripts/seo.js";

// Arama motorlarına tanıtılan tek adres: production alan adı (canonical, sitemap).
const SITE_URL = TARGETS.production.url;

// Workbox eşleştirici fonksiyonları toString ile sw.js'e kopyalanır:
// dışarıdaki bir yardımcıya başvuramazlar, her biri kendi içinde tam olmalı.
// Halka açık API (/api/admin hariç). Önce ağ, yoksa son hâl: sefer tablosu (/api/timetable; ETag ile doğrulanır, çoğu zaman 304),
// "şu an"a bağlı yanıtlar ve panelden değişince hemen görünmesi gereken duyurular ile SSS. Arayüz bunları sayfa açılışında
// bir kez ister; "sıradaki sefer"i dakikada bir tarayıcıda hesaplar. Geri kalanı (hatlar, tarife) önce önbellek.
const publicFresh = ({ url, sameOrigin, request }) =>
	sameOrigin &&
	request.method === "GET" &&
	url.pathname.startsWith("/api/") &&
	!url.pathname.startsWith("/api/admin") &&
	(url.pathname.endsWith("/departures") ||
		url.pathname === "/api/timetable" ||
		url.pathname === "/api/next" ||
		url.pathname === "/api/cable-car" ||
		url.pathname.startsWith("/api/airport/") ||
		url.pathname.startsWith("/api/announcements") ||
		url.pathname === "/api/faq");
const publicStatic = ({ url, sameOrigin, request }) =>
	sameOrigin &&
	request.method === "GET" &&
	url.pathname.startsWith("/api/") &&
	!url.pathname.startsWith("/api/admin") &&
	!url.pathname.endsWith("/departures") &&
	url.pathname !== "/api/timetable" &&
	url.pathname !== "/api/next" &&
	url.pathname !== "/api/cable-car" &&
	!url.pathname.startsWith("/api/airport/") &&
	!url.pathname.startsWith("/api/announcements") &&
	url.pathname !== "/api/faq";
// Duyuru kapak görselleri: anahtar her yüklemede değişir, içerik değişmez.
const announcementImage = ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/img/");

/**
 * Cloudflare Web Analytics beacon'ı: yalnızca token verilmişse eklenir (çerezsiz, kişisel veri yok).
 * Token, Web Analytics'te site eklenince verilir: VITE_CF_BEACON_TOKEN.
 */
function webAnalytics(token) {
	return {
		name: "cf-web-analytics",
		transformIndexHtml: () =>
			token
				? [
						{
							tag: "script",
							attrs: { defer: true, src: "https://static.cloudflareinsights.com/beacon.min.js", "data-cf-beacon": JSON.stringify({ token }) },
							injectTo: "body",
						},
					]
				: [],
	};
}

/**
 * robots.txt + sitemap.xml, build moduna göre: production alan adını ve tüm hat sayfalarını tanıtır,
 * staging hiç taranmaz. Hat listesi bundle'dan (ID'ler import'ta korunur).
 */
function seoFiles(mode) {
	return {
		name: "seo-files",
		applyToEnvironment: (env) => env.name === "client",
		generateBundle() {
			const indexable = mode === "production";
			this.emitFile({ type: "asset", fileName: "robots.txt", source: robotsTxt({ indexable, site: SITE_URL }) });
			if (!indexable) return;
			const { lines } = JSON.parse(readFileSync(new URL("./data/parsed/bundle.json", import.meta.url), "utf8"));
			this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemapXml(SITE_URL, [...PUBLIC_PATHS, ...lines.map((l) => `/hat/${l.id}`)]) });
		},
	};
}

export default defineConfig(({ mode }) => ({
	define: { "import.meta.env.VITE_SITE_URL": JSON.stringify(SITE_URL) },
	plugins: [
		seoFiles(mode),
		webAnalytics(loadEnv(mode, process.cwd(), "VITE_").VITE_CF_BEACON_TOKEN),
		react(),
		tailwindcss(),
		cloudflare(),
		VitePWA({
			registerType: "autoUpdate",
			includeAssets: ["favicon.ico", "apple-touch-icon-180x180.png", "icon.svg"],
			manifest: {
				name: "Samsun Ulaşım",
				short_name: "Samsun Ulaşım",
				description: "Samsun otobüs, tramvay ve teleferik sefer saatleri, güzergâhlar ve aktarmalı ücret hesaplama.",
				lang: "tr",
				start_url: "/",
				display: "standalone",
				background_color: "#f5f8f6",
				theme_color: "#11845b",
				icons: [
					{ src: "pwa-64x64.png", sizes: "64x64", type: "image/png" },
					{ src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
					{ src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
					{ src: "maskable-icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
				],
			},
			workbox: {
				globPatterns: ["**/*.{js,css,html,woff2,png,svg,ico,webp}"],
				// Yönetim paneli çevrimdışı çalışmaz ve vatandaşın cihazına inmez.
				globIgnores: ["**/AdminApp-*", "**/StopMap-*"],
				navigateFallback: "/index.html",
				navigateFallbackDenylist: [/^\/admin/, /^\/api\//, /^\/mcp/, /^\/pdf\//, /^\/img\//, /^\/cdn-cgi\//, /^\/\.well-known\//, /^\/(robots\.txt|sitemap\.xml)$/],
				runtimeCaching: [
					{
						urlPattern: publicFresh,
						handler: "NetworkFirst",
						options: {
							cacheName: "seferler",
							networkTimeoutSeconds: 3,
							expiration: { maxEntries: 60, maxAgeSeconds: 7 * 24 * 3600 },
						},
					},
					{
						urlPattern: publicStatic,
						handler: "StaleWhileRevalidate",
						options: {
							cacheName: "veri",
							expiration: { maxEntries: 200, maxAgeSeconds: 30 * 24 * 3600 },
						},
					},
					{
						urlPattern: announcementImage,
						handler: "CacheFirst",
						options: {
							cacheName: "gorseller",
							expiration: { maxEntries: 30, maxAgeSeconds: 90 * 24 * 3600 },
						},
					},
				],
			},
		}),
	],
}));
