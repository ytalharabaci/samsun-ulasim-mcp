import { useEffect, useState } from "react";

const money = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const tl = (n) => `${money.format(n)} TL`;

export const DAYS = [
	{ id: "hafta_ici", label: "Hafta içi" },
	{ id: "cumartesi", label: "Cumartesi" },
	{ id: "pazar", label: "Pazar" },
];

export const CATEGORY_LABEL = { normal: "Şehir hattı", ring: "Ring hattı", gece: "Gece hattı", ekspres: "Ekspres hat", ozel: "Özel hat" };

/** "35 dk", "1 sa 20 dk" */
export function inText(min) {
	if (min <= 0) return "şimdi";
	if (min < 60) return `${min} dk`;
	const h = Math.floor(min / 60);
	const m = min % 60;
	return m ? `${h} sa ${m} dk` : `${h} sa`;
}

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
			: [{ id: line.id, code: line.code, name: line.name, category: line.category }, ...favs].slice(0, 8);
		localStorage.setItem(FAV_KEY, JSON.stringify(next));
		setFavs(next);
	};
	return { favs, isFav: (id) => favs.some((f) => f.id === id), toggle };
}

/** "R4 BARUTHANE - KALKANCA" → başlıktan kodu çıkarır (rozet zaten gösteriyor) */
export const routeName = (line) => (line.code && line.name.startsWith(line.code) ? line.name.slice(line.code.length).trim() : line.name).replace(/^gece\s+\S+\s+/i, "");
