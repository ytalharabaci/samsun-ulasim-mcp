import { useEffect } from "react";
import { Link } from "wouter";
import { api } from "../api.js";
import { HomeHero } from "../components/home/HomeHero.jsx";
import { ModePhotos } from "../components/home/ModePhotos.jsx";
import { AnnouncementCard } from "../components/content/AnnouncementCard.jsx";
import { InstallCard } from "../components/InstallCard.jsx";
import { ErrorNotice } from "../components/ui/EmptyState.jsx";
import { LineBadge } from "../components/ui/LineBadge.jsx";
import { LineRow } from "../components/ui/LineRow.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { groupNext, lineTitle, nextText, TRAM_GROUP } from "../lines.js";
import { useAsync, useClock, useFavorites, useNextAll } from "../lib.js";
import { tramNow } from "../now.js";
import { headwayText } from "../tram.js";

/** Ana sayfa: arama, sık arananlar, ulaşım seçenekleri kartları, tramvayın şu anki sıklığı, favoriler ve son duyurular. */
export default function Home() {
	useEffect(() => {
		document.title = "Samsun Ulaşım · Otobüs ve tramvay sefer saatleri";
	}, []);

	return (
		<>
			<HomeHero />
			<div className="mx-auto grid max-w-page gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:gap-10 lg:px-6 lg:py-10">
				<div className="space-y-8">
					<TramNowStrip />
					<InstallCard />
					<ModePhotos />
					<FavoriteLines />
				</div>
				<LatestAnnouncements />
			</div>
		</>
	);
}

function TramNowStrip() {
	// Sıklık tablosu bir kez alınır; "şu an" her dakika tarayıcıda hesaplanır.
	const clock = useClock();
	const info = useAsync(() => api.tramInfo(), []);
	if (info.error) return null;
	const now = info.data ? tramNow(info.data.headways, clock) : null;
	const h = now?.headway;
	const text = h ? headwayText(h) : null;
	return (
		<Link
			href="/tramvay"
			className="flex min-h-16 items-center gap-4 rounded-lg border border-accent/50 bg-accent-soft px-4 py-3 text-ink no-underline transition-colors hover:border-accent"
		>
			<LineBadge item={TRAM_GROUP} />
			{!now ? (
				<Skeleton className="h-6 w-56" />
			) : (
				<span className="min-w-0">
					<span className="block font-bold">{text ? `Tramvay şu an ${text}` : "Tramvay şu an çalışmıyor"}</span>
					<span className="block text-sm text-ink-2">
						{text ? `Saat ${now.when.time} itibarıyla` : h?.firstAt ? `İlk sefer ${h.firstAt}` : "Sefer sıklığını görün"}
					</span>
				</span>
			)}
		</Link>
	);
}

function FavoriteLines() {
	const { favs } = useFavorites();
	const next = useNextAll(favs.length > 0);
	if (!favs.length) return null;

	return (
		<section aria-labelledby="fav-baslik">
			<div className="mb-3 flex items-baseline justify-between gap-3">
				<h2 id="fav-baslik" className="text-xl font-bold">
					Favori hatlarınız
				</h2>
				<Link href="/favoriler" className="link text-sm font-semibold">
					Tümünü görün
				</Link>
			</div>
			<ul className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2">
				{favs.slice(0, 4).map((f) => {
					const item = { ...f, mode: "otobus", isNight: f.isNight ?? f.category === "gece", title: lineTitle(f), ids: [f.id] };
					const n = next ? groupNext(item, next) : undefined;
					return (
						<li key={f.id} className="bg-surface">
							<LineRow item={item} href={`/hat/${f.id}`} status={next ? { text: nextText(n), live: Boolean(n && !n.tomorrow) } : undefined} />
						</li>
					);
				})}
			</ul>
		</section>
	);
}

function LatestAnnouncements() {
	const list = useAsync(() => api.announcements({ limit: 3 }), []);
	return (
		<section aria-labelledby="duyuru-baslik">
			<div className="mb-3 flex items-baseline justify-between gap-3">
				<h2 id="duyuru-baslik" className="text-xl font-bold">
					Son duyurular
				</h2>
				<Link href="/duyurular" className="link text-sm font-semibold">
					Tüm duyurular
				</Link>
			</div>
			{list.error && <ErrorNotice error={list.error} />}
			{!list.data && !list.error && (
				<div className="grid gap-4">
					<Skeleton className="h-56 w-full" />
					<Skeleton className="h-56 w-full" />
				</div>
			)}
			{list.data &&
				(list.data.results.length === 0 ? (
					<p className="rounded-lg border border-line bg-surface p-4 text-ink-2">Şu an yayında duyuru yok.</p>
				) : (
					<ul className="grid gap-3">
						{list.data.results.map((a, i) => (
							<li key={a.id}>
								<AnnouncementCard item={a} compact={i > 0} />
							</li>
						))}
					</ul>
				))}
		</section>
	);
}
