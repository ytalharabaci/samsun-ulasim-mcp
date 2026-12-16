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
			<h1>Tramvay istasyonları</h1>
			<p className="hint">Kaynak sitede istasyon listesi yayımlanmıyor. İstasyonları hat boyunca sırayla gir. Adı boş satırlar kaydedilmez.</p>
			{data.loading && !rows && <Loading />}
			{data.error && <p className="notice error">{data.error.message}</p>}
			{rows && (
				<form className="section" onSubmit={save}>
					{rows.length === 0 && <p className="notice">Henüz istasyon yok. İlk istasyonu ekleyerek başla.</p>}
					<ol className="adm-stations">
						{rows.map((r, i) => (
							<li key={i}>
								<span className="adm-seq">{i + 1}</span>
								<input name={`istasyon-${i}`} aria-label={`${i + 1}. istasyon adı`} placeholder="İstasyon adı" value={r.name} onChange={set(i, "name")} autoComplete="off" />
								<input name={`bolge-${i}`} aria-label="Bölge" placeholder="Bölge" value={r.zone} onChange={set(i, "zone")} autoComplete="off" />
								<input name={`enlem-${i}`} aria-label="Enlem" placeholder="Enlem" inputMode="decimal" value={r.lat} onChange={set(i, "lat")} autoComplete="off" />
								<input name={`boylam-${i}`} aria-label="Boylam" placeholder="Boylam" inputMode="decimal" value={r.lng} onChange={set(i, "lng")} autoComplete="off" />
								<span className="adm-row-tools">
									<button type="button" className="adm-tool" onClick={() => setRows(move(rows, i, -1))} disabled={i === 0} aria-label={`${r.name || "İstasyon"} yukarı`}>
										↑
									</button>
									<button
										type="button"
										className="adm-tool"
										onClick={() => setRows(move(rows, i, 1))}
										disabled={i === rows.length - 1}
										aria-label={`${r.name || "İstasyon"} aşağı`}
									>
										↓
									</button>
									<button type="button" className="adm-tool danger" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label={`${r.name || "İstasyon"} sil`}>
										×
									</button>
								</span>
							</li>
						))}
					</ol>
					{problem && (
						<p className="notice error" role="alert">
							{problem}
						</p>
					)}
					<div className="adm-actions">
						<button type="button" className="btn ghost" onClick={() => setRows([...rows, blank()])}>
							İstasyon ekle
						</button>
						<button type="submit" className="btn" disabled={action.busy}>
							İstasyonları kaydet
						</button>
						<ActionStatus action={action} />
					</div>
				</form>
			)}
		</>
	);
}
