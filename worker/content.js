// Duyuru ve SSS için saf yardımcılar (D1'den bağımsız, birim testli).

export const IMAGE_PREFIX = "images/announcements/";
const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const MAX_IMAGE_BYTES = 1024 * 1024;

/** Düz metin gövdeyi paragraflara böler (boş satır ayırır). HTML kabul edilmez; arayüz metni kaçışla gösterir. */
export const paragraphs = (body) =>
	body
		.replace(/\r\n/g, "\n")
		.split(/\n\s*\n/)
		.map((p) => p.trim())
		.filter(Boolean);

/**
 * D1 satırını API biçimine çevirir.
 * @param {{ id: number, title: string, summary: string, body: string, image_key: string | null, line_code: string | null, published_at: string }} row
 * @param {{ full?: boolean }} [opts] full: gövde paragraflarını da ekle
 */
export function toAnnouncement(row, { full = false } = {}) {
	return {
		id: row.id,
		title: row.title,
		summary: row.summary,
		imageUrl: row.image_key ? `/img/${row.image_key}` : null,
		publishedAt: row.published_at,
		line: row.line_code ? { code: row.line_code } : null,
		...(full && { paragraphs: paragraphs(row.body) }),
	};
}

/**
 * Yüklenen kapak görselini doğrular, dosya uzantısını döner. Hatada kullanıcıya gösterilecek mesajla Error fırlatır.
 * @param {{ type: string, size: number }} file
 */
export function checkImage({ type, size }) {
	const ext = IMAGE_TYPES[type];
	if (!ext) throw new Error("Görsel JPEG, PNG veya WebP olmalı.");
	if (!size) throw new Error("Görsel dosyası boş.");
	if (size > MAX_IMAGE_BYTES) throw new Error("Görsel en fazla 1 MB olabilir.");
	return ext;
}
