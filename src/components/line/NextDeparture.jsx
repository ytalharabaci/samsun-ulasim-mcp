import { inText } from "../../lines.js";
import { Skeleton } from "../ui/Skeleton.jsx";

/**
 * Sıradaki sefer: büyük saat, kalan süre ve referans saat ("saat X itibarıyla").
 * Çevrimdışıyken yanıt önbellekten gelebilir; referans saat bunu açıkça gösterir.
 */
export function NextDeparture({ dir, when, isToday }) {
	if (!dir || !when) return <Skeleton className="h-28 w-full" />;
	const box = "rounded-lg border px-4 py-4 sm:px-5";
	if (!dir.hasSchedule) return <p className={`${box} border-line bg-surface-2 text-ink-2`}>Bu hat için sefer saati yayımlanmamış.</p>;
	const [first, second] = dir.next;
	if (!first) return <p className={`${box} border-line bg-surface-2 text-ink-2`}>Yakında sefer yok.</p>;
	return (
		<section aria-label="Sıradaki sefer" aria-live="polite" className={`${box} border-accent/30 bg-accent-soft`}>
			<p className="text-sm font-semibold text-ink-2">Sıradaki sefer</p>
			<p className="mt-1 flex flex-wrap items-baseline gap-x-3">
				<span className="text-3xl font-bold tabular-nums">{first.time}</span>
				<span className="text-lg font-semibold text-accent-ink">{first.tomorrow ? "yarın" : `${inText(first.inMinutes)} sonra`}</span>
			</p>
			<p className="mt-1 text-sm text-ink-2">
				{isToday ? `Saat ${when.time} itibarıyla.` : `${when.dayLabel} tarifesine göre.`}
				{second && ` Sonraki sefer ${second.time}${second.tomorrow ? " (yarın)" : ""}.`}
			</p>
		</section>
	);
}
