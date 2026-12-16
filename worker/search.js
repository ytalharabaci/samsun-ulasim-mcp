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

/**
 * @typedef {object} Catalog
 * @property {{ id: number, code: string, name: string, name_norm: string, landmarks_norm: string }[]} lines
 * @property {Map<string, { code: string, name: string, name_norm: string }>} stops
 * @property {Map<number, string[]>} lineStops  hat id → sıralı durak kodları
 */

// Düşük puan = daha iyi eşleşme
const RANK = { code: 0, code_prefix: 1, name: 2, landmark: 3, stop: 4 };

/**
 * Hat kodu, hat adı, önemli lokasyon veya durak adına göre hat arar.
 * Sorgudaki her kelime eşleşmeli ("atakent omu" → ikisini de içeren hatlar).
 *
 * @param {Catalog} catalog
 * @param {string} query
 * @param {number} [limit]
 */
export function searchLines(catalog, query, limit = 20) {
	const q = trNormalize(query);
	if (!q) return [];
	const words = q.split(" ");
	const all = (text) => words.every((w) => text.includes(w));

	const results = [];
	for (const line of catalog.lines) {
		const code = trNormalize(line.code);
		let match = null;
		let matchedStop;

		if (code && code === q) match = "code";
		else if (code && words.length === 1 && code.startsWith(q)) match = "code_prefix";
		else if (all(line.name_norm)) match = "name";
		else if (all(line.landmarks_norm)) match = "landmark";
		else {
			for (const sc of catalog.lineStops.get(line.id) ?? []) {
				const stop = catalog.stops.get(sc);
				if (stop && all(stop.name_norm)) {
					match = "stop";
					matchedStop = { code: stop.code, name: stop.name };
					break;
				}
			}
		}
		if (match) results.push({ line, match, matchedStop });
	}

	results.sort((a, b) => RANK[a.match] - RANK[b.match] || a.line.code.localeCompare(b.line.code, "tr", { numeric: true }) || a.line.id - b.line.id);
	return results.slice(0, limit);
}

/**
 * Durak adına göre durak arar.
 * @param {Catalog} catalog
 * @param {string} query
 * @param {number} [limit]
 */
export function searchStops(catalog, query, limit = 20) {
	const words = trNormalize(query).split(" ").filter(Boolean);
	if (!words.length) return [];
	const out = [];
	for (const stop of catalog.stops.values()) {
		if (words.every((w) => stop.name_norm.includes(w))) out.push(stop);
		if (out.length >= limit) break;
	}
	return out;
}
