import { whenText } from "../../airport.js";
import { LineBadge } from "../ui/LineBadge.jsx";
import { Skeleton } from "../ui/Skeleton.jsx";

const dateFmt = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: "UTC" });

/** Sıradaki servisler (tüm hatlar). Veri tarih bazlı; elde olmayan günlerde kaynağa yönlendirir. */
export function ShuttleNext({ data }) {
	if (!data) return <Skeleton className="h-40 w-full" />;
	if (!data.next.length) {
		return (
			<div className="rounded-lg border border-line bg-surface-2 px-4 py-4 text-ink-2 sm:px-5">
				<p className="font-semibold text-ink">Bugün ve yarın için sefer bilgisi yok.</p>
				<p className="mt-1">
					Sefer saatleri uçuşlara göre belirlenir.
					{data.lastDate && ` Elimizdeki son sefer tarihi ${dateFmt.format(new Date(data.lastDate))}.`} Güncel saatler ve rezervasyon için{" "}
					<a href={data.source} className="link" target="_blank" rel="noopener noreferrer">
						Samair sefer listesine
					</a>{" "}
					bakın.
				</p>
			</div>
		);
	}
	return (
		<section aria-label="Sıradaki servisler">
			<ol className="divide-y divide-line">
				{data.next.map((t) => (
					<li key={`${t.date}-${t.line}-${t.depart}`} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
						<LineBadge item={{ code: t.line }} />
						<div className="min-w-0 flex-1">
							<p className="font-bold tabular-nums">
								{t.depart} <span className="font-normal text-ink-2">→ havalimanı {t.arrive ?? "—"}</span>
							</p>
							<p className="text-sm text-ink-2">
								{t.airlines}{t.flights && `, uçuş ${t.flights}`}
							</p>
						</div>
						<p className="shrink-0 text-right text-sm font-semibold">{whenText(t)}</p>
					</li>
				))}
			</ol>
			<p className="mt-3 text-sm text-ink-2">Saat {data.when.time} itibarıyla. Kalkış hattın ilk durağındandır; ara duraklarda en az 10 dakika önce bekleyin.</p>
		</section>
	);
}
