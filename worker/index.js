import { Hono } from "hono";

const app = new Hono();

app.get("/api/health", async (c) => {
	const row = await c.env.DB.prepare("SELECT 1 AS ok").first();
	return c.json({ ok: row?.ok === 1 });
});

export default app;
