import { bindings, defineConfig } from "cf/config";

import { BUCKET, targetFor } from "./resources.js";
import * as entrypoint from "./worker/index.js" with { type: "cf-worker" };

// Mod başına ortam: `cf deploy` = production, `cf deploy --mode staging` = staging.
// Kaynak kimlikleri resources.js'te; burada yalnızca bağlanır.
export default defineConfig(({ mode }) => {
	const target = targetFor(mode);
	return {
		worker: {
			name: target.worker,
			entrypoint,
			compatibilityDate: "2026-12-08",
			observability: { enabled: true },
			assets: {
				notFoundHandling: "single-page-application",
				// API, MCP, PDF ve görsel istekleri statik dosyalara düşmeden Worker'a gider.
				runWorkerFirst: ["/api/*", "/mcp", "/mcp/*", "/pdf/*", "/img/*"],
			},
			env: {
				DB: bindings.d1({ id: target.d1Id, name: target.d1Name }),
				// R2 ortak: staging yazdığı anahtarlara FILES_PREFIX ekler (worker/files.js)
				FILES: bindings.r2({ name: BUCKET }),
				FILES_PREFIX: bindings.text(target.filesPrefix),
				EVENTS: bindings.analyticsEngineDataset({ name: target.dataset }),
				EVENTS_DATASET: bindings.text(target.dataset),
				// Panelin analitik sorguları: Worker'ın kendi hesabına bağlı, API token gerektirmez.
				ANALYTICS_SQL: bindings.analyticsSql({ dev: { remote: true } }), // yerelde de gerçek veriyi okur (salt okuma)
			},
		},
	};
});
