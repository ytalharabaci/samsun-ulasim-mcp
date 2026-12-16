import { useState } from "react";
import { DAYS } from "../../lib.js";
import { adminApi } from "../api.js";
import { ActionStatus } from "../ui.jsx";
import { parseTimes, useAction, useUnsavedWarning } from "../util.js";

const toText = (list) => list.map((d) => d.time + (d.hasFootnote ? "*" : "")).join("  ");

export default function DeparturesEditor({ lineId, schedule, onSaved }) {
	const [day, setDay] = useState("hafta_ici");
	const [drafts, setDrafts] = useState(() => Object.fromEntries(DAYS.map((d) => [d.id, toText(schedule[d.id])])));
	const action = useAction();
	const { times, invalid } = parseTimes(drafts[day]);
	const dirty = drafts[day] !== toText(schedule[day]);
	useUnsavedWarning(DAYS.some((d) => drafts[d.id] !== toText(schedule[d.id])));

	async function save() {
		const ok = await action.run(() => adminApi.saveDepartures(lineId, day, times), (r) => `${DAYS.find((d) => d.id === day).label}: ${r.count} sefer kaydedildi.`);
		if (ok) {
			setDrafts({ ...drafts, [day]: toText(times) });
			onSaved();
		}
	}

	return (
		<section className="space-y-3" aria-labelledby="seferler">
			<h2 className="text-lg font-bold" id="seferler">Sefer saatleri</h2>
			<div className="segmented" role="group" aria-label="Gün">
				{DAYS.map((d) => (
					<button key={d.id} type="button" aria-pressed={day === d.id} onClick={() => setDay(d.id)}>
						{d.label}
					</button>
				))}
			</div>
			<div className="field">
				<label htmlFor="saatler">Saatler (boşluk ya da virgülle ayır; dipnotlu sefere * ekle)</label>
				<textarea
					id="saatler"
					name="saatler"
					rows={6}
					spellCheck={false}
					className="leading-loose tabular-nums"
					value={drafts[day]}
					onChange={(e) => setDrafts({ ...drafts, [day]: e.target.value })}
				/>
			</div>
			<p className="text-sm text-ink-2" aria-live="polite">
				{times.length ? `${times.length} sefer` : "Boş bırakırsan bu gün için “sefer bilgisi yayımlanmamış” görünür."}
				{invalid.length > 0 && <span className="font-bold text-danger"> Anlaşılmayan: {invalid.join(", ")}</span>}
			</p>
			<div className="flex flex-wrap items-center gap-3">
				<button type="button" className="btn btn-primary" onClick={save} disabled={action.busy || invalid.length > 0 || !dirty}>
					{DAYS.find((d) => d.id === day).label} seferlerini kaydet
				</button>
				<ActionStatus action={action} />
			</div>
		</section>
	);
}
