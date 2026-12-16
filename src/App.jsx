import { lazy, Suspense, useEffect } from "react";
import { Link, Route, Switch, useLocation, useRoute } from "wouter";
import { Footer } from "./components/ui/Footer.jsx";
import { Header } from "./components/ui/Header.jsx";
import { PageHeader } from "./components/ui/PageHeader.jsx";
import { TabBar } from "./components/ui/TabBar.jsx";
import Browse from "./pages/Browse.jsx";
import FareCalc from "./pages/FareCalc.jsx";
import Favorites from "./pages/Favorites.jsx";

// Yönetim paneli ayrı bir chunk: halka açık bundle panel kodunu taşımaz.
const AdminApp = lazy(() => import("./admin/AdminApp.jsx"));

export default function App() {
	return (
		<Switch>
			<Route path="/admin" nest>
				<Suspense fallback={<p className="p-6 text-ink-2">Panel yükleniyor…</p>}>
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
	const [isHome] = useRoute("/");
	const [isLine, lineParams] = useRoute("/hat/:id");
	const [isTram] = useRoute("/tramvay");

	useEffect(() => {
		window.scrollTo(0, 0);
	}, [path]);

	return (
		// Mobilde alt sekme çubuğu kadar boşluk
		<div className="flex min-h-dvh flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] sm:pb-0">
			<a
				href="#icerik"
				className="absolute -top-20 left-2 z-50 rounded-md bg-brand px-3 py-2 font-semibold text-on-brand no-underline focus:top-2"
			>
				İçeriğe geçin
			</a>
			<Header path={path} />

			<main id="icerik" tabIndex={-1} className="flex-1 focus:outline-none">
				{/* Liste ve detay aynı bileşende: masaüstünde hat değişince liste (arama, filtre) korunur */}
				{isHome || isLine || isTram ? (
					<Browse lineId={isLine ? Number(lineParams.id) : null} tram={isTram} />
				) : (
					<Switch>
						<Route path="/ucret" component={FareCalc} />
						<Route path="/favoriler" component={Favorites} />
						<Route>
							<NotFound />
						</Route>
					</Switch>
				)}
			</main>

			<Footer />
			<TabBar path={path} />
		</div>
	);
}

function NotFound() {
	useEffect(() => {
		document.title = "Sayfa bulunamadı · Samsun Ulaşım";
	}, []);
	return (
		<>
			<PageHeader title="Sayfa bulunamadı" />
			<div className="mx-auto max-w-page px-4 py-8 lg:px-6">
				<p className="text-ink-2">
					Aradığınız sayfa yok ya da taşınmış.{" "}
					<Link href="/" className="link">
						Hat listesine dönün
					</Link>
					.
				</p>
			</div>
		</>
	);
}
