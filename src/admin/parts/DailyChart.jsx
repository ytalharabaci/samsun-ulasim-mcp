const CHANNELS = [
	{ id: "api", label: "REST API", swatch: "bg-series-api" },
	{ id: "mcp", label: "MCP", swatch: "bg-series-mcp" },
];

const H = 160; // çizim alanı yüksekliği (px, viewBox birimi)
const MIN_STEP = 28; // 30 günde kaydırılabilir, az günde alanı doldurur
const MIN_WIDTH = 640;
const LABEL_W = 52; // "16 Ara" etiketinin kapladığı yer
const PAD = 24; // kenardaki etiketler kesilmesin
const GAP = 2; // segmentler arası yüzey boşluğu

const num = new Intl.NumberFormat("tr-TR");

/** Üst üste yığılmış günlük çağrı çubukları: tek eksen, ince işaretler, açıklama + tablo görünümü. */
export default function DailyChart({ rows }) {
	const max = Math.max(1, ...rows.map((r) => r.api + r.mcp));
	const width = Math.max(rows.length * MIN_STEP, MIN_WIDTH);
	const step = width / rows.length;
	const bar = Math.min(24, step * 0.6);
	const labelEvery = Math.ceil(LABEL_W / step);
	const y = (v) => (v / max) * H;

	return (
		<figure className="grid gap-3">
			<ul className="flex gap-5 text-sm text-ink-2 [&>li]:flex [&>li]:items-center [&>li]:gap-1.5" aria-label="Açıklama">
				{CHANNELS.map((c) => (
					<li key={c.id}>
						<span className={`size-3 rounded-[3px] ${c.swatch}`} aria-hidden="true" />
						{c.label}
					</li>
				))}
			</ul>
			<div className="overflow-x-auto">
				<svg viewBox={`${-PAD} 0 ${width + 2 * PAD} ${H + 22}`} width={width + 2 * PAD} height={H + 22} role="img" aria-label="Günlük çağrı sayısı, kanala göre">
					<line x1="0" x2={width} y1={H + 0.5} y2={H + 0.5} className="stroke-line" />
					<text x={-PAD} y="10" className="fill-muted text-[11px] tabular-nums">
						{num.format(max)}
					</text>
					{rows.map((r, i) => {
						const x = i * step + (step - bar) / 2;
						const hApi = y(r.api);
						const hMcp = y(r.mcp);
						const gap = hApi && hMcp ? GAP : 0;
						return (
							<g key={r.day} className="group">
								<title>{`${r.label}: REST API ${num.format(r.api)}, MCP ${num.format(r.mcp)}`}</title>
								{/* Hover hedefi işaretten büyük: tüm sütun */}
								<rect x={i * step} y="0" width={step} height={H} className="fill-transparent group-hover:fill-brand-soft" />
								{hApi > 0 && <Segment x={x} w={bar} y={H - hApi} h={hApi} cls="fill-series-api" top={!hMcp} />}
								{hMcp > 0 && <Segment x={x} w={bar} y={H - hApi - gap - hMcp} h={hMcp} cls="fill-series-mcp" top />}
								{i % labelEvery === 0 && (
									<text x={i * step + step / 2} y={H + 16} textAnchor="middle" className="fill-muted text-[11px] tabular-nums">
										{r.label}
									</text>
								)}
							</g>
						);
					})}
				</svg>
			</div>
			<details className="[&>summary]:flex [&>summary]:min-h-11 [&>summary]:cursor-pointer [&>summary]:items-center [&>summary]:font-semibold [&>summary]:text-link">
				<summary>Tablo olarak göster</summary>
				<table className="data-table">
					<thead>
						<tr>
							<th scope="col">Gün</th>
							<th scope="col" className="text-right whitespace-nowrap tabular-nums">
								REST API
							</th>
							<th scope="col" className="text-right whitespace-nowrap tabular-nums">
								MCP
							</th>
						</tr>
					</thead>
					<tbody>
						{rows.map((r) => (
							<tr key={r.day}>
								<th scope="row">{r.label}</th>
								<td className="text-right whitespace-nowrap tabular-nums">{num.format(r.api)}</td>
								<td className="text-right whitespace-nowrap tabular-nums">{num.format(r.mcp)}</td>
							</tr>
						))}
					</tbody>
				</table>
			</details>
		</figure>
	);
}

/** Üst ucu 4px yuvarlak, tabanı düz segment. */
function Segment({ x, w, y, h, cls, top }) {
	const r = top ? Math.min(4, h, w / 2) : 0;
	const d = `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
	return <path d={d} className={cls} />;
}
