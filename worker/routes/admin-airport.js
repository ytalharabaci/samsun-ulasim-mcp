// Panel: havalimanı servisi seferleri. Seferler tarih bazlıdır (uçuşlara göre); kaynak sitedeki güncel saatler buradan elle girilir.
import { Hono } from "hono";
import { z } from "zod";
import { body, HttpError, write } from "./admin-shared.js";

const HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "HH:MM olmalı");
const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD olmalı");
const text = z.string().trim().max(120).default("");

const routes = new Hono();

// Bir günün seferleri + sefer olan tarihler (gezinmek için)
routes.get("/trips", async (c) => {
	const date = DATE.safeParse(c.req.query("date"));
	if (!date.success) throw new HttpError(400, "date: YYYY-MM-DD");
	const db = c.env.DB;
	const [trips, dates] = await db.batch([
		db.prepare("SELECT id, line_code AS line, date, depart, arrive, airlines, flights FROM airport_trips WHERE date = ? ORDER BY depart, line_code").bind(date.data),
		db.prepare("SELECT date, COUNT(*) AS count FROM airport_trips GROUP BY date ORDER BY date"),
	]);
	return c.json({ trips: trips.results, dates: dates.results });
});

routes.post("/trips", async (c) => {
	const t = await body(
		c,
		z.object({ line: z.enum(["H1", "H2", "H3", "H4"]), date: DATE, depart: HHMM, arrive: HHMM.or(z.literal("")).default(""), airlines: text, flights: text }),
	);
	const db = c.env.DB;
	await write(db, [
		db
			.prepare("INSERT INTO airport_trips (line_code, date, depart, arrive, airlines, flights) VALUES (?, ?, ?, ?, ?, ?)")
			.bind(t.line, t.date, t.depart, t.arrive || null, t.airlines, t.flights),
	]);
	return c.json({ ok: true }, 201);
});

routes.delete("/trips/:id", async (c) => {
	const id = Number(c.req.param("id"));
	if (!Number.isInteger(id)) throw new HttpError(400, "Geçersiz sefer");
	const db = c.env.DB;
	const [res] = await write(db, [db.prepare("DELETE FROM airport_trips WHERE id = ?").bind(id)]);
	if (!res.meta.changes) throw new HttpError(404, "Sefer bulunamadı");
	return c.json({ ok: true });
});

export default routes;
