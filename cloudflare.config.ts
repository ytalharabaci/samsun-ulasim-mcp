import { bindings, defineConfig } from "cf/config";

import * as entrypoint from "./worker/index.js" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "samsun-ulasim",
		entrypoint,
		compatibilityDate: "2026-12-08",
		observability: { enabled: true },
		assets: {
			notFoundHandling: "single-page-application",
			// API, MCP, PDF ve görsel istekleri statik dosyalara düşmeden Worker'a gider.
			runWorkerFirst: ["/api/*", "/mcp", "/mcp/*", "/pdf/*", "/img/*"],
		},
		env: {
			DB: bindings.d1({ id: "6d7567ee-ef78-4c64-9a74-3e6c542d1e42", name: "samsun-ulasim" }),
			FILES: bindings.r2({ name: "samsun-ulasim-files" }),
			EVENTS: bindings.analyticsEngineDataset({ name: "samsun_ulasim_events" }),
			// Panelin analitik sorguları: Worker'ın kendi hesabına bağlı, API token gerektirmez.
			ANALYTICS_SQL: bindings.analyticsSql({ dev: { remote: true } }), // yerelde de gerçek veriyi okur (salt okuma)
		},
	},
});
