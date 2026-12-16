import { Hono } from "hono";
import { requireAccess } from "../access.js";
import { importBundle } from "../importer.js";

const BUNDLE_KEY = "data/bundle.json";

const admin = new Hono();
admin.use("*", requireAccess);

admin.get("/me", (c) => c.json({ email: c.get("adminEmail") }));

/**
 * Veriyi D1'e (yeniden) yükler.
 * - Gövde bir bundle ise onu kullanır (yerel seed: scripts/seed.js)
 * - Gövde boşsa R2'deki data/bundle.json'u kullanır (panel: "yeniden içe aktar")
 */
admin.post("/import", async (c) => {
	let bundle;
	const text = await c.req.text();
	if (text) {
		bundle = JSON.parse(text);
	} else {
		const obj = await c.env.FILES.get(BUNDLE_KEY);
		if (!obj) return c.json({ error: `R2'de ${BUNDLE_KEY} bulunamadı` }, 404);
		bundle = await obj.json();
	}
	const result = await importBundle(c.env.DB, bundle);
	return c.json({ ok: true, ...result, generatedAt: bundle.generatedAt });
});

export default admin;
