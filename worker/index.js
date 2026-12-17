import { Hono } from "hono";
import { fileKey } from "./files.js";
import admin from "./routes/admin.js";
import api from "./routes/api.js";
import { handleMcp } from "./routes/mcp.js";
import { securityHeaders } from "./security.js";

const app = new Hono();

app.use(securityHeaders);

app.get("/api/health", async (c) => {
	const { results } = await c.env.DB.prepare("SELECT key, value FROM settings WHERE key IN ('data_version', 'data_date')").all();
	const s = Object.fromEntries(results.map((r) => [r.key, r.value]));
	return c.json({ ok: true, dataVersion: Number(s.data_version ?? 0), dataDate: s.data_date ?? null });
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

// Duyuru kapak görselleri R2'den. Anahtar her yüklemede yenilendiği için içerik değişmez.
app.get("/img/images/announcements/:file{[A-Za-z0-9-]+\\.(?:jpg|png|webp)}", async (c) => {
	const obj = await c.env.FILES.get(fileKey(c.env, `images/announcements/${c.req.param("file")}`));
	if (!obj) return c.json({ error: "Görsel bulunamadı" }, 404);
	return new Response(obj.body, {
		headers: {
			"content-type": obj.httpMetadata?.contentType ?? "application/octet-stream",
			"cache-control": "public, max-age=31536000, immutable",
			"x-content-type-options": "nosniff",
			etag: obj.httpEtag,
		},
	});
});

app.onError((err, c) => {
	console.error(err);
	return c.json({ error: "Sunucu hatası" }, 500);
});

export default app;
