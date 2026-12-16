import { useState } from "react";
import { adminApi } from "../api.js";
import AnnouncementForm from "../parts/AnnouncementForm.jsx";
import { Loading, Notice } from "../ui.jsx";
import { announcementStatus, dateText, useLoad } from "../util.js";

const STATUS_CLASS = {
	Yayında: "bg-ok-soft text-ok",
	Zamanlanmış: "bg-accent-soft text-ink",
	Taslak: "bg-surface-2 text-ink-2",
};

/** Duyurular: liste, ekleme ve düzenleme. Yayındakiler ana sayfada, /duyurular'da, ilgili hat sayfasında ve MCP'de görünür. */
export default function Announcements() {
	const list = useLoad(() => adminApi.announcements());
	// null | { id: null } (yeni) | { id: 3 } (düzenle)
	const [editing, setEditing] = useState(null);
	const done = (saved) => {
		list.reload();
		// Kayıttan sonra form sunucudaki son hâliyle yeniden açılır (v: yeniden bağlama anahtarı)
		setEditing(saved?.id ? { id: saved.id, v: Date.now() } : null);
	};

	return (
		<>
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold">Duyurular</h1>
					<p className="text-sm text-ink-2">Yayındaki duyurular ana sayfada, duyurular sayfasında, ilgili hattın sayfasında ve Claude'da (MCP) görünür.</p>
				</div>
				<button type="button" className="btn btn-primary" onClick={() => setEditing({ id: null })}>
					Yeni duyuru
				</button>
			</div>

			{editing && (
				<AnnouncementForm key={`${editing.id ?? "yeni"}-${editing.v ?? 0}`} id={editing.id} onSaved={done} onDeleted={() => done(null)} onCancel={() => setEditing(null)} />
			)}

			{list.loading && !list.data && <Loading />}
			{list.error && <Notice tone="error">{list.error.message}</Notice>}
			{list.data &&
				(list.data.results.length === 0 ? (
					<Notice>Henüz duyuru yok. İlk duyuruyu “Yeni duyuru” ile ekleyin.</Notice>
				) : (
					<div className="overflow-x-auto rounded-lg border border-line bg-surface">
						<table className="data-table">
							<caption className="sr-only">{list.data.results.length} duyuru</caption>
							<thead>
								<tr>
									<th scope="col">Başlık</th>
									<th scope="col">Durum</th>
									<th scope="col">Yayın tarihi</th>
									<th scope="col">Hat</th>
								</tr>
							</thead>
							<tbody>
								{list.data.results.map((a) => {
									const status = announcementStatus(a);
									return (
										<tr key={a.id} data-selected={editing?.id === a.id || undefined} className="data-[selected]:bg-brand-soft">
											<td>
												<button type="button" className="link text-left font-semibold" onClick={() => setEditing({ id: a.id })}>
													{a.title}
												</button>
											</td>
											<td>
												<span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap ${STATUS_CLASS[status]}`}>{status}</span>
											</td>
											<td className="whitespace-nowrap">{dateText(a.publishedAt)}</td>
											<td>{a.lineCode ?? "—"}</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				))}
		</>
	);
}
