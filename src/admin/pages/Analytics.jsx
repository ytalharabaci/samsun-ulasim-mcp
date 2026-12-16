import { useState } from "react";
import { adminApi } from "../api.js";
import DailyChart from "../parts/DailyChart.jsx";
import { toDailyRows } from "../parts/daily.js";
import { Loading } from "../ui.jsx";
import { useLoad } from "../util.js";

const RANGES = [
	{ days: 1, label: "Bugün" },
	{ days: 7, label: "7 gün" },
	{ days: 30, label: "30 gün" },
];
const num = new Intl.NumberFormat("tr-TR");
const CHANNEL_LABEL = { api: "REST API", mcp: "MCP" };

export default function Analytics() {
	const [days, setDays] = useState(7);
	const data = useLoad(() => adminApi.analytics(days), [days]);
	const a = data.data;

	return (
		<>
			<h1 className="text-2xl font-bold">Analitik</h1>
			<div className="segmented self-start" role="group" aria-label="Zaman aralığı">
				{RANGES.map((r) => (
					<button key={r.days} type="button" aria-pressed={days === r.days} onClick={() => setDays(r.days)}>
						{r.label}
					</button>
				))}
			</div>

			{data.loading && !a && <Loading />}
			{data.error && <p className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-ink">Analitik okunamadı: {data.error.message}</p>}
			{a && !a.configured && (
				<p className="rounded-lg border border-line bg-surface-2 px-4 py-3 text-ink-2">
					Analitik yalnızca Cloudflare üzerinde okunabiliyor. Yerel geliştirmede bu ekran boş kalır.
				</p>
			)}
			{a?.configured && <Report a={a} />}
		</>
	);
}

function Report({ a }) {
	const total = (ch) => a.byName.filter((r) => r.channel === ch).reduce((s, r) => s + Number(r.calls), 0);
	const errors = a.byName.reduce((s, r) => s + Number(r.errors), 0);
	const all = total("api") + total("mcp");
	if (all === 0) return <p className="rounded-lg border border-line bg-surface-2 px-4 py-3 text-ink-2">Bu aralıkta hiç çağrı yok. Halka açık sayfayı ya da MCP'yi kullandıkça burada görünür.</p>;

	return (
		<>
			<dl className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-4 [&_dd]:mt-1 [&_dd]:text-2xl [&_dd]:font-bold [&_dd]:tabular-nums [&_dt]:text-sm [&_dt]:text-muted [&>div]:rounded-lg [&>div]:border [&>div]:border-line [&>div]:bg-surface [&>div]:p-4">
				<div>
					<dt>REST API çağrısı</dt>
					<dd>{num.format(total("api"))}</dd>
				</div>
				<div>
					<dt>MCP araç çağrısı</dt>
					<dd>{num.format(total("mcp"))}</dd>
				</div>
				<div>
					<dt>Hatalı yanıt</dt>
					<dd>
						{num.format(errors)} <span className="text-sm text-ink-2">(%{num.format(Math.round((errors / all) * 1000) / 10)})</span>
					</dd>
				</div>
			</dl>

			<section className="space-y-3" aria-labelledby="gunluk">
				<h2 className="text-lg font-bold" id="gunluk">Günlük çağrılar</h2>
				<DailyChart rows={toDailyRows(a.daily, a.days)} />
			</section>

			<section className="space-y-3" aria-labelledby="uclar">
				<h2 className="text-lg font-bold" id="uclar">Uç nokta ve araçlar</h2>
				<div className="overflow-x-auto rounded-lg border border-line bg-surface">
					<table className="data-table">
						<thead>
							<tr>
								<th scope="col">Kanal</th>
								<th scope="col">Ad</th>
								<th scope="col" className="text-right whitespace-nowrap tabular-nums">
									Çağrı
								</th>
								<th scope="col" className="text-right whitespace-nowrap tabular-nums">
									Medyan süre
								</th>
								<th scope="col" className="text-right whitespace-nowrap tabular-nums">
									Hata
								</th>
							</tr>
						</thead>
						<tbody>
							{a.byName.map((r) => (
								<tr key={`${r.channel}-${r.name}`}>
									<td>{CHANNEL_LABEL[r.channel] ?? r.channel}</td>
									<td translate="no">
										<code className="rounded-sm bg-brand-soft px-1 text-[0.9em]">{r.name}</code>
									</td>
									<td className="text-right whitespace-nowrap tabular-nums">{num.format(Number(r.calls))}</td>
									<td className="text-right whitespace-nowrap tabular-nums">{num.format(Math.round(Number(r.p50_ms)))} ms</td>
									<td className="text-right whitespace-nowrap tabular-nums">{num.format(Number(r.errors))}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</section>

			<section className="space-y-3" aria-labelledby="hatlar">
				<h2 className="text-lg font-bold" id="hatlar">En çok sorulan hatlar</h2>
				{a.topLines.length === 0 ? (
					<p className="rounded-lg border border-line bg-surface-2 px-4 py-3 text-ink-2">Bu aralıkta hat bazlı çağrı yok.</p>
				) : (
					<ol className="divide-y divide-line [&>li]:flex [&>li]:justify-between [&>li]:py-2 [&>li]:font-semibold">
						{a.topLines.map((l) => (
							<li key={l.line}>
								<span translate="no">{l.line}</span>
								<span className="text-right whitespace-nowrap tabular-nums">{num.format(Number(l.calls))}</span>
							</li>
						))}
					</ol>
				)}
			</section>
		</>
	);
}
