import { useMemo, useState } from "react";
import { Link } from "wouter";
import { LineBadge } from "../../components/ui/LineBadge.jsx";
import { CATEGORY_LABEL } from "../../lines.js";
import { tl } from "../../lib.js";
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
			<h1 className="text-2xl font-bold">Hatlar</h1>
			<div className="flex flex-wrap items-end gap-x-6 gap-y-2 [&>.field]:max-w-96 [&>.field]:flex-[1_1_16rem]">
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
				<label className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold [&>input]:size-5 [&>input]:accent-brand">
					<input type="checkbox" name="seferi-yok" checked={onlyEmpty} onChange={(e) => setOnlyEmpty(e.target.checked)} />
					Yalnız seferi olmayanlar
				</label>
			</div>

			{list.loading && <Loading />}
			{list.error && <p className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-ink">{list.error.message}</p>}
			{list.data && rows.length === 0 && <p className="rounded-lg border border-line bg-surface-2 px-4 py-3 text-ink-2">Aramaya uyan hat yok. Filtreyi temizlemeyi dene.</p>}
			{rows.length > 0 && (
				<div className="overflow-x-auto rounded-lg border border-line bg-surface">
					<table className="data-table">
						<caption className="sr-only">{rows.length} hat</caption>
						<thead>
							<tr>
								<th scope="col">Hat</th>
								<th scope="col">Tür</th>
								<th scope="col" className="text-right whitespace-nowrap tabular-nums">
									Tam / İndirimli
								</th>
								<th scope="col" className="text-right whitespace-nowrap tabular-nums">
									Durak
								</th>
								<th scope="col" className="text-right whitespace-nowrap tabular-nums">
									Sefer
								</th>
							</tr>
						</thead>
						<tbody>
							{rows.map((l) => (
								<tr key={l.id}>
									<th scope="row">
										<Link href={`/hatlar/${l.id}`} className="flex min-h-11 items-center gap-2.5 text-ink no-underline hover:[&>span:last-child]:underline">
											<LineBadge item={l} />
											<span>{l.name}</span>
										</Link>
									</th>
									<td>{CATEGORY_LABEL[l.category] ?? l.category}</td>
									<td className="text-right whitespace-nowrap tabular-nums">{l.fare_full == null ? <span className="text-sm text-ink-2">Genel tarife</span> : `${tl(l.fare_full)} / ${tl(l.fare_reduced)}`}</td>
									<td className="text-right whitespace-nowrap tabular-nums">{l.stop_count}</td>
									<td className="text-right whitespace-nowrap tabular-nums">{l.departure_count || <span className="font-bold text-danger">Yok</span>}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</>
	);
}
