import { useDeferredValue, useState } from "react";
import { adminApi } from "../api.js";
import StopForm from "../parts/StopForm.jsx";
import { Loading, Notice } from "../ui.jsx";
import { useLoad } from "../util.js";

const count = new Intl.NumberFormat("tr-TR");
const coordText = (s) => (s.lat == null ? null : `${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}`);

/** Durak listesi: arama, sayfalama, ekleme ve düzenleme. Hatlar durağı yalnızca bu tablodan seçer. */
export default function Stops() {
	const [q, setQ] = useState("");
	const query = useDeferredValue(q.trim());
	const [page, setPage] = useState(1);
	// null | { code: null } (yeni) | { code: "32582" } (düzenle)
	const [editing, setEditing] = useState(() => (new URLSearchParams(location.search).has("yeni") ? { code: null } : null));
	const list = useLoad(() => adminApi.stops(query, page), [query, page]);

	const data = list.data;
	const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
	const done = () => {
		setEditing(null);
		list.reload();
	};

	return (
		<>
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold">Duraklar</h1>
					<p className="text-sm text-ink-2">Ad ve konum değişikliği durağı kullanan bütün hatlara yansır.</p>
				</div>
				<button type="button" className="btn btn-primary" onClick={() => setEditing({ code: null })}>
					Yeni durak
				</button>
			</div>

			{editing && <StopForm key={editing.code ?? "yeni"} code={editing.code} onDone={done} onCancel={() => setEditing(null)} />}

			<div className="field max-w-md">
				<label htmlFor="durak-ara">Durak arayın</label>
				<input
					id="durak-ara"
					name="durak-ara"
					type="search"
					autoComplete="off"
					placeholder="Ad ya da kod…"
					value={q}
					onChange={(e) => {
						setQ(e.target.value);
						setPage(1);
					}}
				/>
			</div>

			{list.loading && !data && <Loading />}
			{list.error && <Notice tone="error">{list.error.message}</Notice>}
			{data && data.results.length === 0 && <Notice>Aramaya uyan durak yok.</Notice>}
			{data && data.results.length > 0 && (
				<>
					<div className="overflow-x-auto rounded-lg border border-line bg-surface">
						<table className="data-table">
							<caption className="sr-only">{count.format(data.total)} durak</caption>
							<thead>
								<tr>
									<th scope="col">Kod</th>
									<th scope="col">Ad</th>
									<th scope="col">Konum</th>
									<th scope="col" className="text-right">
										Hat
									</th>
									<th scope="col">
										<span className="sr-only">İşlem</span>
									</th>
								</tr>
							</thead>
							<tbody>
								{data.results.map((s) => (
									<tr key={s.code} data-selected={editing?.code === s.code || undefined} className="data-[selected]:bg-brand-soft">
										<td className="tabular-nums" translate="no">
											{s.code}
										</td>
										<th scope="row">{s.name}</th>
										<td className="tabular-nums">{coordText(s) ?? <span className="font-bold text-danger">Yok</span>}</td>
										<td className="text-right tabular-nums">{s.line_count}</td>
										<td className="text-right">
											<button type="button" className="link min-h-11 font-semibold" onClick={() => setEditing({ code: s.code })} aria-label={`${s.name} durağını düzenleyin`}>
												Düzenle
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
					<nav aria-label="Sayfalar" className="flex flex-wrap items-center gap-3">
						<button type="button" className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
							Önceki
						</button>
						<span className="text-sm text-ink-2 tabular-nums">
							{count.format((page - 1) * data.pageSize + 1)}–{count.format(Math.min(page * data.pageSize, data.total))} / {count.format(data.total)}
						</span>
						<button type="button" className="btn btn-secondary btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
							Sonraki
						</button>
					</nav>
				</>
			)}
		</>
	);
}
