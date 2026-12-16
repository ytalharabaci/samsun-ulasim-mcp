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
			<h1>Analitik</h1>
			<div className="segmented adm-range" role="group" aria-label="Zaman aralığı">
				{RANGES.map((r) => (
					<button key={r.days} type="button" aria-pressed={days === r.days} onClick={() => setDays(r.days)}>
						{r.label}
					</button>
				))}
			</div>

			{data.loading && !a && <Loading />}
			{data.error && <p className="notice error">Analitik okunamadı: {data.error.message}</p>}
			{a && !a.configured && (
				<p className="notice">
					Çağrılar Analytics Engine'e yazılıyor, ama okumak için Worker'da <code>CF_ACCOUNT_ID</code> ve <code>CF_API_TOKEN</code> secret'ları gerekli.
					Yerel geliştirmede bu ekran boş kalır.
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
	if (all === 0) return <p className="notice">Bu aralıkta hiç çağrı yok. Halka açık sayfayı ya da MCP'yi kullandıkça burada görünür.</p>;

	return (
		<>
			<dl className="adm-stats">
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
						{num.format(errors)} <span className="hint">(%{num.format(Math.round((errors / all) * 1000) / 10)})</span>
					</dd>
				</div>
			</dl>

			<section className="section" aria-labelledby="gunluk">
				<h2 id="gunluk">Günlük çağrılar</h2>
				<DailyChart rows={toDailyRows(a.daily, a.days)} />
			</section>

			<section className="section" aria-labelledby="uclar">
				<h2 id="uclar">Uç nokta ve araçlar</h2>
				<div className="adm-table-wrap">
					<table className="adm-table">
						<thead>
							<tr>
								<th scope="col">Kanal</th>
								<th scope="col">Ad</th>
								<th scope="col" className="num">
									Çağrı
								</th>
								<th scope="col" className="num">
									Medyan süre
								</th>
								<th scope="col" className="num">
									Hata
								</th>
							</tr>
						</thead>
						<tbody>
							{a.byName.map((r) => (
								<tr key={`${r.channel}-${r.name}`}>
									<td>{CHANNEL_LABEL[r.channel] ?? r.channel}</td>
									<td translate="no">
										<code>{r.name}</code>
									</td>
									<td className="num">{num.format(Number(r.calls))}</td>
									<td className="num">{num.format(Math.round(Number(r.p50_ms)))} ms</td>
									<td className="num">{num.format(Number(r.errors))}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</section>

			<section className="section" aria-labelledby="hatlar">
				<h2 id="hatlar">En çok sorulan hatlar</h2>
				{a.topLines.length === 0 ? (
					<p className="notice">Bu aralıkta hat bazlı çağrı yok.</p>
				) : (
					<ol className="adm-top">
						{a.topLines.map((l) => (
							<li key={l.line}>
								<span translate="no">{l.line}</span>
								<span className="num">{num.format(Number(l.calls))}</span>
							</li>
						))}
					</ol>
				)}
			</section>
		</>
	);
}
