// Panel: durak yönetimi. Duraklar ayrı tabloda (kod, ad, konum); hatlar durağı bu tablodan seçer.
import { Hono } from "hono";
import { z } from "zod";
import { trNormalize } from "../search.js";
import { body, HttpError, write } from "./admin-shared.js";

const PAGE_SIZE = 50;

const stops = new Hono();

/** Durağı kullanan hatlar: güzergâhında ya da başlangıç/bitiş durağı olarak. */
const LINES_USING = `SELECT id, code, name FROM lines
	WHERE id IN (SELECT line_id FROM line_stops WHERE stop_code = ?1) OR start_stop_code = ?1 OR end_stop_code = ?1
	ORDER BY code, id`;

// Samsun il sınırlarını kaba bir kutuyla sınırlar: yanlış girilmiş koordinatı (ör. enlem/boylam yer değiştirmiş) yakalar.
const fields = {
	name: z.string().trim().min(1, "Ad zorunlu").max(120),
	lat: z.number().min(40).max(43).nullable(),
	lng: z.number().min(34).max(38).nullable(),
};
const CODE = z.string().regex(/^\d{5}$/, "Durak kodu 5 haneli olmalı");

stops.get("/", async (c) => {
	const q = trNormalize(c.req.query("q") ?? "");
	const page = Math.max(1, Number(c.req.query("page")) || 1);
	const like = `%${q}%`;
	const where = "WHERE (?1 = '' OR s.name_norm LIKE ?2 OR s.code LIKE ?2)";
	const db = c.env.DB;
	const [rows, count] = await db.batch([
		db
			.prepare(
				`SELECT s.code, s.name, s.lat, s.lng,
				        (SELECT count(DISTINCT ls.line_id) FROM line_stops ls WHERE ls.stop_code = s.code) AS line_count
				 FROM stops s ${where} ORDER BY s.name_norm, s.code LIMIT ?3 OFFSET ?4`,
			)
			.bind(q, like, PAGE_SIZE, (page - 1) * PAGE_SIZE),
		db.prepare(`SELECT count(*) AS total FROM stops s ${where}`).bind(q, like),
	]);
	return c.json({ results: rows.results, total: count.results[0].total, page, pageSize: PAGE_SIZE });
});

stops.get("/:code", async (c) => {
	const db = c.env.DB;
	const code = c.req.param("code");
	const [stop, lines] = await db.batch([
		db.prepare("SELECT code, name, lat, lng FROM stops WHERE code = ?").bind(code),
		db.prepare(LINES_USING).bind(code),
	]);
	if (!stop.results.length) throw new HttpError(404, "Durak bulunamadı");
	return c.json({ ...stop.results[0], lines: lines.results });
});

stops.post("/", async (c) => {
	const p = await body(c, z.object({ code: CODE, ...fields }));
	const db = c.env.DB;
	if (await db.prepare("SELECT 1 FROM stops WHERE code = ?").bind(p.code).first()) throw new HttpError(409, `${p.code} kodlu durak zaten var`);
	await write(db, [db.prepare("INSERT INTO stops (code, name, name_norm, lat, lng) VALUES (?, ?, ?, ?, ?)").bind(p.code, p.name, trNormalize(p.name), p.lat, p.lng)]);
	return c.json({ ok: true, code: p.code }, 201);
});

stops.put("/:code", async (c) => {
	const code = c.req.param("code");
	const p = await body(c, z.object(fields));
	const db = c.env.DB;
	const [result] = await write(db, [db.prepare("UPDATE stops SET name = ?, name_norm = ?, lat = ?, lng = ? WHERE code = ?").bind(p.name, trNormalize(p.name), p.lat, p.lng, code)]);
	if (!result.meta.changes) throw new HttpError(404, "Durak bulunamadı");
	return c.json({ ok: true });
});

// Hatta kullanılan durak silinmez: önce hatlardan çıkarılmalı.
stops.delete("/:code", async (c) => {
	const code = c.req.param("code");
	const db = c.env.DB;
	const { results: lines } = await db
		.prepare(LINES_USING)
		.bind(code)
		.all();
	if (lines.length) {
		return c.json({ error: `Bu durak ${lines.length} hatta kullanılıyor. Önce hatlardan çıkarın.`, lines }, 409);
	}
	const [result] = await write(db, [db.prepare("DELETE FROM stops WHERE code = ?").bind(code)]);
	if (!result.meta.changes) throw new HttpError(404, "Durak bulunamadı");
	return c.json({ ok: true });
});

export default stops;
