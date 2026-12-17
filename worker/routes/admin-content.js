// Panel: duyurular (kapak görseli R2'de) ve sık sorulan sorular.
// Bu içerik hat kataloğunun parçası değil: yazmalar data_version'ı artırmaz, katalog önbelleği etkilenmez.
import { Hono } from "hono";
import { z } from "zod";
import { checkImage, IMAGE_PREFIX } from "../content.js";
import { fileKey } from "../files.js";
import { body, HttpError } from "./admin-shared.js";

const content = new Hono();

const announcementFields = z.object({
	title: z.string().trim().min(1, "Başlık zorunlu").max(120),
	summary: z.string().trim().min(1, "Özet zorunlu").max(240),
	body: z.string().trim().min(1, "Metin zorunlu").max(5000),
	lineCode: z.string().trim().max(10).nullable(),
	published: z.boolean(),
	publishedAt: z.iso.datetime({ offset: true, error: "Geçerli bir yayın tarihi girin" }),
});

async function findAnnouncement(db, id) {
	const row = await db.prepare("SELECT * FROM announcements WHERE id = ?").bind(id).first();
	if (!row) throw new HttpError(404, "Duyuru bulunamadı");
	return row;
}

async function assertLineCode(db, code) {
	if (code && !(await db.prepare("SELECT 1 FROM lines WHERE code = ?").bind(code).first())) throw new HttpError(400, `Hat bulunamadı: ${code}`);
}

const toAdmin = (r) => ({
	id: r.id,
	title: r.title,
	summary: r.summary,
	body: r.body,
	lineCode: r.line_code,
	published: Boolean(r.published),
	publishedAt: r.published_at,
	imageUrl: r.image_key ? `/img/${r.image_key}` : null,
	updatedAt: r.updated_at,
});

// ---- Duyurular ----------------------------------------------------------------

content.get("/announcements", async (c) => {
	const { results } = await c.env.DB.prepare("SELECT * FROM announcements ORDER BY published_at DESC, id DESC").all();
	return c.json({ results: results.map(toAdmin) });
});

content.get("/announcements/:id{\\d+}", async (c) => c.json(toAdmin(await findAnnouncement(c.env.DB, Number(c.req.param("id"))))));

content.post("/announcements", async (c) => {
	const a = await body(c, announcementFields);
	await assertLineCode(c.env.DB, a.lineCode);
	const row = await c.env.DB.prepare(
		`INSERT INTO announcements (title, summary, body, line_code, published, published_at)
		 VALUES (?, ?, ?, ?, ?, ?) RETURNING *`,
	)
		.bind(a.title, a.summary, a.body, a.lineCode, a.published ? 1 : 0, new Date(a.publishedAt).toISOString())
		.first();
	return c.json(toAdmin(row), 201);
});

content.put("/announcements/:id{\\d+}", async (c) => {
	const id = Number(c.req.param("id"));
	const a = await body(c, announcementFields);
	await assertLineCode(c.env.DB, a.lineCode);
	const row = await c.env.DB.prepare(
		`UPDATE announcements SET title = ?, summary = ?, body = ?, line_code = ?, published = ?, published_at = ?, updated_at = datetime('now')
		 WHERE id = ? RETURNING *`,
	)
		.bind(a.title, a.summary, a.body, a.lineCode, a.published ? 1 : 0, new Date(a.publishedAt).toISOString(), id)
		.first();
	if (!row) throw new HttpError(404, "Duyuru bulunamadı");
	return c.json(toAdmin(row));
});

content.delete("/announcements/:id{\\d+}", async (c) => {
	const row = await findAnnouncement(c.env.DB, Number(c.req.param("id")));
	await c.env.DB.prepare("DELETE FROM announcements WHERE id = ?").bind(row.id).run();
	if (row.image_key) await c.env.FILES.delete(fileKey(c.env, row.image_key));
	return c.json({ ok: true });
});

// Kapak görseli: multipart, tek dosya ("image"). Her yüklemede yeni anahtar; eski görsel silinir.
content.put("/announcements/:id{\\d+}/image", async (c) => {
	const row = await findAnnouncement(c.env.DB, Number(c.req.param("id")));
	const form = await c.req.formData().catch(() => null);
	const file = form?.get("image");
	if (!(file instanceof File)) throw new HttpError(400, "Görsel dosyası gönderilmedi.");
	let ext;
	try {
		ext = checkImage(file);
	} catch (err) {
		throw new HttpError(400, err.message);
	}
	const key = `${IMAGE_PREFIX}${crypto.randomUUID()}.${ext}`;
	await c.env.FILES.put(fileKey(c.env, key), await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
	await c.env.DB.prepare("UPDATE announcements SET image_key = ?, updated_at = datetime('now') WHERE id = ?").bind(key, row.id).run();
	if (row.image_key) await c.env.FILES.delete(fileKey(c.env, row.image_key));
	return c.json({ ok: true, imageUrl: `/img/${key}` });
});

content.delete("/announcements/:id{\\d+}/image", async (c) => {
	const row = await findAnnouncement(c.env.DB, Number(c.req.param("id")));
	await c.env.DB.prepare("UPDATE announcements SET image_key = NULL, updated_at = datetime('now') WHERE id = ?").bind(row.id).run();
	if (row.image_key) await c.env.FILES.delete(fileKey(c.env, row.image_key));
	return c.json({ ok: true });
});

// ---- Sık sorulan sorular ------------------------------------------------------

content.get("/faq", async (c) => {
	const { results } = await c.env.DB.prepare("SELECT id, question, answer FROM faq ORDER BY seq, id").all();
	return c.json({ results });
});

// Listenin tamamı sırasıyla değiştirilir (tek batch = tek transaction).
content.put("/faq", async (c) => {
	const { items } = await body(
		c,
		z.object({
			items: z
				.array(
					z.object({
						question: z.string().trim().min(1, "Soru zorunlu").max(200),
						answer: z.string().trim().min(1, "Cevap zorunlu").max(2000),
					}),
				)
				.max(50),
		}),
	);
	const db = c.env.DB;
	await db.batch([
		db.prepare("DELETE FROM faq"),
		...items.map((it, i) => db.prepare("INSERT INTO faq (seq, question, answer) VALUES (?, ?, ?)").bind(i + 1, it.question, it.answer)),
	]);
	return c.json({ ok: true, count: items.length });
});

export default content;
