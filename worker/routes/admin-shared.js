// Panel rotalarının ortak yardımcıları: gövde doğrulama, HTTP hatası, sürüm artıran yazma.
import { invalidate } from "../db.js";
import { bumpVersion } from "../importer.js";

/** Gövdeyi şemaya göre doğrular; hatada 400. */
export async function body(c, schema) {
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

export class HttpError extends Error {
	constructor(status, message) {
		super(message);
		this.status = status;
	}
}

/** Yazma batch'i: sonuna data_version artışı eklenir, isolate önbelleği düşer. */
export async function write(db, stmts) {
	const results = await db.batch([...stmts, bumpVersion(db)]);
	invalidate();
	return results;
}
