// Tramvay sefer sıklığı tablosu (saf). Kaynakta saat listesi yok; aralık başına kesim kesim dakika var.

/**
 * Bir günün sıklık tablosu: satır = saat aralığı, sütun = yön, hücre = kesimlerin en az/en çok dakikası.
 * @param {{ dayType: string, fromTime: string, toTime: string, direction: string, segment: string, minutes: number }[]} headways
 * @param {string} dayType
 */
export function headwayTable(headways, dayType) {
	const rows = headways.filter((h) => h.dayType === dayType);

	const segmentsByDirection = new Map();
	for (const h of rows) {
		if (!segmentsByDirection.has(h.direction)) segmentsByDirection.set(h.direction, []);
		const list = segmentsByDirection.get(h.direction);
		if (!list.includes(h.segment)) list.push(h.segment);
	}
	const directions = [...segmentsByDirection].map(([id, segments]) => ({
		id,
		label: `${segments[0].split(" → ")[0]} → ${segments.at(-1).split(" → ").at(-1)}`,
	}));

	const ranges = new Map();
	for (const h of rows) {
		const key = `${h.fromTime}-${h.toTime}`;
		if (!ranges.has(key)) ranges.set(key, { from: h.fromTime, to: h.toTime, byDirection: {} });
		const cell = (ranges.get(key).byDirection[h.direction] ??= { min: h.minutes, max: h.minutes });
		cell.min = Math.min(cell.min, h.minutes);
		cell.max = Math.max(cell.max, h.minutes);
	}
	return { directions, ranges: [...ranges.values()].sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to)) };
}

/**
 * Şu anki sıklığın kısa metni: "10 dakikada bir" ya da "7–14 dakikada bir". Sefer yoksa null.
 * @param {{ running: boolean, segments: { minutes: number }[] } | undefined} headway /api/tram/departures yanıtındaki headway
 */
export function headwayText(headway) {
	if (!headway?.running || !headway.segments.length) return null;
	const mins = headway.segments.map((s) => s.minutes);
	const [lo, hi] = [Math.min(...mins), Math.max(...mins)];
	return lo === hi ? `${lo} dakikada bir` : `${lo}–${hi} dakikada bir`;
}

/**
 * İstasyonları sırayı bozmadan, ardışık aynı bölgeye göre gruplar (sayfada bölge başlıkları için).
 * Bölgesi boş olanlar `zone: null` grubunda kalır.
 * @template {{ zone?: string | null }} T
 * @param {T[]} stations seq sırasında
 * @returns {{ zone: string | null, stations: T[] }[]}
 */
export function stationGroups(stations) {
	const groups = [];
	for (const station of stations) {
		const zone = station.zone || null;
		const last = groups.at(-1);
		if (last && last.zone === zone) last.stations.push(station);
		else groups.push({ zone, stations: [station] });
	}
	return groups;
}
