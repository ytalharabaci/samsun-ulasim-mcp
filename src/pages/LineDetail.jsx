import { lazy, Suspense } from "react";
import { Link, useLocation } from "wouter";
import { api } from "../api.js";
import { LineNotices } from "../components/line/LineNotices.jsx";
import { NextDeparture } from "../components/line/NextDeparture.jsx";
import { RouteStrip } from "../components/line/RouteStrip.jsx";
import { TimeGrid } from "../components/line/TimeGrid.jsx";
import { Card } from "../components/ui/Card.jsx";
import { ErrorNotice } from "../components/ui/EmptyState.jsx";
import { DocumentIcon, StarIcon } from "../components/ui/icons.jsx";
import { LineBadge } from "../components/ui/LineBadge.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { TabPanel, Tabs } from "../components/ui/Tabs.jsx";
import { destination, lineTitle, titleCaseTr, typeLabel } from "../lines.js";
import { DAYS, tl, useAsync, useClock, useDayParam, useFavorites, useTimetable } from "../lib.js";
import { lineNow } from "../now.js";
import { whenOf, withDay } from "../../worker/time.js";

const LineMap = lazy(() => import("../components/LineMap.jsx"));

export default function LineDetail({ id }) {
	const [, navigate] = useLocation();
	const line = useAsync(() => api.line(id), [id]);
	const [day, setDay] = useDayParam();
	// Sefer tablosu bir kez alınır (liste ekranıyla ortak); sıradaki sefer her dakika tarayıcıda hesaplanır.
	const clock = useClock();
	const timetable = useTimetable();
	const { isFav, toggle } = useFavorites();

	if (line.error) return <ErrorNotice error={line.error} />;
	if (!line.data || line.data.id !== id) return <DetailSkeleton />;

	const l = line.data;
	const directions = [l, ...l.otherDirections.filter((o) => o.isNight === l.isNight)].sort((a, b) => a.id - b.id);
	const dayClock = day ? withDay(clock, day) : clock; // başka gün seçildiyse o günün tarifesi
	const dir = timetable.data ? lineNow(timetable.data.lines[id], dayClock, 3) : null;
	const when = whenOf(dayClock);
	const isToday = !day || day === clock.dayType;
	const activeDay = dayClock.dayType;
	const fav = isFav(l.id);

	return (
		<div className="space-y-5">
			<LineNotices lineId={l.id} />
			<Card>
				<div className="flex items-start gap-4">
					<LineBadge item={l} size="lg" />
					<div className="min-w-0 flex-1">
						<h2 className="text-xl font-bold sm:text-2xl">{lineTitle(l)}</h2>
						<p className="mt-1 text-ink-2">
							{typeLabel(l)}
							{l.start?.name && `, ${titleCaseTr(l.start.name)} kalkışlı`}
						</p>
					</div>
					<button
						type="button"
						onClick={() => toggle(l)}
						aria-pressed={fav}
						aria-label={fav ? "Favorilerden çıkarın" : "Favorilere ekleyin"}
						className={`grid size-11 shrink-0 place-items-center rounded-md border border-line-strong ${fav ? "text-accent-ink" : "text-ink-2"} hover:bg-surface-2`}
					>
						<StarIcon filled={fav} size={22} />
					</button>
				</div>
				{directions.length > 1 && (
					<div className="mt-4">
						<Tabs
							label="Yön"
							idBase="yon"
							panel={false}
							stretch
							items={directions.map((d) => ({ id: String(d.id), label: `${destination(d)} yönü` }))}
							value={String(l.id)}
							onChange={(next) => navigate(`/hat/${next}${location.search}`, { replace: true })}
						/>
					</div>
				)}
				<div className="mt-4">
					<NextDeparture dir={dir} when={when} isToday={isToday} />
				</div>
			</Card>

			<Card title="Sefer saatleri" id="saatler">
				<Tabs label="Gün" idBase="gun" items={DAYS} value={activeDay} onChange={(d) => setDay(d === clock.dayType ? null : d)} />
				<TabPanel idBase="gun" value={activeDay} className="mt-4">
					<TimeGrid dir={dir} when={when} isToday={isToday} />
				</TabPanel>
			</Card>

			<Card title="Güzergâh" id="guzergah">
				{l.landmarks.length > 0 && <p className="mb-3 text-ink-2">Önemli noktalar: {l.landmarks.map(titleCaseTr).join(", ")}</p>}
				<RouteStrip stops={l.stops} />
			</Card>

			{l.shape?.length > 0 && (
				<Card title="Harita" id="harita">
					<Suspense fallback={<Skeleton className="h-72 w-full" />}>
						<LineMap shape={l.shape} stops={l.stops} />
					</Suspense>
				</Card>
			)}

			<Card title="Ücret" id="ucret">
				<dl className="grid grid-cols-2 gap-3">
					{[
						["Tam", l.fare.tam],
						["Öğrenci", l.fare.indirimli],
					].map(([label, value]) => (
						<div key={label} className="rounded-md bg-surface-2 px-4 py-3">
							<dt className="text-sm text-ink-2">{label}</dt>
							<dd className="text-xl font-bold tabular-nums">{tl(value)}</dd>
						</div>
					))}
				</dl>
				{l.fare.source === "genel_tarife" && <p className="mt-3 text-sm text-ink-2">Bu hat için ücret yayımlanmamış; genel tarife gösteriliyor.</p>}
				<div className="mt-4 flex flex-wrap gap-3">
					<Link href={`/ucret?hat=${l.id}`} className="btn btn-primary">
						Aktarmalı ücreti hesaplayın
					</Link>
					{l.pdfUrl && (
						<a href={l.pdfUrl} target="_blank" rel="noopener" className="btn btn-secondary">
							<DocumentIcon size={18} />
							Sefer saatleri (PDF)
						</a>
					)}
				</div>
			</Card>
		</div>
	);
}

function DetailSkeleton() {
	return (
		<div className="space-y-5" aria-busy="true" aria-label="Hat yükleniyor">
			<Skeleton className="h-56 w-full" />
			<Skeleton className="h-48 w-full" />
		</div>
	);
}
