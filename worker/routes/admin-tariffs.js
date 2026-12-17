// Panel: genel tarife, aktarma kuralı, teleferik çalışma saatleri, feribot kalkışları ve gece çarpanı. Hepsi ücret/sefer hesabını anında etkiler.
import { Hono } from "hono";
import { z } from "zod";
import { CABLE_CAR_SQL, cableCarHours } from "../db.js";
import { FERRY_MULTIPLIER_SQL, FERRY_SQL, ferryData, PIERS } from "../ferry.js";
import { body, write } from "./admin-shared.js";

const HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "HH:MM olmalı");

const routes = new Hono();

routes.get("/tariffs", async (c) => {
	const db = c.env.DB;
	const [rows, rules, cableCar, ferryRows, ferryMultiplier] = await db.batch([
		db.prepare("SELECT mode, tier, label, full, reduced FROM tariffs ORDER BY mode, tier"),
		db.prepare("SELECT key, value FROM transfer_rules"),
		db.prepare(CABLE_CAR_SQL),
		db.prepare(FERRY_SQL),
		db.prepare(FERRY_MULTIPLIER_SQL),
	]);
	return c.json({
		tariffs: rows.results,
		rules: Object.fromEntries(rules.results.map((r) => [r.key, r.value])),
		cableCar: cableCarHours(cableCar.results),
		ferry: ferryData(ferryRows.results, ferryMultiplier.results),
	});
});

routes.put("/tariffs", async (c) => {
	const { tariffs } = await body(
		c,
		z.object({
			tariffs: z
				.array(z.object({ mode: z.enum(["otobus", "tramvay", "teleferik", "feribot", "feribot-arac", "gemi"]), tier: z.string().min(1), label: z.string().min(1), full: z.number().min(0), reduced: z.number().min(0) }))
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

routes.put("/transfer-rules", async (c) => {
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

routes.put("/cable-car", async (c) => {
	const { open, close } = await body(
		c,
		z.object({ open: HHMM, close: HHMM }).refine((h) => h.open < h.close, { message: "Kapanış saati açılıştan sonra olmalı", path: ["close"] }),
	);
	const db = c.env.DB;
	const upsert = "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value";
	await write(db, [db.prepare(upsert).bind("cable_car_open", open), db.prepare(upsert).bind("cable_car_close", close)]);
	return c.json({ ok: true });
});

// Feribot: iskele başına kalkış saatleri (her gün aynı) ve gece tarifesi çarpanı, tek batch.
routes.put("/ferry", async (c) => {
	const { departures, nightMultiplier } = await body(
		c,
		z.object({
			departures: z.object(Object.fromEntries(Object.keys(PIERS).map((id) => [id, z.array(HHMM).max(48)]))),
			nightMultiplier: z.number().min(1).max(5),
		}),
	);
	const db = c.env.DB;
	const upsert = "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value";
	await write(db, [
		db.prepare("DELETE FROM ferry_departures"),
		...Object.entries(departures).flatMap(([pier, times]) =>
			[...new Set(times)].map((t) => db.prepare("INSERT INTO ferry_departures (pier, time) VALUES (?, ?)").bind(pier, t)),
		),
		db.prepare(upsert).bind("ferry_night_multiplier", String(nightMultiplier)),
	]);
	return c.json({ ok: true });
});

export default routes;
