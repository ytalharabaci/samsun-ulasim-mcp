import { lazy, Suspense, useEffect } from "react";
import { Link, Route, Switch, useLocation } from "wouter";
import FareCalc from "./pages/FareCalc.jsx";
import Home from "./pages/Home.jsx";
import Line from "./pages/Line.jsx";

// Yönetim paneli ayrı bir chunk: halka açık bundle panel kodunu taşımaz.
const AdminApp = lazy(() => import("./admin/AdminApp.jsx"));

const TITLES = { "/": "Samsun Ulaşım", "/ucret": "Ücret hesapla · Samsun Ulaşım" };

export default function App() {
	return (
		<Switch>
			<Route path="/admin" nest>
				<Suspense fallback={<p className="notice">Panel yükleniyor…</p>}>
					<AdminApp />
				</Suspense>
			</Route>
			<Route>
				<PublicApp />
			</Route>
		</Switch>
	);
}

function PublicApp() {
	const [path] = useLocation();

	useEffect(() => {
		window.scrollTo(0, 0);
		if (TITLES[path]) document.title = TITLES[path];
	}, [path]);

	return (
		<div className="app">
			<a href="#icerik" className="skip">
				İçeriğe geç
			</a>
			<header className="topbar">
				<Link href="/" className="brand">
					Samsun <span>Ulaşım</span>
				</Link>
				<nav className="topnav" aria-label="Ana menü">
					<Link href="/" aria-current={path === "/" || path.startsWith("/hat") ? "page" : undefined}>
						Hatlar
					</Link>
					<Link href="/ucret" aria-current={path === "/ucret" ? "page" : undefined}>
						Ücret
					</Link>
				</nav>
			</header>

			<main id="icerik" tabIndex={-1}>
				<Switch>
					<Route path="/" component={Home} />
					<Route path="/hat/:id">{(p) => <Line id={p.id} />}</Route>
					<Route path="/ucret" component={FareCalc} />
					<Route>
						<p className="notice">
							Bu sayfa yok. <Link href="/">Hatlara dön</Link>
						</p>
					</Route>
				</Switch>
			</main>

			<footer className="footer">Resmi uygulama değildir. Kamuya açık sefer ve ücret bilgilerinden derlenmiştir.</footer>
		</div>
	);
}
