import { inText } from "../../lines.js";
import { Skeleton } from "../ui/Skeleton.jsx";

/** Feribot: iki iskelenin sıradaki kalkışı ve günün tüm saatleri (geçmişler soluk). Saatler her gün aynı. */
export function FerryNow({ piers, clock }) {
	if (!piers) return <Skeleton className="h-48 w-full" />;
	return (
		<div className="grid gap-4 sm:grid-cols-2">
			{piers.map((p) => {
				const [first] = p.next;
				return (
					<section key={p.id} aria-labelledby={`iskele-${p.id}`} className="space-y-3">
						<h3 id={`iskele-${p.id}`} className="font-bold">
							{p.name} → {p.to}
						</h3>
						{!first ? (
							<p className="rounded-lg border border-line bg-surface-2 px-4 py-3 text-ink-2">Sefer saati yayımlanmamış.</p>
						) : (
							<p className="rounded-lg border border-accent/30 bg-accent-soft px-4 py-3" aria-live="polite">
								<span className="block text-sm font-semibold text-ink-2">Sıradaki kalkış</span>
								<span className="flex flex-wrap items-baseline gap-x-3">
									<span className="text-3xl font-bold tabular-nums">{first.time}</span>
									<span className="font-semibold text-accent-ink">{first.tomorrow ? "yarın" : `${inText(first.inMinutes)} sonra`}</span>
								</span>
							</p>
						)}
						<ul className="flex flex-wrap gap-1.5" aria-label={`${p.name} kalkış saatleri`}>
							{p.times.map((t) => (
								<li key={t} className={`rounded-md px-2.5 py-1 tabular-nums ${t < clock.time ? "text-muted" : "bg-surface-2 font-semibold"}`}>
									{t < clock.time && <span className="sr-only">Geçti: </span>}
									{t}
								</li>
							))}
						</ul>
					</section>
				);
			})}
		</div>
	);
}
