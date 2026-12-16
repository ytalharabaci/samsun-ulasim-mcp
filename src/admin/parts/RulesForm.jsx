import { useState } from "react";
import { adminApi } from "../api.js";
import { ActionStatus } from "../ui.jsx";
import { moneyText, parseMoney, useAction } from "../util.js";

/** Aktarma kuralı: kaynak sitedeki iki metnin birleşimi, değerleri buradan ayarlanır. */
export default function RulesForm({ initial, onSaved }) {
	const [form, setForm] = useState({
		free_window_min: String(initial.free_window_min ?? 60),
		free_transfer_count: String(initial.free_transfer_count ?? 1),
		paid_transfer_fee: moneyText(initial.paid_transfer_fee),
		charge_difference: Boolean(initial.charge_difference),
	});
	const [problem, setProblem] = useState(null);
	const action = useAction();
	const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

	async function save(e) {
		e.preventDefault();
		const rules = {
			free_window_min: Number(form.free_window_min),
			free_transfer_count: Number(form.free_transfer_count),
			paid_transfer_fee: parseMoney(form.paid_transfer_fee),
			charge_difference: form.charge_difference ? 1 : 0,
		};
		if (!Number.isInteger(rules.free_window_min) || !Number.isInteger(rules.free_transfer_count) || !(rules.paid_transfer_fee >= 0)) {
			return setProblem("Süre ve aktarma sayısı tam sayı, ücret sayı olmalı.");
		}
		setProblem(null);
		if (await action.run(() => adminApi.saveRules(rules), "Aktarma kuralı kaydedildi.")) onSaved();
	}

	return (
		<form className="space-y-3" onSubmit={save} aria-labelledby="aktarma">
			<h2 className="text-lg font-bold" id="aktarma">Aktarma kuralı</h2>
			<p className="text-sm text-ink-2">
				İlk binişten sonraki {form.free_window_min || "…"} dakika içinde ilk {form.free_transfer_count || "…"} aktarma ücretsizdir
				{form.charge_difference ? ", daha pahalı hatta geçilirse fark alınır" : ""}. Diğer aktarmalar {form.paid_transfer_fee || "…"} TL.
			</p>
			<div className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] items-end gap-4">
				<div className="field">
					<label htmlFor="pencere">Ücretsiz aktarma süresi (dk)</label>
					<input id="pencere" name="pencere" type="number" min={0} max={600} value={form.free_window_min} onChange={set("free_window_min")} />
				</div>
				<div className="field">
					<label htmlFor="sayi">Ücretsiz aktarma sayısı</label>
					<input id="sayi" name="sayi" type="number" min={0} max={10} value={form.free_transfer_count} onChange={set("free_transfer_count")} />
				</div>
				<div className="field">
					<label htmlFor="ucret">Ücretli aktarma (TL)</label>
					<input id="ucret" name="ucret" inputMode="decimal" value={form.paid_transfer_fee} onChange={set("paid_transfer_fee")} autoComplete="off" />
				</div>
				<label className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold [&>input]:size-5 [&>input]:accent-brand">
					<input type="checkbox" name="fark" checked={form.charge_difference} onChange={set("charge_difference")} />
					Pahalı hatta geçince fark al
				</label>
			</div>
			{problem && (
				<p className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-ink" role="alert">
					{problem}
				</p>
			)}
			<div className="flex flex-wrap items-center gap-3">
				<button type="submit" className="btn btn-primary" disabled={action.busy}>
					Kuralı kaydet
				</button>
				<ActionStatus action={action} />
			</div>
		</form>
	);
}
