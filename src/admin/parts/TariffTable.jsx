import { useState } from "react";
import { adminApi } from "../api.js";
import { ActionStatus } from "../ui.jsx";
import { moneyText, parseMoney, useAction } from "../util.js";

const MODE_LABEL = { otobus: "Otobüs", tramvay: "Tramvay", teleferik: "Teleferik", feribot: "Feribot (yolcu)", "feribot-arac": "Feribot (araç)", gemi: "Gezi gemisi" };

/** Genel tarife: otobüs türleri, tramvay kademeleri, teleferik, feribot (yolcu, araç) ve gezi gemileri; tam + indirimli. Araçta ikisi aynı girilir. */
export default function TariffTable({ initial, onSaved }) {
	const [rows, setRows] = useState(() => initial.map((t) => ({ ...t, full: moneyText(t.full), reduced: moneyText(t.reduced) })));
	const [problem, setProblem] = useState(null);
	const action = useAction();
	const set = (i, key) => (e) => setRows(rows.map((r, j) => (j === i ? { ...r, [key]: e.target.value } : r)));

	async function save(e) {
		e.preventDefault();
		const tariffs = rows.map((r) => ({ ...r, tier: r.tier.trim(), label: r.label.trim(), full: parseMoney(r.full), reduced: parseMoney(r.reduced) }));
		if (tariffs.some((t) => !t.tier || !t.label || !(t.full >= 0) || !(t.reduced >= 0))) {
			return setProblem("Her satırda kod, ad ve iki ücret dolu olmalı. Ücretler sayı olmalı, örneğin 34,50.");
		}
		setProblem(null);
		if (await action.run(() => adminApi.saveTariffs(tariffs), "Tarife kaydedildi.")) onSaved();
	}

	return (
		<form className="space-y-3" onSubmit={save} aria-labelledby="genel-tarife">
			<h2 className="text-lg font-bold" id="genel-tarife">Genel tarife</h2>
			<div className="overflow-x-auto rounded-lg border border-line bg-surface">
				<table className="data-table data-table-edit form-compact">
					<thead>
						<tr>
							<th scope="col">Araç</th>
							<th scope="col">Kod</th>
							<th scope="col">Ad</th>
							<th scope="col">Tam (TL)</th>
							<th scope="col">İndirimli (TL)</th>
							<th scope="col">
								<span className="sr-only">İşlem</span>
							</th>
						</tr>
					</thead>
					<tbody>
						{rows.map((r, i) => (
							<tr key={i}>
								<td>
									<select name={`arac-${i}`} aria-label="Araç" value={r.mode} onChange={set(i, "mode")}>
										{Object.entries(MODE_LABEL).map(([id, label]) => (
											<option key={id} value={id}>
												{label}
											</option>
										))}
									</select>
								</td>
								<td>
									<input name={`kod-${i}`} aria-label="Kod" value={r.tier} onChange={set(i, "tier")} spellCheck={false} autoComplete="off" />
								</td>
								<td>
									<input name={`ad-${i}`} aria-label="Ad" value={r.label} onChange={set(i, "label")} autoComplete="off" />
								</td>
								<td>
									<input name={`tam-${i}`} aria-label="Tam ücret" inputMode="decimal" value={r.full} onChange={set(i, "full")} autoComplete="off" />
								</td>
								<td>
									<input
										name={`indirimli-${i}`}
										aria-label="İndirimli ücret"
										inputMode="decimal"
										value={r.reduced}
										onChange={set(i, "reduced")}
										autoComplete="off"
									/>
								</td>
								<td className="text-right">
									<button type="button" className="tool-btn tool-btn-danger" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label={`${r.label || "Satırı"} sil`}>
										×
									</button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
			<p className="text-sm text-ink-2">Otobüs kodları hat türüyle (normal, ekspres, ring) eşleşir. Kodu değiştirmek o türün ücretini boşa düşürebilir.</p>
			{problem && (
				<p className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-ink" role="alert">
					{problem}
				</p>
			)}
			<div className="flex flex-wrap items-center gap-3">
				<button type="button" className="btn btn-secondary" onClick={() => setRows([...rows, { mode: "tramvay", tier: "", label: "", full: "", reduced: "" }])}>
					Satır ekle
				</button>
				<button type="submit" className="btn btn-primary" disabled={action.busy || rows.length === 0}>
					Tarifeyi kaydet
				</button>
				<ActionStatus action={action} />
			</div>
		</form>
	);
}
