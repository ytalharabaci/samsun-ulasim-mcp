import { Hono } from "hono";
import admin from "./routes/admin.js";
import api from "./routes/api.js";
import { handleMcp } from "./routes/mcp.js";

const app = new Hono();

app.get("/api/health", async (c) => {
	const row = await c.env.DB.prepare("SELECT value FROM settings WHERE key = 'data_version'").first();
	return c.json({ ok: true, dataVersion: Number(row?.value ?? 0) });
});

app.route("/api/admin", admin);
app.route("/api", api);
app.all("/mcp", (c) => handleMcp(c.req.raw, c.env, c.executionCtx));

// Hat PDF'leri R2'den (pdfs/…); dosya adları değişmez, uzun süre önbelleğe alınabilir.
app.get("/pdf/:file{[A-Za-z0-9_.-]+\\.pdf}", async (c) => {
	const obj = await c.env.FILES.get(`pdfs/${c.req.param("file")}`);
	if (!obj) return c.json({ error: "Belge bulunamadı" }, 404);
	return new Response(obj.body, {
		headers: {
			"content-type": "application/pdf",
			"cache-control": "public, max-age=604800, immutable",
			etag: obj.httpEtag,
		},
	});
});

app.onError((err, c) => {
	console.error(err);
	return c.json({ error: "Sunucu hatası" }, 500);
});

export default app;
