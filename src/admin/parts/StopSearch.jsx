import { useState } from "react";
import { adminApi } from "../api.js";

/** Ad ya da koda göre durak arar; seçilen durak çağırana verilir. */
export default function StopSearch({ onPick }) {
	const [query, setQuery] = useState("");
	const [state, setState] = useState({ results: null, error: null });

	async function search(e) {
		e.preventDefault();
		if (!query.trim()) return;
		try {
			const { results } = await adminApi.searchStops(query.trim());
			setState({ results, error: null });
		} catch (err) {
			setState({ results: null, error: err.message });
		}
	}

	return (
		<div className="space-y-2">
			<form className="form-compact flex min-w-0 flex-1 items-center gap-2 [&>input]:flex-1" onSubmit={search} role="search">
				<label className="sr-only" htmlFor="durak-ara">
					Eklenecek durağı ara
				</label>
				<input
					id="durak-ara"
					name="durak-ara"
					type="search"
					placeholder="Durak adı ya da kodu…"
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					autoComplete="off"
				/>
				<button type="submit" className="btn btn-secondary btn-sm">
					Durak ara
				</button>
			</form>
			{state.error && <p className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-ink">{state.error}</p>}
			{state.results?.length === 0 && <p className="text-sm text-ink-2">Bu aramaya uyan durak yok.</p>}
			{state.results?.length > 0 && (
				<ul className="divide-y divide-line [&>li]:flex [&>li]:items-center [&>li]:gap-3 [&>li]:py-1.5 max-h-72 overflow-y-auto [&>li]:justify-between" aria-label="Arama sonuçları">
					{state.results.map((s) => (
						<li key={s.code}>
							<span>
								{s.name} <span className="text-sm text-ink-2">{s.code}</span>
							</span>
							<button type="button" className="link min-h-11 font-semibold disabled:opacity-50" onClick={() => onPick(s)}>
								Sona ekle
							</button>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
