import { Hono } from "hono";
import { z } from "zod";
import { requireAccess } from "../access.js";
import { analyticsSummary } from "../analytics.js";
import { BACKUP_PREFIX, createBackup, exportBundle, listBackups } from "../backup.js";
import { invalidate } from "../db.js";
import { bumpVersion, importBundle } from "../importer.js";
import { trNormalize } from "../search.js";

const BUNDLE_KEY = "data/bundle.json";

const admin = new Hono();
admin.use("*", requireAccess);

/** Gövdeyi şemaya göre doğrular; hatada 400. */
async function body(c, schema) {
	let raw;
	try {
		raw = await c.req.json();
	} catch {
		throw new HttpError(400, "Geçersiz JSON");
	}
	const r = schema.safeParse(raw);
	if (!r.success) throw new HttpError(400, r.error.issues.map((i) => `${i.path.join(".") || "gövde"}: ${i.message}`).join("; "));
	return r.data;
}

class HttpError extends Error {
	constructor(status, message) {
		super(message);
		this.status = status;
	}
}

/** Yazma batch'i: sonuna data_version artışı eklenir, isolate önbelleği düşer. */
async function write(db, stmts) {
	const results = await db.batch([...stmts, bumpVersion(db)]);
	invalidate();
	return results;
}

async function assertLine(db, id) {
	if (!(await db.prepare("SELECT 1 FROM lines WHERE id = ?").bind(id).first())) throw new HttpError(404, "Hat bulunamadı");
}

const HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "HH:MM olmalı");
const money = z.number().min(0).max(10_000).nullable();
const DAY = z.enum(["hafta_ici", "cumartesi", "pazar"]);

admin.get("/me", (c) => c.json({ email: c.get("adminEmail") }));

admin.get("/status", async (c) => {
	const db = c.env.DB;
	const [counts, settings] = await db.batch([
		db.prepare(
			"SELECT (SELECT count(*) FROM lines) lines, (SELECT count(*) FROM stops) stops, (SELECT count(*) FROM departures) departures, (SELECT count(*) FROM tram_stations) tram_stations",
		),
		db.prepare("SELECT key, value FROM settings"),
	]);
	return c.json({ ...counts.results[0], settings: Object.fromEntries(settings.results.map((s) => [s.key, s.value])) });
});

// ---- Hatlar ---------------------------------------------------------------

admin.get("/lines", async (c) => {
	const { results } = await c.env.DB.prepare(
		`SELECT l.id, l.code, l.name, l.category, l.is_night, l.fare_full, l.fare_reduced,
		        (SELECT count(*) FROM line_stops s WHERE s.line_id = l.id) AS stop_count,
		        (SELECT count(*) FROM departures d WHERE d.line_id = l.id) AS departure_count
		 FROM lines l ORDER BY l.code, l.id`,
	).all();
	return c.json({ results });
});

admin.get("/lines/:id", async (c) => {
	const db = c.env.DB;
	const id = Number(c.req.param("id"));
	const [line, stops, deps] = await db.batch([
		db.prepare("SELECT * FROM lines WHERE id = ?").bind(id),
		db.prepare("SELECT ls.seq, s.code, s.name, s.lat, s.lng FROM line_stops ls JOIN stops s ON s.code = ls.stop_code WHERE ls.line_id = ? ORDER BY ls.seq").bind(id),
		db.prepare("SELECT day_type, time, has_footnote FROM departures WHERE line_id = ? ORDER BY time").bind(id),
	]);
	if (!line.results.length) throw new HttpError(404, "Hat bulunamadı");
	const l = line.results[0];
	const schedule = { hafta_ici: [], cumartesi: [], pazar: [] };
	for (const d of deps.results) schedule[d.day_type].push({ time: d.time, hasFootnote: Boolean(d.has_footnote) });
	return c.json({ ...l, landmarks: JSON.parse(l.landmarks), stops: stops.results, schedule });
});

const LinePatch = z.object({
	code: z.string().max(12),
	name: z.string().min(1).max(200),
	category: z.enum(["normal", "ekspres", "ring", "gece", "ozel"]),
	is_night: z.boolean(),
	fare_full: money,
	fare_reduced: money,
	start_stop_code: z.string().nullable(),
	end_stop_code: z.string().nullable(),
	landmarks: z.array(z.string().min(1).max(100)).max(50),
});

