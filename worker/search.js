const FOLD = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };

/**
 * Türkçe arama için metni sadeleştirir: tr-TR küçük harf (İ→i, I→ı), aksanlar düz harfe,
 * harf/rakam dışı her şey tek boşluk. "ŞEHİR Hastanesi-ACİL" → "sehir hastanesi acil"
 * @param {string | null | undefined} s
 */
export function trNormalize(s) {
	return String(s ?? "")
		.toLocaleLowerCase("tr-TR")
		.replace(/[çğıöşüâîû]/g, (ch) => FOLD[ch])
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}
