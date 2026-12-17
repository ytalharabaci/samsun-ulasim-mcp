import { lazy, Suspense, useMemo } from "react";
import { boardingStops } from "../../airport.js";
import { tl } from "../../lib.js";
import { Skeleton } from "../ui/Skeleton.jsx";

const LineMap = lazy(() => import("../LineMap.jsx"));

/** Bir servis hattı: binilen duraklar ve ücretleri, bugünkü seferleri, güzergâh haritası. */
export function ShuttleLine({ line, trips }) {
	const { stops, airport, minFare, maxFare } = boardingStops(line.stops);
	// LineMap uç durakları sıra numarası 0 ve son indeksle tanır
	const mapStops = useMemo(() => line.stops.map((s, i) => ({ ...s, seq: i })), [line.stops]);

	return (
		<div className="space-y-5">
			<div>
				<h3 className="text-lg font-bold">{line.name}</h3>
				<p className="text-ink-2">
					{stops.length} biniş durağı, ücret {minFare === maxFare ? tl(minFare) : `${tl(minFare)} – ${tl(maxFare)}`} (durağa göre, araçta ödenir)
				</p>
			</div>

			<section aria-labelledby={`${line.code}-bugun`}>
				<h4 id={`${line.code}-bugun`} className="mb-2 font-bold">
					Bugünkü seferler
				</h4>
				{!trips ? (
					<Skeleton className="h-8 w-full" />
				) : trips.length ? (
					<ul className="flex flex-wrap gap-2">
						{trips.map((t) => (
							<li key={t.depart} className="rounded-md border border-line bg-surface-2 px-2.5 py-1 font-semibold tabular-nums" title={t.flights ? `Uçuş ${t.flights}` : undefined}>
								{t.depart}
							</li>
						))}
					</ul>
				) : (
					<p className="text-ink-2">Bugün için sefer bilgisi yok.</p>
				)}
			</section>

			<section aria-labelledby={`${line.code}-duraklar`}>
				<h4 id={`${line.code}-duraklar`} className="mb-2 font-bold">
					Duraklar
				</h4>
				<ol className="divide-y divide-line rounded-lg border border-line">
					{stops.map((s) => (
						<li key={s.seq} className="flex items-center gap-3 px-3 py-2">
							<span className="w-6 shrink-0 text-right text-muted tabular-nums">{s.seq}</span>
							<span className="min-w-0 flex-1">{s.name}</span>
							<span className="font-semibold tabular-nums">{tl(s.fare)}</span>
						</li>
					))}
					{airport && (
						<li className="flex items-center gap-3 bg-brand-soft px-3 py-2 font-bold">
							<span className="w-6 shrink-0 text-right tabular-nums">{airport.seq}</span>
							{airport.name}
						</li>
					)}
				</ol>
			</section>

			<Suspense fallback={<Skeleton className="h-72 w-full sm:h-96" />}>
				<LineMap shape={line.shape} stops={mapStops} />
			</Suspense>
		</div>
	);
}
