import { lazy, Suspense, useState } from "react";
import { Link } from "wouter";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { adminApi } from "../api.js";
import { ActionStatus, Loading, Notice } from "../ui.jsx";
import { isValidStopCode, parseCoord, useAction, useLoad, useUnsavedWarning } from "../util.js";

const StopMap = lazy(() => import("./StopMap.jsx"));
const fmt = (n) => (n == null ? "" : String(Number(n.toFixed(6))));

/**
 * Durak ekleme (code = null) ya da düzenleme. Konum alanlara yazılır ya da haritada tıklanarak/sürüklenerek seçilir.
 * @param {{ code: string | null, onDone: () => void, onCancel: () => void }} props
 */
export default function StopForm({ code, onDone, onCancel }) {
	const isNew = code == null;
	const existing = useLoad(() => (isNew ? Promise.resolve(null) : adminApi.stop(code)), [code]);
	if (!isNew && existing.error) return <Notice tone="error">{existing.error.message}</Notice>;
	if (!isNew && !existing.data) return <Loading />;
	return <Form initial={existing.data} isNew={isNew} onDone={onDone} onCancel={onCancel} />;
}

function Form({ initial, isNew, onDone, onCancel }) {
	const [form, setForm] = useState({
		code: initial?.code ?? "",
		name: initial?.name ?? "",
		lat: fmt(initial?.lat),
		lng: fmt(initial?.lng),
	});
	const [usedBy, setUsedBy] = useState(initial?.lines ?? []);
	const [tried, setTried] = useState(false); // hatalar ilk kaydetme denemesinden sonra görünür
	const [dirty, setDirty] = useState(false);
	useUnsavedWarning(dirty);
	const action = useAction();
	const set = (key) => (e) => {
		setForm({ ...form, [key]: e.target.value });
		setDirty(true);
	};

	const lat = parseCoord(form.lat, "lat");
	const lng = parseCoord(form.lng, "lng");
	// Alan kimliği → hata; sıra, odaklanılacak ilk hatayı belirler
	const errors = Object.fromEntries(
		[
			["durak-kod", isNew && !isValidStopCode(form.code) && "5 haneli bir kod girin."],
			["durak-ad", !form.name.trim() && "Durak adını girin."],
			["durak-enlem", lat.error || (lat.value == null && lng.value != null && "Boylamla birlikte enlem de girin.")],
			["durak-boylam", lng.error || (lng.value == null && lat.value != null && "Enlemle birlikte boylam da girin.")],
		].filter(([, e]) => e),
	);
	const shown = tried ? errors : {};
	const describe = (id) => (shown[id] ? { "aria-invalid": true, "aria-describedby": `${id}-hata` } : {});
	const position = lat.value != null && lng.value != null ? [lat.value, lng.value] : null;

	async function save(e) {
		e.preventDefault();
		setTried(true);
		const first = Object.keys(errors)[0];
		if (first) return document.getElementById(first)?.focus();
		const stop = { name: form.name.trim(), lat: lat.value, lng: lng.value };
		const ok = await action.run(() => (isNew ? adminApi.createStop({ code: form.code, ...stop }) : adminApi.saveStop(form.code, stop)), "Kaydedildi.");
		if (ok) {
			setDirty(false);
			onDone();
		}
	}

	async function remove() {
		if (!window.confirm(`${form.code} kodlu durak silinsin mi?`)) return;
		try {
			await adminApi.deleteStop(form.code);
			onDone();
		} catch (err) {
			if (err.data?.lines) setUsedBy(err.data.lines);
			action.run(() => Promise.reject(err));
		}
	}

	return (
		<form onSubmit={save} className="space-y-4 rounded-lg border border-line bg-surface p-4 shadow-sm sm:p-5" aria-labelledby="durak-form-baslik">
			<h2 id="durak-form-baslik" className="text-lg font-bold">
				{isNew ? "Yeni durak" : `${form.code} kodlu durak`}
			</h2>
			<div className="grid gap-4 sm:grid-cols-[8rem_minmax(0,1fr)]">
				<div className="field">
					<label htmlFor="durak-kod">Kod</label>
					<input id="durak-kod" name="kod" inputMode="numeric" maxLength={5} autoComplete="off" value={form.code} onChange={set("code")} readOnly={!isNew} className="read-only:bg-surface-2" {...describe("durak-kod")} />
					<FieldError id="durak-kod" message={shown["durak-kod"]} />
				</div>
				<div className="field">
					<label htmlFor="durak-ad">Ad</label>
					<input id="durak-ad" name="ad" autoComplete="off" value={form.name} onChange={set("name")} {...describe("durak-ad")} />
					<FieldError id="durak-ad" message={shown["durak-ad"]} />
				</div>
				<div className="field">
					<label htmlFor="durak-enlem">Enlem</label>
					<input id="durak-enlem" name="enlem" inputMode="decimal" autoComplete="off" placeholder="41,28…" value={form.lat} onChange={set("lat")} {...describe("durak-enlem")} />
					<FieldError id="durak-enlem" message={shown["durak-enlem"]} />
				</div>
				<div className="field">
					<label htmlFor="durak-boylam">Boylam</label>
					<input id="durak-boylam" name="boylam" inputMode="decimal" autoComplete="off" placeholder="36,33…" value={form.lng} onChange={set("lng")} {...describe("durak-boylam")} />
					<FieldError id="durak-boylam" message={shown["durak-boylam"]} />
				</div>
			</div>

			<div>
				<p className="mb-2 text-sm text-ink-2">Konumu seçmek için haritaya tıklayın ya da işaretçiyi sürükleyin.</p>
				<Suspense fallback={<Skeleton className="h-72 w-full" />}>
					<StopMap position={position} onPick={([la, ln]) => {
							setForm((f) => ({ ...f, lat: fmt(la), lng: fmt(ln) }));
							setDirty(true);
						}} />
				</Suspense>
			</div>

			{usedBy.length > 0 && (
				<div className="text-sm text-ink-2">
					<p>Bu durağı kullanan hatlar:</p>
					<ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
						{usedBy.map((l) => (
							<li key={l.id}>
								<Link href={`/hatlar/${l.id}`} className="link">
									{l.code || l.id} {l.name}
								</Link>
							</li>
						))}
					</ul>
				</div>
			)}

			<div className="flex flex-wrap items-center gap-3">
				<button type="submit" className="btn btn-primary" disabled={action.busy}>
					{isNew ? "Durağı ekleyin" : "Kaydedin"}
				</button>
				<button
					type="button"
					className="btn btn-secondary"
					onClick={() => (!dirty || window.confirm("Kaydedilmemiş değişiklikler silinsin mi?")) && onCancel()}
				>
					Vazgeçin
				</button>
				{!isNew && (
					<button type="button" className="btn btn-danger ml-auto" onClick={remove} disabled={action.busy}>
						Durağı silin
					</button>
				)}
				<ActionStatus action={action} />
			</div>
		</form>
	);
}

function FieldError({ id, message }) {
	if (!message) return null;
	return (
		<p id={`${id}-hata`} className="text-sm font-semibold text-danger">
			{message}
		</p>
	);
}