admin.put("/lines/:id", async (c) => {
	const id = Number(c.req.param("id"));
	const p = await body(c, LinePatch);
	const db = c.env.DB;
	const [res] = await write(db, [
		db
			.prepare(
				`UPDATE lines SET code = ?, name = ?, name_norm = ?, category = ?, is_night = ?, fare_full = ?, fare_reduced = ?,
				 start_stop_code = ?, end_stop_code = ?, landmarks = ?, landmarks_norm = ?, updated_at = datetime('now') WHERE id = ?`,
			)
			.bind(
				p.code,
				p.name,
				trNormalize(`${p.code} ${p.name}`),
				p.category,
				p.is_night ? 1 : 0,
				p.fare_full,
				p.fare_reduced,
				p.start_stop_code,
				p.end_stop_code,
				JSON.stringify(p.landmarks),
				trNormalize(p.landmarks.join(" ")),
				id,
			),
	]);
	if (!res.meta.changes) throw new HttpError(404, "Hat bulunamadı");
	return c.json({ ok: true });
});

admin.put("/lines/:id/stops", async (c) => {
	const id = Number(c.req.param("id"));
	const { stopCodes } = await body(c, z.object({ stopCodes: z.array(z.string().min(1)).max(300) }));
	const db = c.env.DB;
	await assertLine(db, id);
	// Bilinmeyen durak kodlarını önceden yakala (100 parametre limitine takılmamak için json_each)
	const { results: unknown } = await db
		.prepare("SELECT j.value AS code FROM json_each(?) j LEFT JOIN stops s ON s.code = j.value WHERE s.code IS NULL")
		.bind(JSON.stringify(stopCodes))
		.all();
	if (unknown.length) throw new HttpError(400, `Bilinmeyen durak kodu: ${unknown.map((u) => u.code).join(", ")}`);
	await write(db, [
		db.prepare("DELETE FROM line_stops WHERE line_id = ?").bind(id),
		...stopCodes.map((code, seq) => db.prepare("INSERT INTO line_stops (line_id, seq, stop_code) VALUES (?, ?, ?)").bind(id, seq, code)),
	]);
	return c.json({ ok: true, count: stopCodes.length });
});

admin.put("/lines/:id/departures/:day", async (c) => {
	const id = Number(c.req.param("id"));
	const day = DAY.parse(c.req.param("day"));
	const { times } = await body(c, z.object({ times: z.array(z.object({ time: HHMM, hasFootnote: z.boolean().default(false) })).max(300) }));
	const unique = [...new Map(times.map((t) => [t.time, t])).values()];
	const db = c.env.DB;
	await assertLine(db, id);
	await write(db, [
		db.prepare("DELETE FROM departures WHERE line_id = ? AND day_type = ?").bind(id, day),
		...unique.map((t) =>
			db.prepare("INSERT INTO departures (line_id, day_type, time, has_footnote) VALUES (?, ?, ?, ?)").bind(id, day, t.time, t.hasFootnote ? 1 : 0),
		),
	]);
	return c.json({ ok: true, count: unique.length });
});

// ---- Duraklar ---------------------------------------------------------------

admin.put("/stops/:code", async (c) => {
	const code = c.req.param("code");
	const p = await body(c, z.object({ name: z.string().min(1).max(120), lat: z.number().min(40).max(43).nullable(), lng: z.number().min(34).max(38).nullable() }));
	const db = c.env.DB;
	await write(db, [db.prepare("UPDATE stops SET name = ?, name_norm = ?, lat = ?, lng = ? WHERE code = ?").bind(p.name, trNormalize(p.name), p.lat, p.lng, code)]);
	return c.json({ ok: true });
});

// ---- Tarife ve aktarma kuralı ---------------------------------------------

admin.get("/tariffs", async (c) => {
	const db = c.env.DB;
	const [tariffs, rules] = await db.batch([
		db.prepare("SELECT mode, tier, label, full, reduced FROM tariffs ORDER BY mode, tier"),
		db.prepare("SELECT key, value FROM transfer_rules"),
	]);
	return c.json({ tariffs: tariffs.results, rules: Object.fromEntries(rules.results.map((r) => [r.key, r.value])) });
});

admin.put("/tariffs", async (c) => {
	const { tariffs } = await body(
		c,
		z.object({
			tariffs: z
				.array(z.object({ mode: z.enum(["otobus", "tramvay"]), tier: z.string().min(1), label: z.string().min(1), full: z.number().min(0), reduced: z.number().min(0) }))
				.min(1),
		}),
	);
	const db = c.env.DB;
	await write(db, [
		db.prepare("DELETE FROM tariffs"),
		...tariffs.map((t) => db.prepare("INSERT INTO tariffs (mode, tier, label, full, reduced) VALUES (?, ?, ?, ?, ?)").bind(t.mode, t.tier, t.label, t.full, t.reduced)),
	]);
	return c.json({ ok: true });
});

