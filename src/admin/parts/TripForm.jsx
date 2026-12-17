import { useState } from "react";
import { adminApi } from "../api.js";
import { ActionStatus } from "../ui.jsx";
import { useAction } from "../util.js";

const LINES = ["H1", "H2", "H3", "H4"];
const empty = { line: "H1", depart: "", arrive: "", airlines: "", flights: "" };

/** Seçili güne havalimanı servisi seferi ekler. Saatler kaynak sitedeki sefer listesinden elle girilir. */
export default function TripForm({ date, onSaved }) {
	const [form, setForm] = useState(empty);
	const [problem, setProblem] = useState(null);
	const action = useAction();
	const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

	async function save(e) {
		e.preventDefault();
		if (!form.depart) return setProblem("Kalkış saati gerekli.");
		if (form.arrive && form.arrive <= form.depart) return setProblem("Varış, kalkıştan sonra olmalı.");
		setProblem(null);
		if (await action.run(() => adminApi.addAirportTrip({ ...form, date }), "Sefer eklendi.")) {
			setForm({ ...empty, line: form.line });
			onSaved();
		}
	}

	return (
		<form className="space-y-3" onSubmit={save} aria-labelledby="sefer-ekle">
			<h2 className="text-lg font-bold" id="sefer-ekle">
				Sefer ekle
			</h2>
			<div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] items-end gap-4">
				<div className="field">
					<label htmlFor="sefer-hat">Hat</label>
					<select id="sefer-hat" name="hat" value={form.line} onChange={set("line")}>
						{LINES.map((l) => (
							<option key={l}>{l}</option>
						))}
					</select>
				</div>
				<div className="field">
					<label htmlFor="sefer-kalkis">Kalkış</label>
					<input id="sefer-kalkis" name="kalkis" type="time" value={form.depart} onChange={set("depart")} required />
				</div>
				<div className="field">
					<label htmlFor="sefer-varis">Varış</label>
					<input id="sefer-varis" name="varis" type="time" value={form.arrive} onChange={set("arrive")} />
				</div>
				<div className="field">
					<label htmlFor="sefer-firma">Uçak firması</label>
					<input id="sefer-firma" name="firma" value={form.airlines} onChange={set("airlines")} placeholder="THY / PEGASUS…" autoComplete="off" />
				</div>
				<div className="field">
					<label htmlFor="sefer-ucus">Uçuş saatleri</label>
					<input id="sefer-ucus" name="ucus" value={form.flights} onChange={set("flights")} placeholder="14:20 / 15:05…" autoComplete="off" />
				</div>
			</div>
			{problem && (
				<p className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-ink" role="alert">
					{problem}
				</p>
			)}
			<div className="flex flex-wrap items-center gap-3">
				<button type="submit" className="btn btn-primary" disabled={action.busy}>
					Seferi ekle
				</button>
				<ActionStatus action={action} />
			</div>
		</form>
	);
}
