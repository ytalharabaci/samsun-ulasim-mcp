import { useMemo, useState } from "react";
import { adminApi } from "../api.js";
import { ActionStatus, FieldError, Loading, Notice } from "../ui.jsx";
import { fromLocalInput, toLocalInput, useAction, useLoad, useUnsavedWarning } from "../util.js";

const ACCEPT = "image/jpeg,image/png,image/webp";
const MAX_BYTES = 1024 * 1024;

/**
 * Duyuru ekleme (id = null) ya da düzenleme. Kapak görseli seçilirse kayıttan sonra yüklenir.
 * @param {{ id: number | null, onSaved: (a: { id: number }) => void, onDeleted: () => void, onCancel: () => void }} props
 */
export default function AnnouncementForm({ id, onSaved, onDeleted, onCancel }) {
	const existing = useLoad(() => (id == null ? Promise.resolve(null) : adminApi.announcement(id)), [id]);
	const lines = useLoad(() => adminApi.lines());
	if (id != null && existing.error) return <Notice tone="error">{existing.error.message}</Notice>;
	if ((id != null && !existing.data) || !lines.data) return <Loading />;
	return <Form initial={existing.data} lines={lines.data.results} onSaved={onSaved} onDeleted={onDeleted} onCancel={onCancel} />;
}

