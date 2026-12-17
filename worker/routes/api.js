import { Hono } from "hono";
import { routePath } from "hono/route";
import { track } from "../analytics.js";
import { fareForPlan, findLines, findStops, InputError, lineDetail, NotFoundError, tariff } from "../services.js";
import { getAnnouncement, listAnnouncements, listFaq } from "../content-services.js";
import { airportLines, airportNext, airportTrips, SAMAIR_URL } from "../airport-services.js";
import { cableCarInfo, departures, nextForAllLines, tramInfo } from "../timetable.js";

const api = new Hono();

/** Analitikte hangi hat soruldu: /lines/:id… → id, /tram/… → "tramvay", /cable-car → "teleferik". Middleware'de rota parametresi yok, yoldan okunur. */
function lineRef(path) {
	if (path.includes("/tram/")) return "tramvay";
	if (path.endsWith("/cable-car")) return "teleferik";
	if (path.includes("/airport")) return "havalimani";
	return path.match(/\/lines\/(\d+)/)?.[1] ?? null;
}

// Analitik + önbellek başlığı (tarayıcı ve service worker için kısa süreli)
api.use("*", async (c, next) => {
	const started = Date.now();
	await next();
	track(c.env, {
		channel: "api",
		// Son eşleşen rota kalıbı ("/lines/:id"); kalıp, ID'lerin sayısını patlatmaz.
		name: `${c.req.method} ${routePath(c, -1)}`,
		line: lineRef(c.req.path),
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

// Liste ekranı: tüm hatların bugünkü sıradaki seferi, tek sorgu
api.get("/next", async (c) => {
	c.header("cache-control", "no-store");
	return c.json(await nextForAllLines(c.env.DB));
});

api.get("/tram", async (c) => c.json(await tramInfo(c.env.DB)));

// Havalimanı servisi: hatlar/duraklar seyrek değişir; seferler tarih bazlı ve panelden eklenir.
api.get("/airport", async (c) => c.json({ lines: await airportLines(c.env.DB), source: SAMAIR_URL }));

api.get("/airport/next", async (c) => {
	const { line, from, limit } = c.req.query();
	c.header("cache-control", "no-store");
	return c.json(await airportNext(c.env.DB, { line, from, limit: limit ? Math.min(Number(limit) || 5, 20) : 8 }));
});

api.get("/airport/trips", async (c) => {
	c.header("cache-control", "no-cache");
	return c.json(await airportTrips(c.env.DB, { date: c.req.query("date") }));
});

api.get("/cable-car", async (c) => {
	c.header("cache-control", "no-store"); // açık/kapalı "şu an"a bağlı
	return c.json(await cableCarInfo(c.env.DB));
});

api.get("/stops", async (c) => c.json({ results: await findStops(c.env.DB, c.req.query("q") ?? "") }));

api.get("/announcements", async (c) => {
	const { line, limit } = c.req.query();
	// Panelde yapılan değişiklik hemen görünsün: tarayıcı her seferinde doğrular (çevrimdışı kopyayı SW tutar)
	c.header("cache-control", "no-cache");
	return c.json({ results: await listAnnouncements(c.env.DB, { line, limit }) });
});

api.get("/announcements/:id{\\d+}", async (c) => {
	c.header("cache-control", "no-cache");
	return c.json(await getAnnouncement(c.env.DB, Number(c.req.param("id"))));
});

api.get("/faq", async (c) => {
	c.header("cache-control", "no-cache");
	return c.json({ results: await listFaq(c.env.DB) });
});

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
