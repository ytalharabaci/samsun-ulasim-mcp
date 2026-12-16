import { Link } from "wouter";
import { CATEGORY_LABEL, routeName } from "./lib.js";

export function LineBadge({ line, large = false }) {
	return (
		<span className={`badge${large ? " lg" : ""}`} data-cat={line.category} aria-hidden="true" translate="no">
			{line.code || "—"}
		</span>
	);
}


export function LineRow({ line, sub }) {
	return (
		<Link href={`/hat/${line.id}`} className="row">
			<LineBadge line={line} />
			<span className="row-body">
				<span className="sr-only">{CATEGORY_LABEL[line.category]} {line.code}: </span>
				<span className="row-title">{routeName(line)}</span>
				{sub && <span className="row-sub">{sub}</span>}
			</span>
		</Link>
	);
}

export function SearchIcon() {
	return (
		<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
			<circle cx="11" cy="11" r="7" />
			<path d="m20 20-3.5-3.5" />
		</svg>
	);
}

export function StarIcon({ filled }) {
	return (
		<svg width="22" height="22" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
			<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
		</svg>
	);
}

export function ErrorNotice({ error, onRetry }) {
	return (
		<div className="notice error" role="alert">
			<p>{error.message}</p>
			{onRetry && (
				<button type="button" className="btn small ghost" onClick={onRetry} style={{ marginTop: "0.5rem" }}>
					Yeniden dene
				</button>
			)}
		</div>
	);
}
