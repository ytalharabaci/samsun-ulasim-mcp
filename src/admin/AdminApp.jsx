import { useEffect } from "react";
import { Link, Route, Switch, useLocation } from "wouter";
import { LogoMark } from "../components/ui/Logo.jsx";
import { useAsync } from "../lib.js";
import { adminApi } from "./api.js";
import Airport from "./pages/Airport.jsx";
import Analytics from "./pages/Analytics.jsx";
import Announcements from "./pages/Announcements.jsx";
import Faq from "./pages/Faq.jsx";
import LineEdit from "./pages/LineEdit.jsx";
import Lines from "./pages/Lines.jsx";
import Overview from "./pages/Overview.jsx";
import Stops from "./pages/Stops.jsx";
import Tariffs from "./pages/Tariffs.jsx";
import TramStations from "./pages/TramStations.jsx";
import { Loading, Notice } from "./ui.jsx";

const NAV = [
	{ href: "/", label: "Durum" },
	{ href: "/hatlar", label: "Hatlar" },
	{ href: "/duraklar", label: "Duraklar" },
	{ href: "/tarife", label: "Tarife" },
	{ href: "/tramvay", label: "Tramvay" },
	{ href: "/havalimani", label: "Havalimanı" },
	{ href: "/duyurular", label: "Duyurular" },
	{ href: "/sss", label: "SSS" },
	{ href: "/analitik", label: "Analitik" },
];

export default function AdminApp() {
	const [path] = useLocation();
	const me = useAsync(() => adminApi.me(), []);

	useEffect(() => {
		document.title = "Yönetim · Samsun Ulaşım";
	}, []);

	useEffect(() => {
		window.scrollTo(0, 0);
	}, [path]);

	return (
		<div className="min-h-dvh pb-[calc(2rem+env(safe-area-inset-bottom))]">
			<a href="#adm-main" className="absolute -top-20 left-2 z-50 rounded-md bg-brand px-3 py-2 font-semibold text-on-brand no-underline focus:top-2">
				İçeriğe geçin
			</a>
			<header className="border-b border-line bg-surface">
				<div className="h-1 bg-brand" aria-hidden="true" />
				<div className="mx-auto flex min-h-14 max-w-page flex-wrap items-center gap-3 px-4 py-2 lg:px-6">
					<Link href="~/" className="flex items-center gap-2.5 font-bold text-ink no-underline">
						<LogoMark size={28} />
						Samsun Ulaşım
					</Link>
					<span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-sm font-bold text-link">Yönetim</span>
					{me.data && (
						<span className="ml-auto flex min-w-0 items-center gap-3 text-sm text-muted">
							<span translate="no" className="truncate">
								{me.data.email}
							</span>
							<a href="/cdn-cgi/access/logout" className="link">
								Çıkış
							</a>
						</span>
					)}
				</div>
			</header>

			<div className="mx-auto max-w-page px-4 lg:px-6">
				{me.loading && <Loading />}
				{me.error && <AccessProblem error={me.error} />}
				{me.data && (
					<div className="grid gap-4 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-10 lg:pt-6">
						<nav aria-label="Yönetim menüsü" className="flex gap-1 overflow-x-auto overscroll-x-contain border-b border-line py-2 lg:sticky lg:top-4 lg:flex-col lg:self-start lg:border-0 lg:py-0">
							{NAV.map(({ href, label }) => {
								const active = href === "/" ? path === "/" : path.startsWith(href);
								return (
									<Link
										key={href}
										href={href}
										aria-current={active ? "page" : undefined}
										className={`flex min-h-11 flex-none items-center rounded-md px-3.5 font-semibold no-underline ${
											active ? "bg-brand text-on-brand" : "text-ink-2 hover:bg-brand-soft hover:text-ink"
										}`}
									>
										{label}
									</Link>
								);
							})}
						</nav>
						<main id="adm-main" tabIndex={-1} className="flex min-w-0 flex-col gap-7 pt-2 focus:outline-none">
							<Switch>
								<Route path="/" component={Overview} />
								<Route path="/hatlar" component={Lines} />
								<Route path="/hatlar/:id">{(p) => <LineEdit id={p.id} />}</Route>
								<Route path="/duraklar" component={Stops} />
								<Route path="/tarife" component={Tariffs} />
								<Route path="/havalimani" component={Airport} />
								<Route path="/tramvay" component={TramStations} />
								<Route path="/duyurular" component={Announcements} />
								<Route path="/sss" component={Faq} />
								<Route path="/analitik" component={Analytics} />
								<Route>
									<Notice>
										Bu panel sayfası yok.{" "}
										<Link href="/" className="link">
											Duruma dönün
										</Link>
									</Notice>
								</Route>
							</Switch>
						</main>
					</div>
				)}
			</div>
		</div>
	);
}

function AccessProblem({ error }) {
	const denied = error.status === 401 || error.status === 403;
	return (
		<main id="adm-main" tabIndex={-1} className="space-y-4 py-8 focus:outline-none">
			<h1 className="text-2xl font-bold">{denied ? "Bu sayfaya erişiminiz yok" : "Panel açılamadı"}</h1>
			<Notice tone="error">
				{denied
					? "Yönetim paneli Cloudflare Access ile korunuyor. Yetkili hesapla giriş yapıp sayfayı yenileyin."
					: `${error.message}. Sayfayı yenilemeyi deneyin.`}
			</Notice>
			<p>
				<Link href="~/" className="link">
					Halka açık sayfaya dönün
				</Link>
			</p>
		</main>
	);
}
