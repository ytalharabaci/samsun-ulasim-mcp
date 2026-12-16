import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// Workbox eşleştirici fonksiyonları toString ile sw.js'e kopyalanır:
// dışarıdaki bir yardımcıya başvuramazlar, her biri kendi içinde tam olmalı.
// Halka açık API (/api/admin hariç). Sefer yanıtları (/…/departures, /api/next) "şu an"a bağlı: önce ağ, yoksa son hâl.
const publicTimeDependent = ({ url, sameOrigin, request }) =>
	sameOrigin &&
	request.method === "GET" &&
	url.pathname.startsWith("/api/") &&
	!url.pathname.startsWith("/api/admin") &&
	(url.pathname.endsWith("/departures") || url.pathname === "/api/next");
const publicStatic = ({ url, sameOrigin, request }) =>
	sameOrigin &&
	request.method === "GET" &&
	url.pathname.startsWith("/api/") &&
	!url.pathname.startsWith("/api/admin") &&
	!url.pathname.endsWith("/departures") &&
	url.pathname !== "/api/next";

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

export default defineConfig(({ mode }) => ({
	plugins: [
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
				description: "Samsun otobüs ve tramvay sefer saatleri, güzergâhlar ve aktarmalı ücret hesaplama.",
				lang: "tr",
				start_url: "/",
				display: "standalone",
				background_color: "#f3f5f7",
				theme_color: "#ffffff",
				icons: [
					{ src: "pwa-64x64.png", sizes: "64x64", type: "image/png" },
					{ src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
					{ src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
					{ src: "maskable-icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
				],
			},
			workbox: {
				globPatterns: ["**/*.{js,css,html,woff2,png,svg,ico}"],
				// Yönetim paneli çevrimdışı çalışmaz ve vatandaşın cihazına inmez.
				globIgnores: ["**/AdminApp-*", "**/StopMap-*"],
				navigateFallback: "/index.html",
				navigateFallbackDenylist: [/^\/admin/, /^\/api\//, /^\/mcp/, /^\/pdf\//, /^\/cdn-cgi\//],
				runtimeCaching: [
					{
						urlPattern: publicTimeDependent,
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
				],
			},
		}),
	],
}));
