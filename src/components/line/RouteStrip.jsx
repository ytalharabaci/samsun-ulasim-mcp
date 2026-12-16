import { useState } from "react";
import { titleCaseTr } from "../../lines.js";

/** Dikey güzergâh şeridi; uzun hatlarda ortası katlanır. */
export function RouteStrip({ stops }) {
	const [open, setOpen] = useState(false);
	if (!stops.length) return <p className="text-ink-2">Durak listesi yayımlanmamış.</p>;

	const folded = !open && stops.length > 12;
	const head = folded ? stops.slice(0, 5) : stops;
	const tail = folded ? stops.slice(-5) : [];
	const last = stops.length - 1;

	const item = (s) => {
		const terminal = s.seq === 0 || s.seq === last;
		return (
			<li key={`${s.seq}-${s.code}`} className="relative flex items-baseline justify-between gap-3 py-1.5 pl-7">
				<span
					aria-hidden="true"
					className={`absolute top-[0.7rem] left-[3px] rounded-full border-2 border-brand ${terminal ? "size-3.5 -translate-x-[1px] bg-brand" : "size-3 bg-surface"}`}
				/>
				<span className={terminal ? "font-bold" : undefined}>{s.name ? titleCaseTr(s.name) : "Adı yayımlanmamış durak"}</span>
				<span className="shrink-0 text-sm text-muted tabular-nums" translate="no">
					{s.code}
				</span>
			</li>
		);
	};

	return (
		<ol aria-label={`${stops.length} durak`} className="relative before:absolute before:top-3 before:bottom-3 before:left-[8px] before:w-0.5 before:bg-line-strong">
			{head.map(item)}
			{folded && (
				<li className="relative py-1 pl-7">
					<button type="button" onClick={() => setOpen(true)} className="btn btn-secondary btn-sm">
						{stops.length - 10} durak daha gösterin
					</button>
				</li>
			)}
			{tail.map(item)}
		</ol>
	);
}
