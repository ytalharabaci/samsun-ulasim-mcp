// Duyurular ve SSS: REST API ile MCP'nin ortak fonksiyonları. Katalog önbelleğine girmez; küçük, doğrudan sorgular.
import { getCatalog } from "./db.js";
import { toAnnouncement } from "./content.js";
import { NotFoundError, resolveLines } from "./services.js";

const PUBLISHED = "published = 1 AND published_at <= ?";

/**
 * Yayındaki duyurular, yeniden eskiye. `line` verilirse (ID ya da kod) o hatla ilgili olanlar.
 * @param {D1Database} db
 * @param {{ line?: string | number, limit?: number, now?: Date }} [opts]
 */
export async function listAnnouncements(db, { line, limit = 20, now = new Date() } = {}) {
	const n = Math.min(Math.max(Number(limit) || 20, 1), 50);
	let sql = `SELECT * FROM announcements WHERE ${PUBLISHED}`;
	const params = [now.toISOString()];
	if (line != null && line !== "") {
		const [first] = resolveLines(await getCatalog(db), line);
		sql += " AND line_code = ?";
		params.push(first.code);
	}
	const { results } = await db
		.prepare(`${sql} ORDER BY published_at DESC, id DESC LIMIT ?`)
		.bind(...params, n)
		.all();
	return results.map((r) => toAnnouncement(r));
}

/** @param {D1Database} db @param {number} id */
export async function getAnnouncement(db, id, { now = new Date() } = {}) {
	const row = await db.prepare(`SELECT * FROM announcements WHERE id = ? AND ${PUBLISHED}`).bind(id, now.toISOString()).first();
	if (!row) throw new NotFoundError("Duyuru bulunamadı");
	const a = toAnnouncement(row, { full: true });
	// Detay sayfasındaki hat bağlantısı için kodun ilk yönü
	if (a.line) {
		const first = (await getCatalog(db)).lines.filter((l) => l.code === a.line.code).sort((x, y) => x.id - y.id)[0];
		if (first) a.line.id = first.id;
	}
	return a;
}

/** @param {D1Database} db */
export async function listFaq(db) {
	const { results } = await db.prepare("SELECT id, question, answer FROM faq ORDER BY seq, id").all();
	return results;
}
