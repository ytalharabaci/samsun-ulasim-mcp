import { useState } from "react";
import { adminApi } from "../api.js";
import { ActionStatus } from "../ui.jsx";
import { move, useAction } from "../util.js";
import StopSearch from "./StopSearch.jsx";

/** Durak sırası: yukarı/aşağı ile taşı, çıkar, aramadan ekle. Ad düzeltmesi doğrudan durağa kaydedilir. */
export default function StopsEditor({ lineId, initial, onSaved }) {
	const [stops, setStops] = useState(initial);
	const [dirty, setDirty] = useState(false);
	const [editing, setEditing] = useState(null);
	const action = useAction();

	const change = (next) => {
		setStops(next);
		setDirty(true);
	};

	async function save() {
		const ok = await action.run(
			() => adminApi.saveStops(
				lineId,
				stops.map((s) => s.code),
			),
			(r) => `Durak sırası kaydedildi (${r.count} durak).`,
		);
		if (ok) {
			setDirty(false);
			onSaved();
		}
	}

	async function rename(stop, name) {
		const ok = await action.run(() => adminApi.saveStop(stop.code, { name, lat: stop.lat, lng: stop.lng }), `${stop.code} adı güncellendi.`);
		if (ok) {
			setStops(stops.map((s) => (s.code === stop.code ? { ...s, name } : s)));
			setEditing(null);
		}
	}

	return (
		<section className="section" aria-labelledby="duraklar">
			<h2 id="duraklar">Durak sırası</h2>
			<p className="hint">Ad düzeltmesi durağı kullanan bütün hatlara yansır.</p>
			{stops.length === 0 && <p className="notice">Bu hatta durak yok. Aşağıdan arayıp ekle.</p>}
			<ol className="adm-stops">
				{stops.map((s, i) => (
					<li key={`${s.code}-${i}`}>
						<span className="adm-seq">{i + 1}</span>
						{editing === i ? (
							<RenameForm stop={s} busy={action.busy} onSave={(name) => rename(s, name)} onCancel={() => setEditing(null)} />
						) : (
							<span className="adm-stop-name">
								{s.name} <span className="hint" translate="no">{s.code}</span>
							</span>
						)}
						<span className="adm-row-tools">
							<button type="button" className="adm-tool" onClick={() => setEditing(i)} aria-label={`${s.name} adını düzelt`}>
								Ad
							</button>
							<button type="button" className="adm-tool" onClick={() => change(move(stops, i, -1))} disabled={i === 0} aria-label={`${s.name} yukarı`}>
								↑
							</button>
							<button
								type="button"
								className="adm-tool"
								onClick={() => change(move(stops, i, 1))}
								disabled={i === stops.length - 1}
								aria-label={`${s.name} aşağı`}
							>
								↓
							</button>
							<button type="button" className="adm-tool danger" onClick={() => change(stops.filter((_, j) => j !== i))} aria-label={`${s.name} çıkar`}>
								×
							</button>
						</span>
					</li>
				))}
			</ol>
			<StopSearch onPick={(stop) => change([...stops, stop])} />
			<div className="adm-actions">
				<button type="button" className="btn" onClick={save} disabled={action.busy || !dirty}>
					Durak sırasını kaydet
				</button>
				{dirty && <span className="hint">Kaydedilmemiş değişiklik var.</span>}
				<ActionStatus action={action} />
			</div>
		</section>
	);
}

function RenameForm({ stop, busy, onSave, onCancel }) {
	const [name, setName] = useState(stop.name);
	return (
		<form
			className="adm-inline"
			onSubmit={(e) => {
				e.preventDefault();
				if (name.trim()) onSave(name.trim());
			}}
		>
			<label className="sr-only" htmlFor={`ad-${stop.code}`}>
				{stop.code} yeni adı
			</label>
			<input id={`ad-${stop.code}`} name="durak-adi" value={name} onChange={(e) => setName(e.target.value)} autoFocus autoComplete="off" />
			<button type="submit" className="btn small" disabled={busy}>
				Kaydet
			</button>
			<button type="button" className="link-btn" onClick={onCancel}>
				Vazgeç
			</button>
		</form>
	);
}
