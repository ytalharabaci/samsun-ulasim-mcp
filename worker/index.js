import { Hono } from "hono";
import admin from "./routes/admin.js";

const app = new Hono();

app.get("/api/health", async (c) => {
	const row = await c.env.DB.prepare("SELECT value FROM settings WHERE key = 'data_version'").first();
	return c.json({ ok: true, dataVersion: Number(row?.value ?? 0) });
});

app.route("/api/admin", admin);

app.onError((err, c) => {
	console.error(err);
	return c.json({ error: "Sunucu hatası" }, 500);
});

export default app;
