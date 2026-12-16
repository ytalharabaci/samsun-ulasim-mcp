import { Skeleton } from "../ui/Skeleton.jsx";

/** Günün sefer saatleri. Bugün için geçen saatler soluk, sıradaki vurgulu. */
export function TimeGrid({ dir, when, isToday }) {
	if (!dir) return <Skeleton className="h-32 w-full" />;
	if (!dir.today.length) return <p className="text-ink-2">Bu gün için sefer bilgisi yayımlanmamış.</p>;
	const nextTime = isToday ? dir.next.find((n) => !n.tomorrow)?.time : null;
	return (
		<ul className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 xl:grid-cols-8" aria-label={`${dir.today.length} sefer`}>
			{dir.today.map((t) => {
				const past = isToday && t < when.time;
				const isNext = t === nextTime;
				return (
					<li
						key={t}
						aria-current={isNext ? "time" : undefined}
						className={`rounded-md py-2 text-center tabular-nums ${
							isNext ? "bg-accent font-bold text-on-accent" : past ? "text-muted" : "bg-surface-2 font-semibold text-ink"
						}`}
					>
						<span className="sr-only">{past ? "Geçti: " : isNext ? "Sıradaki: " : ""}</span>
						{t}
					</li>
				);
			})}
		</ul>
	);
}
