import { Hono } from "hono";
import { track } from "../analytics.js";
import { departures, fareForPlan, findLines, findStops, InputError, lineDetail, NotFoundError, tariff } from "../services.js";

const api = new Hono();

// Analitik + önbellek başlığı (tarayıcı ve service worker için kısa süreli)
api.use("*", async (c, next) => {
	const started = Date.now();
	await next();
	track(c.env, {
		channel: "api",
		name: c.req.routePath,
		line: c.req.param("id") ?? null,
		ms: Date.now() - started,
		status: c.res.status,
	});
	if (c.req.method === "GET" && c.res.ok && !c.res.headers.has("cache-control")) {
		c.header("cache-control", "public, max-age=60");
	}
});

api.get("/lines", async (c) => {
	const q = c.req.query("q") ?? "";
	return c.json({ query: q, results: await findLines(c.env.DB, q) });
});

api.get("/lines/:id", async (c) => {
	const shape = c.req.query("shape") !== "0";
	return c.json(await lineDetail(c.env.DB, Number(c.req.param("id")), { shape }));
});

api.get("/lines/:id/departures", async (c) => {
	const { at, day, limit } = c.req.query();
	const data = await departures(c.env.DB, c.req.param("id"), { at, day, limit: limit ? Number(limit) : 5 });
	c.header("cache-control", "no-store"); // "şu an"a bağlı
	return c.json(data);
});

api.get("/tram/departures", async (c) => {
	const { at, day } = c.req.query();
	c.header("cache-control", "no-store");
	return c.json(await departures(c.env.DB, "tramvay", { at, day }));
});

api.get("/stops", async (c) => c.json({ results: await findStops(c.env.DB, c.req.query("q") ?? "") }));

api.get("/fares", async (c) => c.json(await tariff(c.env.DB)));

api.post("/fare/calculate", async (c) => {
	let body;
	try {
		body = await c.req.json();
	} catch {
		throw new InputError("Geçersiz JSON");
	}
	return c.json(await fareForPlan(c.env.DB, body));
});

api.onError((err, c) => {
	if (err instanceof NotFoundError) return c.json({ error: err.message }, 404);
	if (err instanceof InputError) return c.json({ error: err.message }, 400);
	console.error(err);
	return c.json({ error: "Sunucu hatası" }, 500);
});

export default api;
