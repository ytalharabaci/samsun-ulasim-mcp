import { useEffect } from "react";
import { api } from "../api.js";
import { AnnouncementCard } from "../components/content/AnnouncementCard.jsx";
import { EmptyState, ErrorNotice } from "../components/ui/EmptyState.jsx";
import { MegaphoneIcon } from "../components/ui/icons.jsx";
import { PageHeader } from "../components/ui/PageHeader.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { useAsync } from "../lib.js";

/** Duyurular: yayındaki duyurular, yeniden eskiye. */
export default function Announcements() {
	const list = useAsync(() => api.announcements(), []);

	useEffect(() => {
		document.title = "Duyurular · Samsun Ulaşım";
	}, []);

	return (
		<>
			<PageHeader
				title="Duyurular"
				description="Hat ve sefer değişiklikleri, uygulamadaki yenilikler."
				crumbs={[{ href: "/", label: "Ana sayfa" }, { label: "Duyurular" }]}
			/>
			<div className="mx-auto max-w-page px-4 py-5 sm:py-6 lg:px-6 lg:py-8">
				{list.error && <ErrorNotice error={list.error} />}
				{!list.data && !list.error && (
					<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
						{[0, 1, 2].map((i) => (
							<Skeleton key={i} className="h-80 w-full" />
						))}
					</div>
				)}
				{list.data &&
					(list.data.results.length === 0 ? (
						<div className="rounded-lg border border-line bg-surface">
							<EmptyState title="Şu an yayında duyuru yok" icon={MegaphoneIcon}>
								Hat ve sefer değişiklikleri burada duyurulur.
							</EmptyState>
						</div>
					) : (
						<ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
							{list.data.results.map((a) => (
								<li key={a.id}>
									<AnnouncementCard item={a} heading="h2" />
								</li>
							))}
						</ul>
					))}
			</div>
		</>
	);
}
