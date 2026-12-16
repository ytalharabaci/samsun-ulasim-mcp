import { useState } from "react";
import { CATEGORY_LABEL } from "../../lines.js";
import { adminApi } from "../api.js";
import { ActionStatus } from "../ui.jsx";
import { moneyText, parseMoney, useAction } from "../util.js";

const fromLine = (l) => ({
	code: l.code,
	name: l.name,
	category: l.category,
	is_night: Boolean(l.is_night),
	fare_full: moneyText(l.fare_full),
	fare_reduced: moneyText(l.fare_reduced),
	start_stop_code: l.start_stop_code ?? "",
	end_stop_code: l.end_stop_code ?? "",
	landmarks: l.landmarks.join("\n"),
});

export default function LineForm({ line, onSaved }) {
	const [form, setForm] = useState(() => fromLine(line));
	const [problem, setProblem] = useState(null);
	const action = useAction();
	const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

	async function save(e) {
		e.preventDefault();
		const fare_full = parseMoney(form.fare_full);
		const fare_reduced = parseMoney(form.fare_reduced);
		if (Number.isNaN(fare_full) || Number.isNaN(fare_reduced)) return setProblem("Ücret sayı olmalı, örneğin 34,50.");
		if ((fare_full == null) !== (fare_reduced == null)) return setProblem("Tam ve indirimli ücreti birlikte gir ya da ikisini de boş bırak.");
		setProblem(null);
		const patch = {
			...form,
			fare_full,
			fare_reduced,
			start_stop_code: form.start_stop_code.trim() || null,
			end_stop_code: form.end_stop_code.trim() || null,
			landmarks: form.landmarks
				.split("\n")
				.map((s) => s.trim())
				.filter(Boolean),
		};
		if (await action.run(() => adminApi.saveLine(line.id, patch), "Hat bilgileri kaydedildi.")) onSaved();
	}

	return (
		<form className="space-y-4 rounded-lg border border-line bg-surface p-4 shadow-sm sm:p-5" onSubmit={save} aria-labelledby="bilgiler">
			<h2 className="text-lg font-bold" id="bilgiler">Hat bilgileri</h2>
			<div className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] items-end gap-4">
				<div className="field">
					<label htmlFor="kod">Kod</label>
					<input id="kod" name="kod" value={form.code} onChange={set("code")} maxLength={12} autoComplete="off" spellCheck={false} />
				</div>
				<div className="field sm:col-span-2">
					<label htmlFor="ad">Ad</label>
					<input id="ad" name="ad" value={form.name} onChange={set("name")} required maxLength={200} autoComplete="off" />
				</div>
				<div className="field">
					<label htmlFor="tur">Tür</label>
					<select id="tur" name="tur" value={form.category} onChange={set("category")}>
						{Object.entries(CATEGORY_LABEL).map(([id, label]) => (
							<option key={id} value={id}>
								{label}
							</option>
						))}
					</select>
				</div>
				<div className="field">
					<label htmlFor="tam">Tam ücret (TL)</label>
					<input id="tam" name="tam" inputMode="decimal" value={form.fare_full} onChange={set("fare_full")} placeholder="Genel tarife" autoComplete="off" />
				</div>
				<div className="field">
					<label htmlFor="indirimli">İndirimli ücret (TL)</label>
					<input
						id="indirimli"
						name="indirimli"
						inputMode="decimal"
						value={form.fare_reduced}
						onChange={set("fare_reduced")}
						placeholder="Genel tarife"
						autoComplete="off"
					/>
				</div>
				<div className="field">
					<label htmlFor="baslangic">Başlangıç durak kodu</label>
					<input id="baslangic" name="baslangic" value={form.start_stop_code} onChange={set("start_stop_code")} inputMode="numeric" autoComplete="off" />
				</div>
				<div className="field">
					<label htmlFor="bitis">Bitiş durak kodu</label>
					<input id="bitis" name="bitis" value={form.end_stop_code} onChange={set("end_stop_code")} inputMode="numeric" autoComplete="off" />
				</div>
				<label className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold [&>input]:size-5 [&>input]:accent-brand">
					<input type="checkbox" name="gece" checked={form.is_night} onChange={set("is_night")} />
					Gece hattı
				</label>
				<div className="field col-span-full">
					<label htmlFor="lokasyonlar">Önemli lokasyonlar (her satıra bir tane)</label>
					<textarea id="lokasyonlar" name="lokasyonlar" rows={4} value={form.landmarks} onChange={set("landmarks")} />
				</div>
			</div>
			<p className="text-sm text-ink-2">Ücretleri boş bırakırsan hat, türünün genel tarifesini kullanır.</p>
			{problem && (
				<p className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-ink" role="alert">
					{problem}
				</p>
			)}
			<div className="flex flex-wrap items-center gap-3">
				<button type="submit" className="btn btn-primary" disabled={action.busy}>
					Bilgileri kaydet
				</button>
				<ActionStatus action={action} />
			</div>
		</form>
	);
}
