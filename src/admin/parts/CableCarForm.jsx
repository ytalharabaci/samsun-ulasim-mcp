import { useState } from "react";
import { adminApi } from "../api.js";
import { ActionStatus } from "../ui.jsx";
import { useAction } from "../util.js";

/** Teleferik çalışma saatleri. Sefer listesi yok; "şu an açık mı" bu iki saatten hesaplanır. */
export default function CableCarForm({ initial, onSaved }) {
	const [form, setForm] = useState({ open: initial.open ?? "", close: initial.close ?? "" });
	const [problem, setProblem] = useState(null);
	const action = useAction();
	const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

	async function save(e) {
		e.preventDefault();
		if (!form.open || !form.close || form.open >= form.close) return setProblem("İki saat de dolu olmalı, kapanış açılıştan sonra gelmeli.");
		setProblem(null);
		if (await action.run(() => adminApi.saveCableCar(form), "Çalışma saatleri kaydedildi.")) onSaved();
	}

	return (
		<form className="space-y-3" onSubmit={save} aria-labelledby="teleferik-saat">
			<h2 className="text-lg font-bold" id="teleferik-saat">Teleferik çalışma saatleri</h2>
			<p className="text-sm text-ink-2">Teleferik bu saatler arasında sürekli çalışır. Ücretleri yukarıdaki tarifede, Teleferik satırlarındadır.</p>
			<div className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] items-end gap-4">
				<div className="field">
					<label htmlFor="teleferik-acilis">Açılış</label>
					<input id="teleferik-acilis" name="acilis" type="time" value={form.open} onChange={set("open")} />
				</div>
				<div className="field">
					<label htmlFor="teleferik-kapanis">Kapanış</label>
					<input id="teleferik-kapanis" name="kapanis" type="time" value={form.close} onChange={set("close")} />
				</div>
			</div>
			{problem && (
				<p className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-ink" role="alert">
					{problem}
				</p>
			)}
			<div className="flex flex-wrap items-center gap-3">
				<button type="submit" className="btn btn-primary" disabled={action.busy}>
					Saatleri kaydet
				</button>
				<ActionStatus action={action} />
			</div>
		</form>
	);
}
