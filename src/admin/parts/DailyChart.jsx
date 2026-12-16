const CHANNELS = [
	{ id: "api", label: "REST API" },
	{ id: "mcp", label: "MCP" },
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
		<figure className="adm-chart">
			<ul className="adm-legend" aria-label="Açıklama">
				{CHANNELS.map((c) => (
					<li key={c.id}>
						<span className={`adm-swatch s-${c.id}`} aria-hidden="true" />
						{c.label}
					</li>
				))}
			</ul>
			<div className="adm-chart-scroll">
				<svg viewBox={`${-PAD} 0 ${width + 2 * PAD} ${H + 22}`} width={width + 2 * PAD} height={H + 22} role="img" aria-label="Günlük çağrı sayısı, kanala göre">
					<line x1="0" x2={width} y1={H + 0.5} y2={H + 0.5} className="adm-axis" />
					<text x={-PAD} y="10" className="adm-tick">
						{num.format(max)}
					</text>
					{rows.map((r, i) => {
						const x = i * step + (step - bar) / 2;
						const hApi = y(r.api);
						const hMcp = y(r.mcp);
						const gap = hApi && hMcp ? GAP : 0;
						return (
							<g key={r.day}>
								<title>{`${r.label}: REST API ${num.format(r.api)}, MCP ${num.format(r.mcp)}`}</title>
								{/* Hover hedefi işaretten büyük: tüm sütun */}
								<rect x={i * step} y="0" width={step} height={H} className="adm-hit" />
								{hApi > 0 && <Segment x={x} w={bar} y={H - hApi} h={hApi} cls="s-api" top={!hMcp} />}
								{hMcp > 0 && <Segment x={x} w={bar} y={H - hApi - gap - hMcp} h={hMcp} cls="s-mcp" top />}
								{i % labelEvery === 0 && (
									<text x={i * step + step / 2} y={H + 16} textAnchor="middle" className="adm-tick">
										{r.label}
									</text>
								)}
							</g>
						);
					})}
				</svg>
			</div>
			<details className="adm-table-view">
				<summary>Tablo olarak göster</summary>
				<table className="adm-table">
					<thead>
						<tr>
							<th scope="col">Gün</th>
							<th scope="col" className="num">
								REST API
							</th>
							<th scope="col" className="num">
								MCP
							</th>
						</tr>
					</thead>
					<tbody>
						{rows.map((r) => (
							<tr key={r.day}>
								<th scope="row">{r.label}</th>
								<td className="num">{num.format(r.api)}</td>
								<td className="num">{num.format(r.mcp)}</td>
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
