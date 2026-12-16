import { useRef } from "react";

/**
 * Sekmeler (ARIA tablist). Ok tuşları, Home ve End ile gezilir; seçim odakla birlikte değişir.
 * İçerik `TabPanel` ile bağlanır: aynı `idBase` verilir. Seçim içerik paneli göstermiyorsa (ör. yön değişince sayfa değişir) `panel={false}`.
 * @param {{ label: string, idBase: string, items: { id: string, label: string }[], value: string, onChange: (id: string) => void, stretch?: boolean, panel?: boolean }} props
 */
export function Tabs({ label, idBase, items, value, onChange, stretch = false, panel = true }) {
	const refs = useRef([]);

	function onKeyDown(e) {
		const i = items.findIndex((t) => t.id === value);
		const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: items.length - 1 }[e.key];
		if (next === undefined) return;
		e.preventDefault();
		const j = (next + items.length) % items.length;
		onChange(items[j].id);
		refs.current[j]?.focus();
	}

	return (
		<div
			role="tablist"
			aria-label={label}
			onKeyDown={onKeyDown}
			className={`gap-0.5 rounded-md border border-line-strong bg-surface p-0.5 ${stretch ? "grid auto-cols-fr grid-flow-col" : "inline-flex max-w-full overflow-x-auto"}`}
		>
			{items.map((t, i) => {
				const selected = t.id === value;
				return (
					<button
						key={t.id}
						ref={(el) => (refs.current[i] = el)}
						type="button"
						role="tab"
						id={`${idBase}-tab-${t.id}`}
						aria-selected={selected}
						aria-controls={panel ? `${idBase}-panel` : undefined}
						tabIndex={selected ? 0 : -1}
						onClick={() => onChange(t.id)}
						className={`min-h-11 rounded-[5px] px-3 text-sm font-semibold whitespace-nowrap transition-colors sm:px-4 ${
							selected ? "bg-brand text-on-brand" : "text-ink-2 hover:bg-surface-2 hover:text-ink"
						}`}
					>
						{t.label}
					</button>
				);
			})}
		</div>
	);
}

export function TabPanel({ idBase, value, className, children }) {
	return (
		<div role="tabpanel" id={`${idBase}-panel`} aria-labelledby={`${idBase}-tab-${value}`} className={className}>
			{children}
		</div>
	);
}
