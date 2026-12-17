import { useEffect, useMemo, useState } from "react";
import { api } from "./api.js";
import { istanbulClock, nextForAll } from "../worker/time.js";

const money = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const tl = (n) => `${money.format(n)} TL`;

export const DAYS = [
	{ id: "hafta_ici", label: "Hafta içi" },
	{ id: "cumartesi", label: "Cumartesi" },
	{ id: "pazar", label: "Pazar" },
];

/** Promise'i state'e bağlar; deps değişince yeniden çalışır. */
export function useAsync(fn, deps) {
	const [state, setState] = useState({ loading: true, data: null, error: null });
	useEffect(() => {
		let alive = true;
		setState((s) => ({ ...s, loading: true, error: null }));
		fn().then(
			(data) => alive && setState({ loading: false, data, error: null }),
			(error) => alive && setState({ loading: false, data: null, error }),
		);
		return () => {
			alive = false;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, deps);
	return state;
}

// ---- Sık kullanılanlar (yalnızca bu cihazda, localStorage) ----------------
const FAV_KEY = "favoriler";
const read = () => {
	try {
		return JSON.parse(localStorage.getItem(FAV_KEY)) ?? [];
	} catch {
		return [];
	}
};

export function useFavorites() {
	const [favs, setFavs] = useState(read);
	useEffect(() => {
		const sync = () => setFavs(read());
		window.addEventListener("storage", sync);
		return () => window.removeEventListener("storage", sync);
	}, []);
	const toggle = (line) => {
		const next = favs.some((f) => f.id === line.id)
			? favs.filter((f) => f.id !== line.id)
			: [{ id: line.id, code: line.code, name: line.name, category: line.category, isNight: line.isNight }, ...favs].slice(0, 12);
		localStorage.setItem(FAV_KEY, JSON.stringify(next));
		setFavs(next);
	};
	return { favs, isFav: (id) => favs.some((f) => f.id === id), toggle };
}


/**
 * İstanbul saati, her dakika başında güncellenir. Sunucuya istek atmaz: "sıradaki sefer" gibi değerler
 * bir kez alınmış veriden yeniden hesaplanır. Sekme arka plandan dönünce de hemen tazelenir.
 */
export function useClock() {
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		let timer;
		const schedule = () => {
			timer = setTimeout(() => {
				setNow(Date.now());
				schedule();
			}, 60_000 - (Date.now() % 60_000) + 50);
		};
		const onVisible = () => {
			if (document.visibilityState !== "visible") return;
			clearTimeout(timer);
			setNow(Date.now());
			schedule();
		};
		schedule();
		document.addEventListener("visibilitychange", onVisible);
		return () => {
			clearTimeout(timer);
			document.removeEventListener("visibilitychange", onVisible);
		};
	}, []);
	const minute = Math.floor(now / 60_000);
	// eslint-disable-next-line react-hooks/exhaustive-deps
	return useMemo(() => istanbulClock(new Date(now)), [minute]);
}

/** Tüm hatların sefer tablosu: sayfa açılışında bir kez (ETag ile doğrulanır, değişmediyse 304). enabled = false ise istenmez. */
export function useTimetable(enabled = true) {
	return useAsync(() => (enabled ? api.timetable() : Promise.resolve(null)), [enabled]);
}

/** Tüm hatların sıradaki seferi (hat ID'si → sefer); tablo gelene kadar null. Dakika başında tarayıcıda yeniden hesaplanır. */
export function useNextAll(enabled = true) {
	const clock = useClock();
	const timetable = useTimetable(enabled);
	return useMemo(() => (timetable.data ? nextForAll(timetable.data.lines, clock) : null), [timetable.data, clock]);
}

/**
 * Arama motorları için sayfanın asıl adresi: hangi alan adından açılırsa açılsın production alan adı (sorgu dizesi hariç).
 * workers.dev ve www aynı içeriği sunar; Google bunları tek adres sayar.
 */
export function setCanonical(path) {
	const href = `${import.meta.env.VITE_SITE_URL}${path}`;
	for (const [selector, attr] of [
		['link[rel="canonical"]', "href"],
		['meta[property="og:url"]', "content"],
	]) {
		document.querySelector(selector)?.setAttribute(attr, href);
	}
}

/** Seçilen gün URL'de (?gun=) tutulur, bağlantı paylaşılabilir; null = bugün. */
export function useDayParam() {
	const [day, setDay] = useState(() => {
		const g = new URLSearchParams(location.search).get("gun");
		return DAYS.some((d) => d.id === g) ? g : null;
	});
	const pick = (d) => {
		setDay(d);
		const url = new URL(location.href);
		d ? url.searchParams.set("gun", d) : url.searchParams.delete("gun");
		history.replaceState(history.state, "", url);
	};
	return [day, pick];
}

/** CSS medya sorgusunu izler (ör. masaüstü düzeni). */
export function useMediaQuery(query) {
	const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
	useEffect(() => {
		const mq = window.matchMedia(query);
		const sync = () => setMatches(mq.matches);
		mq.addEventListener("change", sync);
		return () => mq.removeEventListener("change", sync);
	}, [query]);
	return matches;
}

const longDateFmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeZone: "Europe/Istanbul" });
/** "16 Aralık 2026" */
export const longDate = (iso) => longDateFmt.format(new Date(iso));
