// Havalimanı servisi sayfasının saf yardımcıları.

/** Sıradaki servise kalan süre: "8 dk sonra", "2 sa 8 dk sonra", yarınsa "yarın". */
export function whenText({ inMinutes, tomorrow }) {
	if (tomorrow) return "yarın";
	const h = Math.floor(inMinutes / 60);
	const m = inMinutes % 60;
	return `${[h && `${h} sa`, m && `${m} dk`].filter(Boolean).join(" ") || "0 dk"} sonra`;
}

/**
 * Binilen duraklar ve varış (havalimanı, ücreti olmayan durak) ayrılır; kart başlığı için ücret aralığı.
 * @param {{ fare: number | null }[]} stops
 */
export function boardingStops(stops) {
	const boarding = stops.filter((s) => s.fare != null);
	const fares = boarding.map((s) => s.fare);
	return { stops: boarding, airport: stops.find((s) => s.fare == null) ?? null, minFare: Math.min(...fares), maxFare: Math.max(...fares) };
}
