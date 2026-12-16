import { useDeferredValue, useMemo, useState } from "react";
import { Link } from "wouter";
import { api } from "../api.js";
import { ErrorNotice, LineBadge, LineRow, SearchIcon } from "../components.jsx";
import { routeName, useAsync, useFavorites } from "../lib.js";

const MATCH = { code: null, code_prefix: null, name: null, landmark: "Güzergâhta", stop: "Durak" };
const GROUPS = [
	["normal", "Şehir hatları"],
	["ring", "Ring hatları"],
	["ekspres", "Ekspres hatlar"],
	["gece", "Gece hatları"],
	["ozel", "Özel hatlar"],
];

export default function Home() {
	const [q, setQ] = useState("");
	const query = useDeferredValue(q.trim());
	const { favs } = useFavorites();

	const all = useAsync(() => api.lines(), []);
	const found = useAsync(() => (query ? api.lines(query) : Promise.resolve(null)), [query]);

	const groups = useMemo(() => {
		const lines = all.data?.results ?? [];
		return GROUPS.map(([cat, label]) => [label, lines.filter((l) => l.category === cat)]).filter(([, ls]) => ls.length);
	}, [all.data]);

	return (
		<>
			<section className="section" aria-labelledby="ara">
				<h1 id="ara">Hangi hatla gideceksin?</h1>
				<div className="search">
					<SearchIcon />
					<label htmlFor="q" className="sr-only">
						Hat, durak ya da yer ara
					</label>
					<input
						id="q"
						type="search"
						inputMode="search"
						autoComplete="off"
						enterKeyHint="search"
						placeholder="R4, Atakent, OMÜ…"
						value={q}
						onChange={(e) => setQ(e.target.value)}
					/>
				</div>
			</section>

			{query ? (
				<section className="section" aria-live="polite">
					{found.error && <ErrorNotice error={found.error} />}
					{found.data && !found.data.results.length && <p className="notice">“{query}” için hat bulunamadı. Hat kodunu (R4, 12) ya da bir durak adını deneyin.</p>}
					{found.data?.results.length > 0 && (
						<ul className="list">
							{found.data.results.map((l) => (
								<li key={l.id}>
									<LineRow line={l} sub={l.matchedStop ? `${MATCH[l.match]}: ${l.matchedStop.name}` : MATCH[l.match] && `${MATCH[l.match]}: ${query}`} />
								</li>
							))}
						</ul>
					)}
				</section>
			) : (
				<>
					{favs.length > 0 && (
						<section className="section" aria-labelledby="favs">
							<h2 id="favs">Sık kullandıkların</h2>
							<div className="chips">
								{favs.map((l) => (
									<Link key={l.id} href={`/hat/${l.id}`} className="chip">
										<LineBadge line={l} />
										<span>{routeName(l).split(" - ")[0]}</span>
									</Link>
								))}
							</div>
						</section>
					)}

					<TramNow />

					{all.error && <ErrorNotice error={all.error} />}
					{groups.map(([label, lines]) => (
						<section className="section" key={label} aria-label={label}>
							<h2>{label}</h2>
							<ul className="list">
								{lines.map((l) => (
									<li key={l.id}>
										<LineRow line={l} />
									</li>
								))}
							</ul>
						</section>
					))}
				</>
			)}
		</>
	);
}

/** Tramvay: saat listesi yok, şu anki sefer sıklığı */
function TramNow() {
	const { data } = useAsync(() => api.tram(), []);
	if (!data) return null;
	const h = data.headway;
	const mins = h.running ? h.segments.map((s) => s.minutes) : [];
	const fastest = Math.min(...mins);
	const slowest = Math.max(...mins);
	return (
		<section className="section" aria-labelledby="tram">
			<h2 id="tram">Tramvay</h2>
			<div className="row" style={{ padding: 0 }}>
				<span className="badge" data-cat="tramvay" aria-hidden="true">
					T
				</span>
				<span className="row-body">
					<span className="row-title">{h.running ? (fastest === slowest ? `Şu an ${fastest} dakikada bir` : `Şu an ${fastest}–${slowest} dakikada bir`) : "Şu an sefer yok"}</span>
					<span className="row-sub">{h.running ? `${h.from}–${h.to} arası sefer sıklığı. Tramvay için saat listesi yayımlanmıyor.` : `İlk sefer ${h.firstAt}`}</span>
				</span>
			</div>
		</section>
	);
}
