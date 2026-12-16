// Ana sayfa için saf yardımcılar.

/** Ana sayfadaki "popüler" çiplerinin hat kodları. Bulunamayan kod gösterilmez. */
export const POPULAR_CODES = ["R4", "12", "E1"];

/**
 * Kodlara karşılık gelen hat gruplarını kod sırasıyla döner; aynı kodda gündüz grubu geceye tercih edilir.
 * @param {{ code: string, isNight?: boolean }[]} groups groupDirections çıktısı
 * @param {string[]} codes
 */
export function popularGroups(groups, codes = POPULAR_CODES) {
	return codes
		.map((code) => {
			const matches = groups.filter((g) => g.code === code);
			return matches.find((g) => !g.isNight) ?? matches[0];
		})
		.filter(Boolean);
}
