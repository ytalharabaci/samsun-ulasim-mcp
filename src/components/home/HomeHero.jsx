import { useDeferredValue, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { api } from "../../api.js";
import { popularGroups } from "../../home.js";
import { groupDirections, TRAM_GROUP } from "../../lines.js";
import { useAsync } from "../../lib.js";
import { SearchIcon } from "../ui/icons.jsx";
import { LineBadge } from "../ui/LineBadge.jsx";
import { LineRow } from "../ui/LineRow.jsx";

/** Ana sayfa kahramanı: büyük arama, yazarken ilk 5 hat, sık aranan hatlar. */
export function HomeHero() {
	const [, navigate] = useLocation();
	const [q, setQ] = useState("");
	const query = useDeferredValue(q.trim());
	const all = useAsync(() => api.lines(), []);
	const found = useAsync(() => (query ? api.lines(query) : Promise.resolve(null)), [query]);

	const popular = useMemo(() => (all.data ? popularGroups(groupDirections(all.data.results)) : []), [all.data]);
	const suggestions = useMemo(() => (found.data ? groupDirections(found.data.results).slice(0, 5) : []), [found.data]);

	const submit = (e) => {
		e.preventDefault();
		navigate(query ? `/hatlar?q=${encodeURIComponent(query)}` : "/hatlar");
	};

	return (
		<section aria-labelledby="hero-baslik" className="relative overflow-hidden bg-band text-band-ink">
			<RouteMotif />
			<div className="relative mx-auto max-w-page px-4 pt-8 pb-10 sm:pt-12 sm:pb-14 lg:px-6">
				<h1 id="hero-baslik" className="max-w-xl text-3xl leading-tight font-bold text-balance sm:text-[2.75rem]">
					Nereye gitmek istiyorsunuz?
				</h1>
				<p className="mt-3 max-w-xl text-band-muted sm:text-lg">Hat kodu, durak ya da semt yazın; sefer saatlerini ve ücreti görün.</p>

				<form role="search" onSubmit={submit} className="mt-6 max-w-2xl">
					<label htmlFor="ana-ara" className="sr-only">
						Hat, durak veya semt arayın
					</label>
					<div className="flex gap-2">
						<div className="relative flex-1">
							<SearchIcon size={22} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
							<input
								id="ana-ara"
								type="search"
								inputMode="search"
								autoComplete="off"
								enterKeyHint="search"
								spellCheck={false}
								placeholder="Örneğin R4, Atakent, Üniversite…"
								value={q}
								onChange={(e) => setQ(e.target.value)}
								aria-describedby="ana-ara-sonuc"
								className="input h-14 rounded-lg border-transparent pl-12 text-lg shadow-md"
							/>
						</div>
						<button type="submit" className="btn h-14 rounded-lg bg-accent px-5 font-bold text-on-accent hover:brightness-95">
							Ara
						</button>
					</div>

					<div id="ana-ara-sonuc" aria-live="polite">
						{query && suggestions.length > 0 && (
							<ul className="mt-2 overflow-hidden rounded-lg border border-line bg-surface text-ink shadow-md">
								{suggestions.map((g) => (
									<li key={g.key} className="border-b border-line last:border-0">
										<LineRow item={g} href={`/hat/${g.ids[0]}`} />
									</li>
								))}
							</ul>
						)}
						{query && found.data && suggestions.length === 0 && <p className="mt-3 text-band-muted">“{query}” için sonuç yok. Hat kodunu ya da bir durak adını deneyin.</p>}
					</div>
				</form>

				<div className="mt-6 flex flex-wrap items-center gap-2">
					<span className="mr-1 text-sm text-band-muted">Sık arananlar:</span>
					{popular.map((g) => (
						<Chip key={g.key} href={`/hat/${g.ids[0]}`} item={g} label={`${g.code} hattı`} />
					))}
					<Chip href="/tramvay" item={TRAM_GROUP} label="Tramvay" />
				</div>
			</div>
		</section>
	);
}

function Chip({ href, item, label }) {
	return (
		<Link
			href={href}
			className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/10 py-1 pr-4 pl-1 font-semibold text-band-ink no-underline ring-1 ring-white/25 transition-colors hover:bg-white/20"
		>
			<span className="[&>span]:h-8 [&>span]:min-w-10 [&>span]:rounded-full [&>span]:text-sm">
				<LineBadge item={item} />
			</span>
			{label}
		</Link>
	);
}

/** Logodaki güzergâh şeridinin büyütülmüş hali; yalnızca süs. */
function RouteMotif() {
	return (
		<svg aria-hidden="true" viewBox="0 0 400 300" className="pointer-events-none absolute -right-16 bottom-0 hidden h-full w-auto opacity-90 lg:block" fill="none">
			<path d="M80 300V170a70 70 0 0 1 70-70h260" stroke="rgb(255 255 255 / 0.12)" strokeWidth="28" strokeLinecap="round" />
			<path d="M160 300v-60a40 40 0 0 1 40-40h210" stroke="rgb(255 255 255 / 0.07)" strokeWidth="14" strokeLinecap="round" />
			<circle cx="150" cy="100" r="20" fill="var(--accent)" />
			<circle cx="150" cy="100" r="8" fill="var(--band)" />
		</svg>
	);
}

