import { useEffect, useId, useMemo, useState } from "react";
import { api } from "../api.js";
import { ErrorNotice } from "../components.jsx";
import { routeName, tl, useAsync } from "../lib.js";

const TRAM_TIERS = [
	{ id: "1-24", label: "1–24 istasyon" },
	{ id: "1-42", label: "1–42 istasyon" },
	{ id: "kampus", label: "Kampüs içi" },
];

let seq = 0;
const newLeg = (patch = {}) => ({ key: ++seq, kind: "otobus", line: "", tram: "1-42", atMin: 0, ...patch });

export default function FareCalc() {
	const initialLine = new URLSearchParams(location.search).get("hat") ?? "";
	const [passenger, setPassenger] = useState("tam");
	const [legs, setLegs] = useState(() => [newLeg({ line: initialLine })]);
	const lines = useAsync(() => api.lines(), []);
	const tariff = useAsync(() => api.fares(), []);

	const ready = legs.every((l) => l.kind === "tramvay" || l.line);
	const plan = useMemo(
		() => ({
			passenger,
			legs: legs.map((l, i) => ({ ...(l.kind === "tramvay" ? { tram: l.tram } : { line: l.line }), atMin: i === 0 ? 0 : Number(l.atMin) || 0 })),
		}),
		[passenger, legs],
	);
	const planKey = JSON.stringify(plan);

	const [result, setResult] = useState({ data: null, error: null });
	useEffect(() => {
		if (!ready) return setResult({ data: null, error: null });
		let alive = true;
		api.calculate(plan).then(
			(data) => alive && setResult({ data, error: null }),
			(error) => alive && setResult({ data: null, error }),
		);
		return () => {
			alive = false;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [planKey, ready]);

	const update = (key, patch) => setLegs((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
	const remove = (key) => setLegs((ls) => ls.filter((l) => l.key !== key));
	const add = () =>
		setLegs((ls) => [...ls, newLeg({ kind: ls.at(-1)?.kind === "otobus" ? "tramvay" : "otobus", atMin: Math.min((Number(ls.at(-1)?.atMin) || 0) + 30, 600) })]);

	const rules = tariff.data?.aktarma;

	return (
		<>
			<header className="section">
				<h1>Ücret hesapla</h1>
				<p className="hint">
					Binişlerini sırayla ekle; aktarma indirimi kendiliğinden uygulanır.
					{rules && ` İlk binişten sonraki ${rules.ucretsizPencereDk} dakika içindeki ilk aktarma ücretsiz, daha pahalı hatta geçersen yalnızca fark alınır.`}
				</p>
			</header>

			<section className="section" aria-label="Yolcu tipi">
				<div className="segmented">
					{[
						["tam", "Tam"],
						["indirimli", "Öğrenci"],
					].map(([id, label]) => (
						<button key={id} type="button" aria-pressed={passenger === id} onClick={() => setPassenger(id)}>
							{label}
						</button>
					))}
				</div>
			</section>

			<section className="section" aria-label="Binişler">
				<ol className="legs">
					{legs.map((leg, i) => (
						<Leg key={leg.key} leg={leg} index={i} lines={lines.data?.results ?? []} onChange={(p) => update(leg.key, p)} onRemove={legs.length > 1 ? () => remove(leg.key) : null} />
					))}
				</ol>
				{legs.length < 4 && (
					<button type="button" className="btn ghost" onClick={add}>
						Aktarma ekle
					</button>
				)}
			</section>

			<section className="section" aria-live="polite" aria-label="Sonuç">
				{!ready && <p className="notice">Toplamı görmek için her otobüs binişinde bir hat seç.</p>}
				{result.error && <ErrorNotice error={result.error} />}
				{ready && result.data && (
					<>
						<div className="total">
							<span>Toplam</span>
							<strong>{tl(result.data.total)}</strong>
						</div>
						<ol className="steps">
							{result.data.steps.map((s, i) => (
								<li key={i}>
									<span className="amount">{tl(s.charged)}</span> {s.explanation}
								</li>
							))}
						</ol>
					</>
				)}
			</section>
		</>
	);
}

function Leg({ leg, index, lines, onChange, onRemove }) {
	const id = useId();
	const sorted = useMemo(() => [...lines].sort((a, b) => a.code.localeCompare(b.code, "tr", { numeric: true }) || a.id - b.id), [lines]);
	return (
		<li className="leg">
			<div className="leg-top">
				<span>{index === 0 ? "İlk biniş" : `${index}. aktarma`}</span>
				{onRemove && (
					<button type="button" className="link-btn" onClick={onRemove}>
						Kaldır
					</button>
				)}
			</div>

			<div className="segmented" aria-label="Araç">
				{[
					["otobus", "Otobüs"],
					["tramvay", "Tramvay"],
				].map(([k, label]) => (
					<button key={k} type="button" aria-pressed={leg.kind === k} onClick={() => onChange({ kind: k })}>
						{label}
					</button>
				))}
			</div>

			<div className={index > 0 ? "field-row" : undefined}>
				{leg.kind === "otobus" ? (
					<div className="field">
						<label htmlFor={`${id}-line`}>Hat</label>
						<select id={`${id}-line`} name="hat" value={leg.line} onChange={(e) => onChange({ line: e.target.value })}>
							<option value="">Hat seç</option>
							{sorted.map((l) => (
								<option key={l.id} value={String(l.id)}>
									{l.code} {routeName(l)}
								</option>
							))}
						</select>
					</div>
				) : (
					<div className="field">
						<label htmlFor={`${id}-tram`}>Kaç istasyon gideceksin?</label>
						<select id={`${id}-tram`} name="tramvay" value={leg.tram} onChange={(e) => onChange({ tram: e.target.value })}>
							{TRAM_TIERS.map((t) => (
								<option key={t.id} value={t.id}>
									{t.label}
								</option>
							))}
						</select>
					</div>
				)}
				{index > 0 && (
					<div className="field">
						<label htmlFor={`${id}-at`}>Kaç dk sonra?</label>
						<input id={`${id}-at`} name="dakika" autoComplete="off" type="number" inputMode="numeric" min="0" max="600" step="5" value={leg.atMin} onChange={(e) => onChange({ atMin: e.target.value })} />
					</div>
				)}
			</div>
		</li>
	);
}
