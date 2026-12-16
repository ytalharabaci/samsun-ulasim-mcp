import { Link } from "wouter";
import { typeLabel } from "../../lines.js";
import { ChevronRightIcon } from "./icons.jsx";
import { LineBadge } from "./LineBadge.jsx";

/**
 * Hat listesi satırı: rozet, ad, hat tipi, sıradaki sefer, ok.
 * @param {{ item: object, href: string, status?: { text: string, live?: boolean }, sub?: string, current?: boolean }} props
 */
export function LineRow({ item, href, status, sub, current = false }) {
	return (
		<Link
			href={href}
			aria-current={current ? "page" : undefined}
			className={`grid min-h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-ink no-underline transition-colors hover:bg-surface-2 ${
				current ? "bg-brand-soft shadow-[inset_4px_0_0_var(--brand)] hover:bg-brand-soft" : ""
			}`}
		>
			<LineBadge item={item} />
			<span className="min-w-0">
				<span className="sr-only">
					{typeLabel(item)} {item.code}:{" "}
				</span>
				<span className="block leading-snug font-semibold">{item.title}</span>
				<span className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-muted">
					<span aria-hidden="true">{typeLabel(item)}</span>
					{status && <span className={status.live ? "font-semibold text-accent-ink" : undefined}>{status.text}</span>}
				</span>
				{sub && <span className="mt-0.5 block truncate text-sm text-ink-2">{sub}</span>}
			</span>
			<ChevronRightIcon className="text-muted" />
		</Link>
	);
}
