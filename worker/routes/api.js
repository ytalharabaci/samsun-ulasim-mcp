import { Hono } from "hono";
import { routePath } from "hono/route";
import { track } from "../analytics.js";
import { fareForPlan, findLines, findStops, InputError, lineDetail, NotFoundError, tariff } from "../services.js";
import { getAnnouncement, listAnnouncements, listFaq } from "../content-services.js";
import { airportLines, airportNext, airportTrips, SAMAIR_URL } from "../airport-services.js";
import { getVersion } from "../db.js";
import { etagMatches, versionEtag } from "../etag.js";
import { cableCarInfo, departures, ferryInfo, nextForAllLines, timetableAll, tramInfo } from "../timetable.js";

const api = new Hono();

/** Analitikte hangi hat soruldu: /lines/:id… → id, /tram/… → "tramvay", /cable-car → "teleferik". Middleware'de rota parametresi yok, yoldan okunur. */
function lineRef(path) {
	if (path.includes("/tram/")) return "tramvay";
	if (path.endsWith("/cable-car")) return "teleferik";
	if (path.endsWith("/ferry")) return "feribot";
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

/**
 * Veri sürümüne bağlı yanıtlar: ETag = data_version. Tarayıcı elindeki sürümü sorar; değişmediyse 304 döner,
 * gövde hazırlanmaz ve D1'e gidilmez (sürüm isolate belleğinde). Panel yazınca sürüm artar, yeni veri hemen gelir.
 */
async function versioned(c, next) {
	const etag = versionEtag(await getVersion(c.env.DB));
	if (etagMatches(c.req.header("if-none-match"), etag)) {
		return new Response(null, { status: 304, headers: { etag, "cache-control": c.req.path.endsWith("/timetable") ? "no-cache" : "public, max-age=60" } });
	}
	await next();
	if (c.res.ok) c.header("etag", etag);
}

api.get("/lines", versioned, async (c) => {
	const q = c.req.query("q") ?? "";
	return c.json({ query: q, results: await findLines(c.env.DB, q) });
});

api.get("/lines/:id", versioned, async (c) => {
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

// Tüm hatların sefer tablosu: arayüz "sıradaki sefer"i bundan kendisi hesaplar (her dakika istek atmaz).
// no-cache + ETag: her açılışta doğrulanır, panel değişikliği hemen görünür; değişmediyse 304.
api.get("/timetable", versioned, async (c) => {
	c.header("cache-control", "no-cache");
	return c.json(await timetableAll(c.env.DB));
});

// Tüm hatların bugünkü sıradaki seferi (API kullanıcıları için; bellekteki sefer tablosundan)
api.get("/next", async (c) => {
	c.header("cache-control", "no-store");
	return c.json(await nextForAllLines(c.env.DB));
});

// Deniz ulaşımı: feribot saatleri ve ücretleri, gezi gemileri. Sıradaki kalkışı arayüz hesaplar.
api.get("/ferry", versioned, async (c) => c.json(await ferryInfo(c.env.DB)));

api.get("/tram", versioned, async (c) => c.json(await tramInfo(c.env.DB)));

// Havalimanı servisi: hatlar/duraklar seyrek değişir; seferler tarih bazlı ve panelden eklenir.
api.get("/airport", versioned, async (c) => c.json({ lines: await airportLines(c.env.DB), source: SAMAIR_URL }));

api.get("/airport/next", async (c) => {
	const { line, from, limit } = c.req.query();
	c.header("cache-control", "no-store");
	return c.json(await airportNext(c.env.DB, { line, from, limit: limit ? Math.min(Number(limit) || 5, 20) : 8 }));
});

api.get("/airport/trips", async (c) => {
	c.header("cache-control", "no-cache");
	const { date, days } = c.req.query();
	return c.json(await airportTrips(c.env.DB, { date, days: days ? Number(days) : 1 }));
});

api.get("/cable-car", async (c) => {
	c.header("cache-control", "no-store"); // açık/kapalı "şu an"a bağlı
	return c.json(await cableCarInfo(c.env.DB));
});

api.get("/stops", versioned, async (c) => c.json({ results: await findStops(c.env.DB, c.req.query("q") ?? "") }));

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

api.get("/fares", versioned, async (c) => c.json(await tariff(c.env.DB)));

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
