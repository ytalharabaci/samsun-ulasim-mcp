import { adminApi, EXPORT_URL } from "../api.js";
import { ActionStatus, Loading } from "../ui.jsx";
import { dateText, sizeText, useAction, useLoad } from "../util.js";

const count = new Intl.NumberFormat("tr-TR");

export default function Overview() {
	const status = useLoad(() => adminApi.status());
	const bundle = useLoad(() => adminApi.bundle());
	const backups = useLoad(() => adminApi.backups());
	const action = useAction();

	const refresh = () => {
		status.reload();
		backups.reload();
	};

	async function importFromR2() {
		if (!window.confirm("D1'deki tüm veri R2'deki bundle ile değiştirilecek. Panelden yapılan değişiklikler kaybolur. Devam edilsin mi?")) return;
		const r = await action.run(() => adminApi.importFromR2(), (r) => `İçe aktarıldı: ${count.format(r.lines)} hat, ${count.format(r.departures)} sefer.`);
		if (r) refresh();
	}

	async function backup() {
		const r = await action.run(() => adminApi.createBackup(), "Yedek R2'ye kaydedildi.");
		if (r) backups.reload();
	}

	async function restore({ key, uploaded }) {
		if (!window.confirm(`${dateText(uploaded)} tarihli yedek geri yüklensin mi? Önce mevcut hâlin yedeği alınır.`)) return;
		const r = await action.run(() => adminApi.restore(key), "Yedek geri yüklendi. Önceki hâl de yedeklendi.");
		if (r) refresh();
	}

	return (
		<>
			<h1 className="text-2xl font-bold">Durum</h1>

			<section className="space-y-3" aria-labelledby="veri">
				<h2 className="text-lg font-bold" id="veri">Veri</h2>
				{status.loading && !status.data && <Loading />}
				{status.error && <p className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-ink">{status.error.message}</p>}
				{status.data && (
					<dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 [&>dd]:font-semibold [&>dd]:tabular-nums [&>dt]:text-ink-2">
						<dt>Hat</dt>
						<dd>{count.format(status.data.lines)}</dd>
						<dt>Durak</dt>
						<dd>{count.format(status.data.stops)}</dd>
						<dt>Sefer</dt>
						<dd>{count.format(status.data.departures)}</dd>
						<dt>Tramvay istasyonu</dt>
						<dd>{status.data.tram_stations || "Henüz girilmedi"}</dd>
						<dt>Veri sürümü</dt>
						<dd>{status.data.settings.data_version}</dd>
						<dt>Son içe aktarma</dt>
						<dd>{dateText(status.data.settings.last_import)}</dd>
					</dl>
				)}
			</section>

			<section className="space-y-3" aria-labelledby="ice-aktar">
				<h2 className="text-lg font-bold" id="ice-aktar">Kaynaktan yeniden yükle</h2>
				<p className="text-sm text-ink-2">
					R2'deki <code className="rounded-sm bg-brand-soft px-1 text-[0.9em]">data/bundle.json</code> ilk parse çıktısıdır.{" "}
					{bundle.data &&
						(bundle.data.missing ? "Henüz R2'ye yüklenmemiş." : `${sizeText(bundle.data.size)}, ${dateText(bundle.data.uploaded)} tarihinde yüklendi.`)}
				</p>
				<div className="flex flex-wrap items-center gap-3">
					<button type="button" className="btn btn-secondary" onClick={importFromR2} disabled={action.busy || bundle.data?.missing}>
						R2'den içe aktar
					</button>
				</div>
			</section>

			<section className="space-y-3" aria-labelledby="yedekler">
				<h2 className="text-lg font-bold" id="yedekler">Yedekler</h2>
				<div className="flex flex-wrap items-center gap-3">
					<button type="button" className="btn btn-primary" onClick={backup} disabled={action.busy}>
						Şimdi yedekle
					</button>
					<a className="btn btn-secondary" href={EXPORT_URL} download>
						JSON olarak indir
					</a>
				</div>
				<ActionStatus action={action} />
				{backups.error && <p className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-ink">{backups.error.message}</p>}
				{backups.data?.results.length === 0 && <p className="rounded-lg border border-line bg-surface-2 px-4 py-3 text-ink-2">Henüz yedek yok. İlk yedeği yukarıdan al.</p>}
				{backups.data?.results.length > 0 && (
					<div className="overflow-x-auto rounded-lg border border-line bg-surface">
						<table className="data-table">
							<thead>
								<tr>
									<th scope="col">Tarih</th>
									<th scope="col">Alan</th>
									<th scope="col" className="text-right whitespace-nowrap tabular-nums">
										Boyut
									</th>
									<th scope="col">
										<span className="sr-only">İşlem</span>
									</th>
								</tr>
							</thead>
							<tbody>
								{backups.data.results.map((b) => (
									<tr key={b.key}>
										<td>{dateText(b.uploaded)}</td>
										<td className="max-w-64 truncate">{b.by || "—"}</td>
										<td className="text-right whitespace-nowrap tabular-nums">{sizeText(b.size)}</td>
										<td className="text-right">
											<button type="button" className="link min-h-11 font-semibold disabled:opacity-50" onClick={() => restore(b)} disabled={action.busy}>
												Geri yükle
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</section>
		</>
	);
}
