import { Link } from "wouter";
import { api } from "../../api.js";
import { longDate, useAsync } from "../../lib.js";
import { MegaphoneIcon } from "../ui/icons.jsx";

/** Hatla ilgili yayındaki duyurular; yoksa (ya da istek başarısızsa) hiçbir şey göstermez. */
export function LineNotices({ lineId }) {
	const list = useAsync(() => api.announcements({ line: lineId, limit: 3 }), [lineId]);
	const items = list.data?.results;
	if (!items?.length) return null;
	return (
		<section aria-label="Bu hatla ilgili duyurular" className="rounded-lg border border-accent/60 bg-accent-soft px-4 py-3 sm:px-5">
			<ul className="space-y-2">
				{items.map((a) => (
					<li key={a.id} className="flex gap-3">
						<MegaphoneIcon className="mt-0.5 shrink-0 text-ink" />
						<span>
							<Link href={`/duyurular/${a.id}`} className="font-semibold text-ink">
								{a.title}
							</Link>
							<span className="block text-sm text-ink-2">
								<time dateTime={a.publishedAt}>{longDate(a.publishedAt)}</time>
							</span>
						</span>
					</li>
				))}
			</ul>
		</section>
	);
}
