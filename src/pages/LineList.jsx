import { useDeferredValue, useMemo, useState } from "react";
import { api } from "../api.js";
import { EmptyState, ErrorNotice } from "../components/ui/EmptyState.jsx";
import { SearchIcon } from "../components/ui/icons.jsx";
import { LineRow } from "../components/ui/LineRow.jsx";
import { SkeletonRows } from "../components/ui/Skeleton.jsx";
import { TabPanel, Tabs } from "../components/ui/Tabs.jsx";
import { categoryFilter, FILTERS, groupDirections, groupNext, nextText, TRAM_GROUP } from "../lines.js";
import { useAsync, useClock, useNextAll } from "../lib.js";
import { tramNow } from "../now.js";
import { headwayText } from "../tram.js";

const MATCH_LABEL = { landmark: "Güzergâhta", stop: "Durak" };

/** Seçili filtre URL'de (?tur=) tutulur; bağlantı paylaşılabilir. */
function useFilter() {
	const [filter, setFilter] = useState(() => {
		const t = new URLSearchParams(location.search).get("tur");
		return FILTERS.some((f) => f.id === t) ? t : "tumu";
	});
	const pick = (id) => {
		setFilter(id);
		if (location.pathname !== "/hatlar") return;
		const url = new URL(location.href);
		id === "tumu" ? url.searchParams.delete("tur") : url.searchParams.set("tur", id);
		history.replaceState(history.state, "", url);
	};
	return [filter, pick];
}

/**
 * Hat listesi: arama, tür filtresi, yönleri birleştirilmiş satırlar ve sıradaki sefer.
 * @param {{ all: { data: any, error: Error | null }, selectedId: number | null, tram: boolean }} props
 */
export default function LineList({ all, selectedId, tram }) {
	// Ana sayfadaki aramadan gelinirse (?q=) arama dolu açılır
	const [q, setQ] = useState(() => new URLSearchParams(location.search).get("q") ?? "");
	const query = useDeferredValue(q.trim());
	const [filter, setFilter] = useFilter();

	// Veri bir kez alınır; "sıradaki sefer" her dakika tarayıcıda yeniden hesaplanır.
	const clock = useClock();
	const next = useNextAll();
	const tramInfo = useAsync(() => api.tramInfo(), []);
	const tramState = tramInfo.data ? tramNow(tramInfo.data.headways, clock) : null;
	const found = useAsync(() => (query ? api.lines(query) : Promise.resolve(null)), [query]);

	const groups = useMemo(() => {
		const source = query ? found.data?.results : all.data?.results;
		if (!source) return null;
		const list = groupDirections(source).map((g) => {
			const hit = query && g.lines.find((l) => l.matchedStop || MATCH_LABEL[l.match]);
			return { ...g, sub: hit ? `${MATCH_LABEL[hit.match] ?? "Durak"}: ${hit.matchedStop?.name ?? query}` : undefined };
		});
		// Tramvay listede tek satır, aramada "tramvay" yazılınca da çıkar
		const withTram = !query || "tramvay".startsWith(query.toLocaleLowerCase("tr-TR")) ? [TRAM_GROUP, ...list] : list;
		return withTram.filter((g) => categoryFilter(g, filter));
	}, [all.data, found.data, query, filter]);

	const tramStatus = () => {
		const h = tramState?.headway;
		if (!h) return undefined;
		const text = headwayText(h);
		if (!text) return { text: h.firstAt ? `İlk sefer ${h.firstAt}` : "Bugün sefer yok" };
		return { text, live: true };
	};
	const busStatus = (g) => {
		if (!next) return undefined;
		const n = groupNext(g, next);
		return { text: nextText(n), live: Boolean(n && !n.tomorrow) };
	};

	const error = query ? found.error : all.error;

	return (
		<div className="space-y-4 lg:sticky lg:top-24">
			<div className="relative">
				<label htmlFor="hat-ara" className="sr-only">
					Hat veya durak arayın
				</label>
				<SearchIcon className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
				<input
					id="hat-ara"
					type="search"
					inputMode="search"
					autoComplete="off"
					enterKeyHint="search"
					spellCheck={false}
					placeholder="Hat veya durak arayın…"
					value={q}
					onChange={(e) => setQ(e.target.value)}
					className="input pl-10"
				/>
			</div>

			<Tabs label="Hat türü" idBase="tur" items={FILTERS} value={filter} onChange={setFilter} stretch />

			<TabPanel idBase="tur" value={filter}>
				{error && <ErrorNotice error={error} />}
				{!groups && !error && (
					<div className="overflow-hidden rounded-lg border border-line bg-surface">
						<SkeletonRows />
					</div>
				)}
				{groups && (
					<>
						<p className="mb-2 text-sm text-muted" aria-live="polite">
							{groups.length ? `${groups.length} hat` : ""}
						</p>
						{groups.length === 0 ? (
							<div className="rounded-lg border border-line bg-surface">
								<EmptyState title={query ? `“${query}” için sonuç yok` : "Bu türde hat yok"}>
									{query ? "Hat kodunu (R4, 12) ya da bir durak adını deneyin." : "Başka bir tür seçin."}
								</EmptyState>
							</div>
						) : (
							<ul className="relative grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:max-h-[calc(100dvh-17rem)] lg:grid-cols-1 lg:overflow-y-auto sm:[&>li:last-child:nth-child(odd)]:col-span-2 lg:[&>li:last-child:nth-child(odd)]:col-span-1">
								{groups.map((g) => (
									<li key={g.key} className="bg-surface [contain-intrinsic-size:auto_4.5rem] [content-visibility:auto]">
										{g.mode === "tramvay" ? (
											<LineRow item={g} href="/tramvay" status={tramStatus()} current={tram} />
										) : (
											<LineRow item={g} href={`/hat/${g.ids[0]}`} status={busStatus(g)} sub={g.sub} current={g.ids.includes(selectedId)} />
										)}
									</li>
								))}
							</ul>
						)}
					</>
				)}
			</TabPanel>
		</div>
	);
}
