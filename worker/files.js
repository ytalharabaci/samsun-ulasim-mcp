// R2 bucket'ı staging ve production ortak kullanır. Staging yazdığı ve okuduğu her anahtara
// FILES_PREFIX ("staging/") ekler; production'da önek boştur. D1'de tutulan anahtarlar (image_key)
// mantıksaldır, önek yalnızca R2'ye erişirken eklenir. pdfs/ iki ortamda ortak ve salt okunurdur.

/**
 * @param {{ FILES_PREFIX?: string }} env
 * @param {string} key  mantıksal anahtar, ör. "backups/2026-12-17.json"
 */
export function fileKey(env, key) {
	const prefix = env.FILES_PREFIX ?? "";
	return prefix && !key.startsWith(prefix) ? prefix + key : key;
}
