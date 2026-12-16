import { useState } from "react";
import { Link } from "wouter";
import { adminApi } from "../api.js";
import { ActionStatus } from "../ui.jsx";
import { move, useAction, useUnsavedWarning } from "../util.js";
import StopSearch from "./StopSearch.jsx";

/** Durak sırası: yukarı/aşağı ile taşı, çıkar, aramadan ekle. Ad düzeltmesi doğrudan durağa kaydedilir. */
export default function StopsEditor({ lineId, initial, onSaved }) {
	const [stops, setStops] = useState(initial);
	const [dirty, setDirty] = useState(false);
	useUnsavedWarning(dirty);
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
		<section className="space-y-3" aria-labelledby="duraklar">
			<h2 className="text-lg font-bold" id="duraklar">Durak sırası</h2>
			<p className="text-sm text-ink-2">Ad düzeltmesi durağı kullanan bütün hatlara yansır.</p>
			{stops.length === 0 && <p className="rounded-lg border border-line bg-surface-2 px-4 py-3 text-ink-2">Bu hatta durak yok. Aşağıdan arayıp ekle.</p>}
			<ol className="divide-y divide-line [&>li]:flex [&>li]:items-center [&>li]:gap-3 [&>li]:py-1.5">
				{stops.map((s, i) => (
					<li key={`${s.code}-${i}`}>
						<span className="w-8 flex-none text-right text-muted tabular-nums">{i + 1}</span>
						{editing === i ? (
							<RenameForm stop={s} busy={action.busy} onSave={(name) => rename(s, name)} onCancel={() => setEditing(null)} />
						) : (
							<span className="min-w-0">
								{s.name} <span className="text-sm text-ink-2" translate="no">{s.code}</span>
							</span>
						)}
						<span className="ml-auto flex gap-1">
							<button type="button" className="tool-btn" onClick={() => setEditing(i)} aria-label={`${s.name} adını düzelt`}>
								Ad
							</button>
							<button type="button" className="tool-btn" onClick={() => change(move(stops, i, -1))} disabled={i === 0} aria-label={`${s.name} yukarı`}>
								↑
							</button>
							<button
								type="button"
								className="tool-btn"
								onClick={() => change(move(stops, i, 1))}
								disabled={i === stops.length - 1}
								aria-label={`${s.name} aşağı`}
							>
								↓
							</button>
							<button type="button" className="tool-btn tool-btn-danger" onClick={() => change(stops.filter((_, j) => j !== i))} aria-label={`${s.name} çıkar`}>
								×
							</button>
						</span>
					</li>
				))}
			</ol>
			<StopSearch onPick={(stop) => change([...stops, stop])} />
			<p className="text-sm text-ink-2">
				Aradığınız durak listede yok mu?{" "}
				<Link href="/duraklar?yeni=1" className="link">
					Yeni durak ekleyin
				</Link>
			</p>
			<div className="flex flex-wrap items-center gap-3">
				<button type="button" className="btn btn-primary" onClick={save} disabled={action.busy || !dirty}>
					Durak sırasını kaydet
				</button>
				{dirty && <span className="text-sm text-ink-2">Kaydedilmemiş değişiklik var.</span>}
				<ActionStatus action={action} />
			</div>
		</section>
	);
}

function RenameForm({ stop, busy, onSave, onCancel }) {
	const [name, setName] = useState(stop.name);
	return (
		<form
			className="form-compact flex min-w-0 flex-1 items-center gap-2 [&>input]:flex-1"
			onSubmit={(e) => {
				e.preventDefault();
				if (name.trim()) onSave(name.trim());
			}}
		>
			<label className="sr-only" htmlFor={`ad-${stop.code}`}>
				{stop.code} yeni adı
			</label>
			<input id={`ad-${stop.code}`} name="durak-adi" value={name} onChange={(e) => setName(e.target.value)} autoFocus autoComplete="off" />
			<button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
				Kaydet
			</button>
			<button type="button" className="link min-h-11 font-semibold disabled:opacity-50" onClick={onCancel}>
				Vazgeç
			</button>
		</form>
	);
}
