import { useEffect, useMemo } from "react";
import { api } from "../api.js";
import { Card } from "../components/ui/Card.jsx";
import { EmptyState } from "../components/ui/EmptyState.jsx";
import { RouteIcon } from "../components/ui/icons.jsx";
import { PageHeader } from "../components/ui/PageHeader.jsx";
import { lineTitle } from "../lines.js";
import { useAsync, useMediaQuery } from "../lib.js";
import LineDetail from "./LineDetail.jsx";
import LineList from "./LineList.jsx";
import TramDetail from "./TramDetail.jsx";

/**
 * Hatlar: mobilde liste ya da detay, masaüstünde (≥ 1024px) solda liste, sağda seçili hat.
 * @param {{ lineId: number | null, tram: boolean }} props
 */
export default function Browse({ lineId, tram }) {
	const all = useAsync(() => api.lines(), []);
	const selected = useMemo(() => all.data?.results.find((l) => l.id === lineId) ?? null, [all.data, lineId]);
	const hasSelection = Boolean(lineId || tram);
	// Mobilde detay açıkken liste görünmez: bağlanmasın, isteği detayla yarışmasın
	const isDesktop = useMediaQuery("(min-width: 1024px)");
	const showList = !hasSelection || isDesktop;

	const header = tram
		? { title: "Tramvay", crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/hatlar", label: "Hatlar" }, { label: "Tramvay" }] }
		: lineId
			? { title: selected ? `${selected.code} hattı` : "Hat", crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/hatlar", label: "Hatlar" }, { label: selected?.code || "Hat" }] }
			: {
					title: "Hatlar ve sefer saatleri",
					description: "Samsun'daki otobüs ve tramvay hatlarının sefer saatleri, güzergâhları ve ücretleri.",
					crumbs: [{ href: "/", label: "Ana sayfa" }, { label: "Hatlar" }],
				};

	useEffect(() => {
		document.title = tram ? "Tramvay · Samsun Ulaşım" : selected ? `${selected.code} ${lineTitle(selected)} · Samsun Ulaşım` : "Hatlar · Samsun Ulaşım";
	}, [tram, selected]);

	return (
		<>
			<PageHeader {...header} back={hasSelection ? { href: "/hatlar", label: "Tüm hatlar" } : undefined} />
			<div className="mx-auto max-w-page px-4 py-5 sm:py-6 lg:grid lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:items-start lg:gap-8 lg:px-6 lg:py-8">
				{showList && (
					<div className={hasSelection ? "hidden lg:block" : undefined}>
						<LineList all={all} selectedId={lineId} tram={tram} />
					</div>
				)}
				<div className={hasSelection ? undefined : "hidden lg:block"}>
					{lineId ? (
						<LineDetail id={lineId} />
					) : tram ? (
						<TramDetail />
					) : (
						<Card>
							<EmptyState title="Bir hat seçin" icon={RouteIcon}>
								Listeden bir hat seçtiğinizde sefer saatleri, güzergâh ve ücret bilgisi burada görünür.
							</EmptyState>
						</Card>
					)}
				</div>
			</div>
		</>
	);
}
