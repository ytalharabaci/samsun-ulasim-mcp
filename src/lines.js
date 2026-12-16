// Hat listesinin saf mantığı: ad biçimlendirme, yön birleştirme, filtre. React'ten bağımsız, test edilir.

export const CATEGORY_LABEL = {
	normal: "Şehir hattı",
	ring: "Ring hattı",
	gece: "Gece hattı",
	ekspres: "Ekspres hat",
	ozel: "Özel hat",
};

/** Listede görünen hat tipi. */
export const typeLabel = (item) => (item.mode === "tramvay" ? "Tramvay" : (CATEGORY_LABEL[item.category] ?? "Otobüs hattı"));

/** Rozet rengi: otobüs, tramvay ya da gece. */
export const badgeKind = (item) => (item.mode === "tramvay" ? "tram" : item.isNight || item.category === "gece" ? "night" : "bus");

// Kaynakta büyük harfle yazılan ve öyle kalması gereken kısaltmalar (tr-TR büyük harf).
const ACRONYMS = new Set(["OMÜ", "TOKİ", "SGK", "AVM", "TRT", "PTT", "OSB", "KYK", "SSK", "TCDD", "DSİ", "TEDAŞ", "TSO", "MYO"]);
const LOWER_WORDS = new Set(["ve", "ile"]);
const WORD = /[\p{L}\p{N}]+(?:['’]\p{L}+)?/gu;

/** "ŞEHİR HASTANESİ - OMÜ" → "Şehir Hastanesi - OMÜ" */
export function titleCaseTr(text) {
	let first = true;
	return String(text).replace(WORD, (word) => {
		const isFirst = first;
		first = false;
		const upper = word.toLocaleUpperCase("tr-TR");
		if (ACRONYMS.has(upper)) return upper;
		if (/\d/.test(word)) return upper; // "19", "B2", "R8A"
		const lower = word.toLocaleLowerCase("tr-TR");
		if (!isFirst && LOWER_WORDS.has(lower)) return lower;
		return lower.charAt(0).toLocaleUpperCase("tr-TR") + lower.slice(1);
	});
}

/** "R4 BARUTHANE - KALKANCA" → "BARUTHANE - KALKANCA" (rozet kodu zaten gösteriyor) */
export const routeName = (line) =>
	(line.code && line.name.startsWith(line.code) ? line.name.slice(line.code.length).trim() : line.name).replace(/^gece\s+\S+\s+/i, "");

/** Görünen hat adı: kodsuz, başlık biçiminde. */
export const lineTitle = (line) => titleCaseTr(routeName(line));

/**
 * Aynı koddaki yönleri (gidiş/dönüş) tek satırda toplar. Gece yönleri ayrı satırdır,
 * kodsuz hatlar tek başına kalır. Giriş sırası korunur.
 * @param {{ id: number, code: string, name: string, category: string, isNight: boolean }[]} lines
 */
export function groupDirections(lines) {
	const groups = new Map();
	for (const l of lines) {
		const key = l.code ? `${l.code}|${l.isNight ? "gece" : "gunduz"}` : `id:${l.id}`;
		if (!groups.has(key)) groups.set(key, []);
		groups.get(key).push(l);
	}
	return [...groups.entries()].map(([key, members]) => {
		const sorted = [...members].sort((a, b) => a.id - b.id);
		const main = sorted[0];
		return {
			key,
			code: main.code,
			mode: "otobus",
			category: main.category,
			isNight: main.isNight,
			title: lineTitle(main),
			ids: sorted.map((l) => l.id),
			lines: sorted,
		};
	});
}

/** Listede tramvay tek satır: saat listesi yok, ayrı sayfası var. */
export const TRAM_GROUP = Object.freeze({ key: "tramvay", code: "T", mode: "tramvay", category: "tramvay", isNight: false, title: "Yurtlar - Tekkeköy", ids: [], lines: [] });

export const FILTERS = [
	{ id: "tumu", label: "Tümü" },
	{ id: "otobus", label: "Otobüs" },
	{ id: "tramvay", label: "Tramvay" },
	{ id: "gece", label: "Gece" },
];

/** @param {{ mode: string, isNight: boolean }} group @param {string} filter */
export function categoryFilter(group, filter) {
	if (filter === "otobus") return group.mode !== "tramvay" && !group.isNight;
	if (filter === "tramvay") return group.mode === "tramvay";
	if (filter === "gece") return group.isNight;
	return true;
}

/** "35 dk", "1 sa 20 dk" */
export function inText(min) {
	if (min <= 0) return "şimdi";
	if (min < 60) return `${min} dk`;
	const h = Math.floor(min / 60);
	const m = min % 60;
	return m ? `${h} sa ${m} dk` : `${h} sa`;
}

/** Listedeki sıradaki sefer metni. @param {{ time?: string, inMinutes: number, tomorrow?: boolean } | null} next */
export function nextText(next) {
	if (!next) return "Sefer bilgisi yok";
	if (next.tomorrow) return `Yarın ${next.time}`;
	if (next.inMinutes <= 0) return "Şimdi";
	return `${inText(next.inMinutes)} sonra`;
}

/** Bir grubun en yakın seferi (yönlerin en erkeni). @param {Record<string, { time: string, inMinutes: number }>} nextById */
export function groupNext(group, nextById) {
	let best = null;
	for (const id of group.ids) {
		const n = nextById?.[id];
		if (n && (!best || n.inMinutes < best.inMinutes)) best = n;
	}
	return best;
}

/** "BARUTHANE - KALKANCA" → "KALKANCA" (yön sekmesi: varış noktası) */
export const destination = (line) => lineTitle(line).split(" - ").at(-1);
