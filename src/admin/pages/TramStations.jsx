import { useEffect, useState } from "react";
import { adminApi } from "../api.js";
import { ActionStatus, Loading } from "../ui.jsx";
import { move, useAction, useLoad } from "../util.js";

const blank = () => ({ name: "", zone: "", lat: "", lng: "" });
const coord = (s) => (String(s).trim() === "" ? null : Number(String(s).replace(",", ".")));

/** Kaynak sitede istasyon listesi yok; tramvay hattı buradan sırayla girilir. */
export default function TramStations() {
	const data = useLoad(() => adminApi.tramStations());
	const [rows, setRows] = useState(null);
	const [problem, setProblem] = useState(null);
	const action = useAction();

	useEffect(() => {
		if (data.data) setRows(data.data.results.map((s) => ({ name: s.name, zone: s.zone ?? "", lat: s.lat ?? "", lng: s.lng ?? "" })));
	}, [data.data]);

	const set = (i, key) => (e) => setRows(rows.map((r, j) => (j === i ? { ...r, [key]: e.target.value } : r)));

	async function save(e) {
		e.preventDefault();
		const stations = rows
			.filter((r) => r.name.trim())
			.map((r) => ({ name: r.name.trim(), zone: r.zone.trim() || null, lat: coord(r.lat), lng: coord(r.lng) }));
		if (stations.some((s) => Number.isNaN(s.lat) || Number.isNaN(s.lng))) return setProblem("Koordinat sayı olmalı, örneğin 41.28754.");
		setProblem(null);
		if (await action.run(() => adminApi.saveTramStations(stations), (r) => `${r.count} istasyon kaydedildi.`)) data.reload();
	}

	return (
		<>
			<h1 className="text-2xl font-bold">Tramvay istasyonları</h1>
			<p className="text-sm text-ink-2">Kaynak sitede istasyon listesi yayımlanmıyor. İstasyonları hat boyunca sırayla gir. Adı boş satırlar kaydedilmez.</p>
			{data.loading && !rows && <Loading />}
			{data.error && <p className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-ink">{data.error.message}</p>}
			{rows && (
				<form className="space-y-3" onSubmit={save}>
					{rows.length === 0 && <p className="rounded-lg border border-line bg-surface-2 px-4 py-3 text-ink-2">Henüz istasyon yok. İlk istasyonu ekleyerek başla.</p>}
					<ol className="divide-y divide-line [&>li]:flex [&>li]:items-center [&>li]:gap-3 [&>li]:py-1.5 form-compact [&>li]:flex-wrap [&_input]:flex-[1_1_7rem] [&_input:first-of-type]:flex-[3_1_12rem]">
						{rows.map((r, i) => (
							<li key={i}>
								<span className="w-8 flex-none text-right text-muted tabular-nums">{i + 1}</span>
								<input name={`istasyon-${i}`} aria-label={`${i + 1}. istasyon adı`} placeholder="İstasyon adı" value={r.name} onChange={set(i, "name")} autoComplete="off" />
								<input name={`bolge-${i}`} aria-label="Bölge" placeholder="Bölge" value={r.zone} onChange={set(i, "zone")} autoComplete="off" />
								<input name={`enlem-${i}`} aria-label="Enlem" placeholder="Enlem" inputMode="decimal" value={r.lat} onChange={set(i, "lat")} autoComplete="off" />
								<input name={`boylam-${i}`} aria-label="Boylam" placeholder="Boylam" inputMode="decimal" value={r.lng} onChange={set(i, "lng")} autoComplete="off" />
								<span className="ml-auto flex gap-1">
									<button type="button" className="tool-btn" onClick={() => setRows(move(rows, i, -1))} disabled={i === 0} aria-label={`${r.name || "İstasyon"} yukarı`}>
										↑
									</button>
									<button
										type="button"
										className="tool-btn"
										onClick={() => setRows(move(rows, i, 1))}
										disabled={i === rows.length - 1}
										aria-label={`${r.name || "İstasyon"} aşağı`}
									>
										↓
									</button>
									<button type="button" className="tool-btn tool-btn-danger" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label={`${r.name || "İstasyon"} sil`}>
										×
									</button>
								</span>
							</li>
						))}
					</ol>
					{problem && (
						<p className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-ink" role="alert">
							{problem}
						</p>
					)}
					<div className="flex flex-wrap items-center gap-3">
						<button type="button" className="btn btn-secondary" onClick={() => setRows([...rows, blank()])}>
							İstasyon ekle
						</button>
						<button type="submit" className="btn btn-primary" disabled={action.busy}>
							İstasyonları kaydet
						</button>
						<ActionStatus action={action} />
					</div>
				</form>
			)}
		</>
	);
}
