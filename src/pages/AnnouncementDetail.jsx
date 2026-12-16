import { useEffect } from "react";
import { Link } from "wouter";
import { api } from "../api.js";
import { ErrorNotice } from "../components/ui/EmptyState.jsx";
import { PageHeader } from "../components/ui/PageHeader.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { longDate, useAsync } from "../lib.js";

/** Tek duyuru: kapak görseli, tarih, metin ve varsa ilgili hat. */
export default function AnnouncementDetail({ params }) {
	const id = Number(params.id);
	const item = useAsync(() => api.announcement(id), [id]);
	const a = item.data;

	useEffect(() => {
		document.title = `${a ? a.title : "Duyuru"} · Samsun Ulaşım`;
	}, [a]);

	return (
		<>
			<PageHeader
				title={a?.title ?? (item.error ? "Duyuru bulunamadı" : "Duyuru")}
				crumbs={[{ href: "/", label: "Ana sayfa" }, { href: "/duyurular", label: "Duyurular" }, { label: "Duyuru" }]}
				back={{ href: "/duyurular", label: "Tüm duyurular" }}
			/>
			<div className="mx-auto max-w-3xl px-4 py-5 sm:py-6 lg:py-8">
				{item.error && <ErrorNotice error={item.error} />}
				{!a && !item.error && (
					<div className="space-y-4">
						<Skeleton className="aspect-video w-full" />
						<Skeleton className="h-4 w-1/3" />
						<Skeleton className="h-24 w-full" />
					</div>
				)}
				{a && (
					<article className="overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
						{a.imageUrl && <img src={a.imageUrl} alt="" width="1280" height="720" className="aspect-video w-full bg-brand-soft object-cover" />}
						<div className="space-y-4 p-5 sm:p-8">
							<p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
								<time dateTime={a.publishedAt}>{longDate(a.publishedAt)}</time>
								{a.line && (
									<Link href={a.line.id ? `/hat/${a.line.id}` : "/hatlar"} className="link font-semibold">
										{a.line.code} hattının sayfasına gidin
									</Link>
								)}
							</p>
							<p className="text-lg font-semibold text-ink">{a.summary}</p>
							<div className="max-w-prose space-y-4 text-ink-2">
								{a.paragraphs.map((p, i) => (
									<p key={i} className="whitespace-pre-line">
										{p}
									</p>
								))}
							</div>
						</div>
					</article>
				)}
			</div>
		</>
	);
}