function Form({ initial, lines, onSaved, onDeleted, onCancel }) {
	const isNew = !initial;
	const [form, setForm] = useState({
		title: initial?.title ?? "",
		summary: initial?.summary ?? "",
		body: initial?.body ?? "",
		lineCode: initial?.lineCode ?? "",
		published: initial?.published ?? false,
		publishedAt: toLocalInput(initial?.publishedAt ?? new Date()),
	});
	const [file, setFile] = useState(null);
	const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? null);
	const [tried, setTried] = useState(false);
	const [dirty, setDirty] = useState(false);
	useUnsavedWarning(dirty);
	const action = useAction();

	const codes = useMemo(() => [...new Set(lines.map((l) => l.code).filter(Boolean))].sort((a, b) => a.localeCompare(b, "tr", { numeric: true })), [lines]);
	const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

	const set = (key) => (e) => {
		setForm({ ...form, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
		setDirty(true);
	};

	const publishedAt = fromLocalInput(form.publishedAt);
	const errors = Object.fromEntries(
		[
			["duyuru-baslik", !form.title.trim() && "Başlığı girin."],
			["duyuru-ozet", !form.summary.trim() && "Kısa bir özet girin."],
			["duyuru-metin", !form.body.trim() && "Duyuru metnini girin."],
			["duyuru-tarih", !publishedAt && "Geçerli bir tarih ve saat seçin."],
			["duyuru-gorsel", file && !ACCEPT.split(",").includes(file.type) && "Görsel JPEG, PNG veya WebP olmalı."],
			["duyuru-gorsel", file && file.size > MAX_BYTES && "Görsel en fazla 1 MB olabilir."],
		].filter(([, e]) => e),
	);
	const shown = tried ? errors : {};
	const describe = (fieldId) => (shown[fieldId] ? { "aria-invalid": true, "aria-describedby": `${fieldId}-hata` } : {});

	async function save(e) {
		e.preventDefault();
		setTried(true);
		const first = Object.keys(errors)[0];
		if (first) return document.getElementById(first)?.focus();
		const payload = {
			title: form.title.trim(),
			summary: form.summary.trim(),
			body: form.body.trim(),
			lineCode: form.lineCode || null,
			published: form.published,
			publishedAt,
		};
		const saved = await action.run(async () => {
			const a = isNew ? await adminApi.createAnnouncement(payload) : await adminApi.saveAnnouncement(initial.id, payload);
			if (file) await adminApi.uploadImage(a.id, file);
			return a;
		}, isNew ? "Duyuru eklendi." : "Kaydedildi.");
		if (saved) {
			setDirty(false);
			onSaved(saved);
		}
	}

	async function removeImage() {
		if (!window.confirm("Kapak görseli kaldırılsın mı?")) return;
		if (await action.run(() => adminApi.removeImage(initial.id), "Görsel kaldırıldı.")) setImageUrl(null);
	}

	async function remove() {
		if (!window.confirm(`"${initial.title}" duyurusu silinsin mi?`)) return;
		if (await action.run(() => adminApi.deleteAnnouncement(initial.id), "Silindi.")) onDeleted();
	}

	const shownImage = preview ?? imageUrl;

	return (
		<form onSubmit={save} className="space-y-4 rounded-lg border border-line bg-surface p-4 shadow-sm sm:p-5" aria-labelledby="duyuru-form-baslik">
			<h2 id="duyuru-form-baslik" className="text-lg font-bold">
				{isNew ? "Yeni duyuru" : "Duyuruyu düzenleyin"}
			</h2>

			<div className="field">
				<label htmlFor="duyuru-baslik">Başlık</label>
				<input id="duyuru-baslik" name="baslik" maxLength={120} autoComplete="off" value={form.title} onChange={set("title")} {...describe("duyuru-baslik")} />
				<FieldError id="duyuru-baslik" message={shown["duyuru-baslik"]} />
			</div>
			<div className="field">
				<label htmlFor="duyuru-ozet">Özet</label>
				<textarea id="duyuru-ozet" name="ozet" rows={2} maxLength={240} value={form.summary} onChange={set("summary")} {...describe("duyuru-ozet")} />
				<FieldError id="duyuru-ozet" message={shown["duyuru-ozet"]} />
			</div>
			<div className="field">
				<label htmlFor="duyuru-metin">Metin</label>
				<textarea id="duyuru-metin" name="metin" rows={8} maxLength={5000} value={form.body} onChange={set("body")} aria-describedby="duyuru-metin-ipucu" {...describe("duyuru-metin")} />
				<p id="duyuru-metin-ipucu" className="text-sm text-muted">
					Paragrafları boş bir satırla ayırın.
				</p>
				<FieldError id="duyuru-metin" message={shown["duyuru-metin"]} />
			</div>

			<div className="grid gap-4 sm:grid-cols-3">
				<div className="field">
					<label htmlFor="duyuru-hat">İlgili hat</label>
					<select id="duyuru-hat" name="hat" value={form.lineCode} onChange={set("lineCode")}>
						<option value="">Hat yok (genel duyuru)</option>
						{codes.map((c) => (
							<option key={c} value={c}>
								{c}
							</option>
						))}
					</select>
				</div>
				<div className="field">
					<label htmlFor="duyuru-tarih">Yayın tarihi (İstanbul saati)</label>
					<input id="duyuru-tarih" name="tarih" type="datetime-local" value={form.publishedAt} onChange={set("publishedAt")} {...describe("duyuru-tarih")} />
					<FieldError id="duyuru-tarih" message={shown["duyuru-tarih"]} />
				</div>
				<label className="flex min-h-11 items-center gap-2 self-end font-semibold">
					<input type="checkbox" name="yayinda" checked={form.published} onChange={set("published")} className="size-5 accent-[var(--brand)]" />
					Yayında
				</label>
			</div>

			<div className="field">
				<label htmlFor="duyuru-gorsel">Kapak görseli</label>
				{shownImage && <img src={shownImage} alt="" width="320" height="180" className="aspect-video w-full max-w-xs rounded-md border border-line object-cover" />}
				<input
					id="duyuru-gorsel"
					name="gorsel"
					type="file"
					accept={ACCEPT}
					onChange={(e) => {
						setFile(e.target.files?.[0] ?? null);
						setDirty(true);
					}}
					aria-describedby="duyuru-gorsel-ipucu"
					{...describe("duyuru-gorsel")}
				/>
				<p id="duyuru-gorsel-ipucu" className="text-sm text-muted">
					JPEG, PNG ya da WebP, en fazla 1 MB. 16:9 oranında görünür.
				</p>
				<FieldError id="duyuru-gorsel" message={shown["duyuru-gorsel"]} />
				{imageUrl && !file && (
					<button type="button" className="btn btn-secondary btn-sm self-start" onClick={removeImage} disabled={action.busy}>
						Görseli kaldırın
					</button>
				)}
			</div>

			<div className="flex flex-wrap items-center gap-3">
				<button type="submit" className="btn btn-primary" disabled={action.busy}>
					{isNew ? "Duyuruyu ekleyin" : "Kaydedin"}
				</button>
				<button type="button" className="btn btn-secondary" onClick={() => (!dirty || window.confirm("Kaydedilmemiş değişiklikler silinsin mi?")) && onCancel()}>
					Vazgeçin
				</button>
				{!isNew && (
					<button type="button" className="btn btn-danger ml-auto" onClick={remove} disabled={action.busy}>
						Duyuruyu silin
					</button>
				)}
				<ActionStatus action={action} />
			</div>
		</form>
	);
}
