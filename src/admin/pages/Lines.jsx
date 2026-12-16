import { useMemo, useState } from "react";
import { Link } from "wouter";
import { LineBadge } from "../../components.jsx";
import { CATEGORY_LABEL, tl } from "../../lib.js";
import { adminApi } from "../api.js";
import { Loading } from "../ui.jsx";
import { useLoad } from "../util.js";

const lower = (s) => s.toLocaleLowerCase("tr-TR");

export default function Lines() {
	const list = useLoad(() => adminApi.lines());
	const [query, setQuery] = useState("");
	const [onlyEmpty, setOnlyEmpty] = useState(false);

	const rows = useMemo(() => {
		const q = lower(query.trim());
		return (list.data?.results ?? []).filter(
			(l) => (!q || lower(`${l.code} ${l.name} ${l.id}`).includes(q)) && (!onlyEmpty || l.departure_count === 0),
		);
	}, [list.data, query, onlyEmpty]);

	return (
		<>
			<h1>Hatlar</h1>
			<div className="adm-filters">
				<div className="field">
					<label htmlFor="hat-ara">Hat ara</label>
					<input
						id="hat-ara"
						name="hat-ara"
						type="search"
						autoComplete="off"
						placeholder="Kod, ad ya da numara…"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
					/>
				</div>
				<label className="adm-check">
					<input type="checkbox" name="seferi-yok" checked={onlyEmpty} onChange={(e) => setOnlyEmpty(e.target.checked)} />
					Yalnız seferi olmayanlar
				</label>
			</div>

			{list.loading && <Loading />}
			{list.error && <p className="notice error">{list.error.message}</p>}
			{list.data && rows.length === 0 && <p className="notice">Aramaya uyan hat yok. Filtreyi temizlemeyi dene.</p>}
			{rows.length > 0 && (
				<div className="adm-table-wrap">
					<table className="adm-table">
						<caption className="sr-only">{rows.length} hat</caption>
						<thead>
							<tr>
								<th scope="col">Hat</th>
								<th scope="col">Tür</th>
								<th scope="col" className="num">
									Tam / İndirimli
								</th>
								<th scope="col" className="num">
									Durak
								</th>
								<th scope="col" className="num">
									Sefer
								</th>
							</tr>
						</thead>
						<tbody>
							{rows.map((l) => (
								<tr key={l.id}>
									<th scope="row">
										<Link href={`/hatlar/${l.id}`} className="adm-line-link">
											<LineBadge line={l} />
											<span>{l.name}</span>
										</Link>
									</th>
									<td>{CATEGORY_LABEL[l.category] ?? l.category}</td>
									<td className="num">{l.fare_full == null ? <span className="hint">Genel tarife</span> : `${tl(l.fare_full)} / ${tl(l.fare_reduced)}`}</td>
									<td className="num">{l.stop_count}</td>
									<td className="num">{l.departure_count || <span className="adm-flag">Yok</span>}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</>
	);
}
