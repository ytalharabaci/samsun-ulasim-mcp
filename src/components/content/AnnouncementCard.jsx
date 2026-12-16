import { Link } from "wouter";
import { longDate } from "../../lib.js";

/**
 * Duyuru özeti. Kartın tamamı tıklanır; bağlantı metni başlıktır.
 * compact: küçük görsel solda, özet yok (ana sayfadaki ikinci ve sonraki duyurular).
 * Başlık düzeyi sayfaya göre seçilir (heading: "h2" | "h3"), başlık sırası atlanmasın.
 * @param {{ heading?: "h2" | "h3", item: { id: number, title: string, summary: string, imageUrl: string | null, publishedAt: string, line: { code: string } | null }, compact?: boolean }} props
 */
export function AnnouncementCard({ item, compact = false, heading: Heading = "h3" }) {
	const meta = (
		<p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
			<time dateTime={item.publishedAt}>{longDate(item.publishedAt)}</time>
			{item.line && <span className="font-semibold text-ink-2">{item.line.code} hattı</span>}
		</p>
	);
	const title = (
		<Link href={`/duyurular/${item.id}`} className="text-ink no-underline after:absolute after:inset-0 group-hover:underline">
			{item.title}
		</Link>
	);

	if (compact) {
		return (
			<article className="group relative flex items-center gap-4 rounded-lg border border-line bg-surface p-3 shadow-sm transition-shadow hover:shadow-md">
				<Cover url={item.imageUrl} className="w-28 shrink-0 rounded-md sm:w-32" />
				<div className="min-w-0 space-y-1">
					{meta}
					<Heading className="leading-snug font-bold text-balance">{title}</Heading>
				</div>
			</article>
		);
	}

	return (
		<article className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm transition-shadow hover:shadow-md">
			<Cover url={item.imageUrl} className="w-full" />
			<div className="flex flex-1 flex-col gap-1.5 p-4">
				{meta}
				<Heading className="text-lg leading-snug font-bold text-balance">{title}</Heading>
				<p className="text-ink-2">{item.summary}</p>
			</div>
		</article>
	);
}

function Cover({ url, className }) {
	if (!url) return <div aria-hidden="true" className={`aspect-video bg-brand-soft ${className}`} />;
	return <img src={url} alt="" width="640" height="360" loading="lazy" decoding="async" className={`aspect-video bg-brand-soft object-cover ${className}`} />;
}
