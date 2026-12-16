import { useEffect, useState } from "react";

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


/** Dakikada bir artan sayaç: "şu an"a bağlı istekleri (sıradaki sefer) tazelemek için. */
export function useMinuteTick() {
	const [tick, setTick] = useState(0);
	useEffect(() => {
		const t = setInterval(() => setTick((n) => n + 1), 60_000);
		return () => clearInterval(t);
	}, []);
	return tick;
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
