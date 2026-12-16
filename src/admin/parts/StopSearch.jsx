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
		<div className="adm-stop-search">
			<form className="adm-inline" onSubmit={search} role="search">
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
				<button type="submit" className="btn small ghost">
					Durak ara
				</button>
			</form>
			{state.error && <p className="notice error">{state.error}</p>}
			{state.results?.length === 0 && <p className="hint">Bu aramaya uyan durak yok.</p>}
			{state.results?.length > 0 && (
				<ul className="adm-results" aria-label="Arama sonuçları">
					{state.results.map((s) => (
						<li key={s.code}>
							<span>
								{s.name} <span className="hint">{s.code}</span>
							</span>
							<button type="button" className="link-btn" onClick={() => onPick(s)}>
								Sona ekle
							</button>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