admin.put("/transfer-rules", async (c) => {
	const rules = await body(
		c,
		z.object({
			free_window_min: z.number().int().min(0).max(600),
			free_transfer_count: z.number().int().min(0).max(10),
			paid_transfer_fee: z.number().min(0).max(1000),
			charge_difference: z.union([z.literal(0), z.literal(1)]),
		}),
	);
	const db = c.env.DB;
	await write(
		db,
		Object.entries(rules).map(([k, v]) =>
			db.prepare("INSERT INTO transfer_rules (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").bind(k, v),
		),
	);
	return c.json({ ok: true });
});

// ---- Tramvay istasyonları (kaynakta yok, buradan girilir) -----------------

admin.get("/tram-stations", async (c) => {
	const { results } = await c.env.DB.prepare("SELECT seq, name, lat, lng, zone FROM tram_stations ORDER BY seq").all();
	return c.json({ results });
});

admin.put("/tram-stations", async (c) => {
	const { stations } = await body(
		c,
		z.object({
			stations: z
				.array(z.object({ name: z.string().min(1).max(120), lat: z.number().nullable().default(null), lng: z.number().nullable().default(null), zone: z.string().nullable().default(null) }))
				.max(100),
		}),
	);
	const db = c.env.DB;
	await write(db, [
		db.prepare("DELETE FROM tram_stations"),
		...stations.map((s, i) => db.prepare("INSERT INTO tram_stations (seq, name, lat, lng, zone) VALUES (?, ?, ?, ?, ?)").bind(i + 1, s.name, s.lat, s.lng, s.zone)),
	]);
	return c.json({ ok: true, count: stations.length });
});

// ---- Import / bundle -------------------------------------------------------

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
		if (!obj) throw new HttpError(404, `R2'de ${BUNDLE_KEY} bulunamadı`);
		bundle = await obj.json();
	}
	const result = await importBundle(c.env.DB, bundle);
	invalidate();
	return c.json({ ok: true, ...result, generatedAt: bundle.generatedAt });
});

admin.get("/bundle", async (c) => {
	const obj = await c.env.FILES.head(BUNDLE_KEY);
	return c.json(obj ? { key: BUNDLE_KEY, size: obj.size, uploaded: obj.uploaded.toISOString() } : { key: BUNDLE_KEY, missing: true });
});

// ---- Yedekler ---------------------------------------------------------------

admin.get("/backups", async (c) => c.json({ results: await listBackups(c.env.FILES) }));

admin.post("/backups", async (c) => c.json({ ok: true, ...(await createBackup(c.env.DB, c.env.FILES, c.get("adminEmail"))) }));

admin.get("/export", async (c) => {
	c.header("content-disposition", `attachment; filename="samsun-ulasim-${new Date().toISOString().slice(0, 10)}.json"`);
	return c.json(await exportBundle(c.env.DB));
});

admin.post("/backups/restore", async (c) => {
	const { key } = await body(c, z.object({ key: z.string().startsWith(BACKUP_PREFIX) }));
	const obj = await c.env.FILES.get(key);
	if (!obj) throw new HttpError(404, "Yedek bulunamadı");
	// Geri yüklemeden önce mevcut hâlin yedeği alınır: geri dönüş her zaman mümkün olsun.
	const safety = await createBackup(c.env.DB, c.env.FILES, `${c.get("adminEmail")} (geri yükleme öncesi)`);
	const result = await importBundle(c.env.DB, await obj.json());
	invalidate();
	return c.json({ ok: true, restored: key, safetyBackup: safety.key, ...result });
});

// ---- Analitik ---------------------------------------------------------------

admin.get("/analytics", async (c) => c.json(await analyticsSummary(c.env, Number(c.req.query("days") ?? 7))));

admin.onError((err, c) => {
	if (err instanceof HttpError) return c.json({ error: err.message }, err.status);
	if (err instanceof z.ZodError) return c.json({ error: err.issues.map((i) => i.message).join("; ") }, 400);
	if (err instanceof SyntaxError) return c.json({ error: "Geçersiz JSON" }, 400);
	console.error(err);
	return c.json({ error: "Sunucu hatası" }, 500);
});

export default admin;
