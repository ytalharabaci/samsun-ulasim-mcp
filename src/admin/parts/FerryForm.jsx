import { useState } from "react";
import { adminApi } from "../api.js";
import { ActionStatus } from "../ui.jsx";
import { moneyText, parseMoney, parseTimes, useAction } from "../util.js";

/** Feribot: iskele başına kalkış saatleri (her gün aynı) ve tarife dışı geçişlerin gece çarpanı. Ücretler tarifede, Feribot satırlarındadır. */
export default function FerryForm({ initial, onSaved }) {
	const [drafts, setDrafts] = useState(() => Object.fromEntries(initial.piers.map((p) => [p.id, p.times.join(" ")])));
	const [multiplier, setMultiplier] = useState(moneyText(initial.nightMultiplier));
	const [problem, setProblem] = useState(null);
	const action = useAction();

	async function save(e) {
		e.preventDefault();
		const departures = {};
		for (const p of initial.piers) {
			const { times, invalid } = parseTimes(drafts[p.id]);
			if (invalid.length) return setProblem(`${p.name}: geçersiz saat (${invalid.join(", ")}). Saatleri SS:DD biçiminde, boşlukla ayırarak yazın.`);
			if (times.some((t) => t.hasFootnote)) return setProblem(`${p.name}: feribot saatlerinde dipnot (*) kullanılmaz.`);
			departures[p.id] = times.map((t) => t.time);
		}
		const nightMultiplier = parseMoney(multiplier);
		if (nightMultiplier == null || nightMultiplier < 1) return setProblem("Gece çarpanı 1 ya da daha büyük bir sayı olmalı (ör. 1,5).");
		setProblem(null);
		if (await action.run(() => adminApi.saveFerry({ departures, nightMultiplier }), "Feribot saatleri kaydedildi.")) onSaved();
	}

	return (
		<form className="space-y-3" onSubmit={save} aria-labelledby="feribot-baslik">
			<h2 className="text-lg font-bold" id="feribot-baslik">
				Feribot kalkış saatleri
			</h2>
			<p className="text-sm text-ink-2">Altınkaya 55 feribotu. Saatler her gün aynıdır; boşlukla ayırarak yazın. Ücretler yukarıdaki tarifede, Feribot satırlarındadır.</p>
			<div className="grid gap-4 sm:grid-cols-2">
				{initial.piers.map((p) => (
					<div className="field" key={p.id}>
						<label htmlFor={`feribot-${p.id}`}>
							{p.name} kalkış ({p.to} yönü)
						</label>
						<textarea
							id={`feribot-${p.id}`}
							name={`feribot-${p.id}`}
							rows={3}
							className="input font-mono"
							value={drafts[p.id]}
							onChange={(e) => setDrafts({ ...drafts, [p.id]: e.target.value })}
						/>
					</div>
				))}
			</div>
			<div className="field max-w-xs">
				<label htmlFor="feribot-gece">Gece tarifesi çarpanı</label>
				<input id="feribot-gece" name="gece-carpani" inputMode="decimal" value={multiplier} onChange={(e) => setMultiplier(e.target.value)} />
				<p className="text-sm text-ink-2">Sefer saatleri dışındaki geçişlerde gündüz ücretinin bu katı alınır.</p>
			</div>
			{problem && (
				<p className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-ink" role="alert">
					{problem}
				</p>
			)}
			<div className="flex flex-wrap items-center gap-3">
				<button type="submit" className="btn btn-primary" disabled={action.busy}>
					Feribot saatlerini kaydet
				</button>
				<ActionStatus action={action} />
			</div>
		</form>
	);
}
