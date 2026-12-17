import { useEffect } from "react";
import { Link } from "wouter";
import { EmptyState } from "../components/ui/EmptyState.jsx";
import { StarIcon } from "../components/ui/icons.jsx";
import { LineRow } from "../components/ui/LineRow.jsx";
import { PageHeader } from "../components/ui/PageHeader.jsx";
import { groupNext, lineTitle, nextText } from "../lines.js";
import { useFavorites, useNextAll } from "../lib.js";

/** Favoriler yalnızca bu cihazda (localStorage) durur; hesap yok. */
export default function Favorites() {
	const { favs } = useFavorites();
	const next = useNextAll(favs.length > 0);

	useEffect(() => {
		document.title = "Favoriler · Samsun Ulaşım";
	}, []);

	return (
		<>
			<PageHeader
				title="Favoriler"
				description="Sık kullandığınız hatlar bu cihazda saklanır."
				crumbs={[{ href: "/", label: "Ana sayfa" }, { label: "Favoriler" }]}
			/>
			<div className="mx-auto max-w-page px-4 py-5 sm:py-6 lg:px-6 lg:py-8">
				{favs.length === 0 ? (
					<div className="rounded-lg border border-line bg-surface">
						<EmptyState
							title="Henüz favori hattınız yok"
							icon={StarIcon}
							action={
								<Link href="/hatlar" className="btn btn-primary">
									Hatlara göz atın
								</Link>
							}
						>
							Bir hattın sayfasındaki yıldız düğmesiyle onu buraya ekleyebilirsiniz.
						</EmptyState>
					</div>
				) : (
					<ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{favs.map((f) => {
							const item = { ...f, mode: "otobus", isNight: f.isNight ?? f.category === "gece", title: lineTitle(f), ids: [f.id] };
							const n = next ? groupNext(item, next) : undefined;
							return (
								<li key={f.id} className="overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
									<LineRow item={item} href={`/hat/${f.id}`} status={next ? { text: nextText(n), live: Boolean(n && !n.tomorrow) } : undefined} />
								</li>
							);
						})}
					</ul>
				)}
			</div>
		</>
	);
}
