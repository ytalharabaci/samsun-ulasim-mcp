import { useEffect } from "react";
import { Link, Route, Switch, useLocation } from "wouter";
import { useAsync } from "../lib.js";
import "./admin.css";
import { adminApi } from "./api.js";
import Analytics from "./pages/Analytics.jsx";
import LineEdit from "./pages/LineEdit.jsx";
import Lines from "./pages/Lines.jsx";
import Overview from "./pages/Overview.jsx";
import Tariffs from "./pages/Tariffs.jsx";
import TramStations from "./pages/TramStations.jsx";
import { Loading } from "./ui.jsx";

const NAV = [
	{ href: "/", label: "Durum" },
	{ href: "/hatlar", label: "Hatlar" },
	{ href: "/tarife", label: "Tarife" },
	{ href: "/tramvay", label: "Tramvay" },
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
		<div className="adm">
			<a href="#adm-main" className="skip">
				İçeriğe geç
			</a>
			<header className="adm-bar">
				<Link href="~/" className="brand">
					Samsun <span>Ulaşım</span>
				</Link>
				<span className="adm-tag">Yönetim</span>
				{me.data && (
					<span className="adm-user">
						<span translate="no">{me.data.email}</span>
						<a href="/cdn-cgi/access/logout">Çıkış</a>
					</span>
				)}
			</header>

			{me.loading && <Loading />}
			{me.error && <AccessProblem error={me.error} />}
			{me.data && (
				<div className="adm-layout">
					<nav className="adm-nav" aria-label="Yönetim menüsü">
						{NAV.map(({ href, label }) => {
							const active = href === "/" ? path === "/" : path.startsWith(href);
							return (
								<Link key={href} href={href} aria-current={active ? "page" : undefined}>
									{label}
								</Link>
							);
						})}
					</nav>
					<main id="adm-main" tabIndex={-1} className="adm-main">
						<Switch>
							<Route path="/" component={Overview} />
							<Route path="/hatlar" component={Lines} />
							<Route path="/hatlar/:id">{(p) => <LineEdit id={p.id} />}</Route>
							<Route path="/tarife" component={Tariffs} />
							<Route path="/tramvay" component={TramStations} />
							<Route path="/analitik" component={Analytics} />
							<Route>
								<p className="notice">
									Bu panel sayfası yok. <Link href="/">Duruma dön</Link>
								</p>
							</Route>
						</Switch>
					</main>
				</div>
			)}
		</div>
	);
}

function AccessProblem({ error }) {
	const denied = error.status === 401 || error.status === 403;
	return (
		<main id="adm-main" tabIndex={-1} className="adm-main">
			<h1>{denied ? "Bu sayfaya erişimin yok" : "Panel açılamadı"}</h1>
			<p className="notice error">
				{denied
					? "Yönetim paneli Cloudflare Access ile korunuyor. Yetkili hesapla giriş yapıp sayfayı yenile."
					: `${error.message}. Sayfayı yenilemeyi dene.`}
			</p>
			<p>
				<Link href="~/">Halka açık sayfaya dön</Link>
			</p>
		</main>
	);
}
