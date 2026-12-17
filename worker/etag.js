// Sürüm anahtarlı doğrulama. Veri yalnızca panelden yazılınca değişir ve her yazma settings.data_version'ı artırır;
// bu yüzden ETag gövdeden değil sürümden üretilir: eşleşirse 304 döner, gövde hazırlanmaz, D1'e gidilmez.

/** @param {number} version */
export const versionEtag = (version) => `"v${version}"`;

/**
 * If-None-Match başlığı bu ETag'i içeriyor mu? Cloudflare sıkıştırırken güçlü ETag'i zayıfa (W/"…") çevirebilir;
 * tarayıcı da onu geri yollar. Bu yüzden W/ öneki yok sayılır.
 * @param {string | undefined} header
 * @param {string} etag
 */
export function etagMatches(header, etag) {
	if (!header) return false;
	if (header.trim() === "*") return true;
	return header.split(",").some((t) => t.trim().replace(/^W\//, "") === etag);
}
