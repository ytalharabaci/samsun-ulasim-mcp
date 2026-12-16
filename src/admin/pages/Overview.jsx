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
			<h1>Durum</h1>

			<section className="section" aria-labelledby="veri">
				<h2 id="veri">Veri</h2>
				{status.loading && !status.data && <Loading />}
				{status.error && <p className="notice error">{status.error.message}</p>}
				{status.data && (
					<dl className="facts">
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

			<section className="section" aria-labelledby="ice-aktar">
				<h2 id="ice-aktar">Kaynaktan yeniden yükle</h2>
				<p className="hint">
					R2'deki <code>data/bundle.json</code> ilk parse çıktısıdır.{" "}
					{bundle.data &&
						(bundle.data.missing ? "Henüz R2'ye yüklenmemiş." : `${sizeText(bundle.data.size)}, ${dateText(bundle.data.uploaded)} tarihinde yüklendi.`)}
				</p>
				<div className="adm-actions">
					<button type="button" className="btn ghost" onClick={importFromR2} disabled={action.busy || bundle.data?.missing}>
						R2'den içe aktar
					</button>
				</div>
			</section>

			<section className="section" aria-labelledby="yedekler">
				<h2 id="yedekler">Yedekler</h2>
				<div className="adm-actions">
					<button type="button" className="btn" onClick={backup} disabled={action.busy}>
						Şimdi yedekle
					</button>
					<a className="btn ghost" href={EXPORT_URL} download>
						JSON olarak indir
					</a>
				</div>
				<ActionStatus action={action} />
				{backups.error && <p className="notice error">{backups.error.message}</p>}
				{backups.data?.results.length === 0 && <p className="notice">Henüz yedek yok. İlk yedeği yukarıdan al.</p>}
				{backups.data?.results.length > 0 && (
					<div className="adm-table-wrap">
						<table className="adm-table">
							<thead>
								<tr>
									<th scope="col">Tarih</th>
									<th scope="col">Alan</th>
									<th scope="col" className="num">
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
										<td className="truncate">{b.by || "—"}</td>
										<td className="num">{sizeText(b.size)}</td>
										<td className="end">
											<button type="button" className="link-btn" onClick={() => restore(b)} disabled={action.busy}>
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
