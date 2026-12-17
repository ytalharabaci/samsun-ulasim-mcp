import { useEffect } from "react";
import { Link } from "wouter";
import { api } from "../api.js";
import { HomeHero } from "../components/home/HomeHero.jsx";
import { ModePhotos } from "../components/home/ModePhotos.jsx";
import { AnnouncementCard } from "../components/content/AnnouncementCard.jsx";
import { InstallCard } from "../components/InstallCard.jsx";
import { ErrorNotice } from "../components/ui/EmptyState.jsx";
import { CableCarIcon, MegaphoneIcon, RouteIcon, StarIcon, TicketIcon, TramIcon } from "../components/ui/icons.jsx";
import { LineBadge } from "../components/ui/LineBadge.jsx";
import { LineRow } from "../components/ui/LineRow.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { groupNext, lineTitle, nextText, TRAM_GROUP } from "../lines.js";
import { useAsync, useFavorites, useMinuteTick } from "../lib.js";
import { headwayText } from "../tram.js";

const QUICK = [
	{ href: "/hatlar", label: "Hatlar", text: "Sefer saatleri ve güzergâhlar", icon: RouteIcon },
	{ href: "/tramvay", label: "Tramvay", text: "Sefer sıklığı ve istasyonlar", icon: TramIcon },
	{ href: "/teleferik", label: "Teleferik", text: "Batıpark – Amisos Tepesi", icon: CableCarIcon },
	{ href: "/ucret", label: "Ücret hesapla", text: "Aktarmalı yolculuk ücreti", icon: TicketIcon },
	{ href: "/favoriler", label: "Favoriler", text: "Bu cihazda kaydettikleriniz", icon: StarIcon },
	{ href: "/duyurular", label: "Duyurular", text: "Hat değişiklikleri ve yenilikler", icon: MegaphoneIcon },
];

/** Ana sayfa: arama, sık arananlar, hızlı erişim, otobüs/tramvay/teleferik kartları, tramvayın şu anki sıklığı, favoriler ve son duyurular. */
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
					<QuickLinks />
					<ModePhotos />
					<FavoriteLines />
				</div>
				<LatestAnnouncements />
			</div>
		</>
	);
}

function TramNowStrip() {
	const tick = useMinuteTick();
	const tram = useAsync(() => api.tram(), [tick]);
	if (tram.error) return null;
	const h = tram.data?.headway;
	const text = h ? headwayText(h) : null;
	return (
		<Link
			href="/tramvay"
			className="flex min-h-16 items-center gap-4 rounded-lg border border-accent/50 bg-accent-soft px-4 py-3 text-ink no-underline transition-colors hover:border-accent"
		>
			<LineBadge item={TRAM_GROUP} />
			{!tram.data ? (
				<Skeleton className="h-6 w-56" />
			) : (
				<span className="min-w-0">
					<span className="block font-bold">{text ? `Tramvay şu an ${text}` : "Tramvay şu an çalışmıyor"}</span>
					<span className="block text-sm text-ink-2">
						{text ? `Saat ${tram.data.when.time} itibarıyla` : h?.firstAt ? `İlk sefer ${h.firstAt}` : "Sefer sıklığını görün"}
					</span>
				</span>
			)}
		</Link>
	);
}

function QuickLinks() {
	return (
		<section aria-labelledby="hizli-baslik">
			<h2 id="hizli-baslik" className="mb-3 text-xl font-bold">
				Hızlı erişim
			</h2>
			<ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
				{QUICK.map(({ href, label, text, icon: Icon }) => (
					<li key={href}>
						<Link
							href={href}
							className="flex h-full min-h-24 flex-col gap-2 rounded-lg border border-line bg-surface p-4 text-ink no-underline transition-colors hover:border-brand hover:bg-brand-soft"
						>
							<Icon size={24} className="text-brand" />
							<span className="font-bold">{label}</span>
							<span className="text-sm text-ink-2">{text}</span>
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}

function FavoriteLines() {
	const { favs } = useFavorites();
	const tick = useMinuteTick();
	const next = useAsync(() => (favs.length ? api.next() : Promise.resolve(null)), [tick, favs.length]);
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
					const n = next.data ? groupNext(item, next.data.next) : undefined;
					return (
						<li key={f.id} className="bg-surface">
							<LineRow item={item} href={`/hat/${f.id}`} status={next.data ? { text: nextText(n), live: Boolean(n && !n.tomorrow) } : undefined} />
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
