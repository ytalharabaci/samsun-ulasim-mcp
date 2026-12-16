import { useEffect, useId, useMemo, useState } from "react";
import { api } from "../api.js";
import { Card } from "../components/ui/Card.jsx";
import { ErrorNotice } from "../components/ui/EmptyState.jsx";
import { PageHeader } from "../components/ui/PageHeader.jsx";
import { Tabs } from "../components/ui/Tabs.jsx";
import { lineTitle } from "../lines.js";
import { tl, useAsync } from "../lib.js";

const TRAM_TIERS = [
	{ id: "1-24", label: "1–24 istasyon" },
	{ id: "1-42", label: "1–42 istasyon" },
	{ id: "kampus", label: "Kampüs içi" },
];
const PASSENGERS = [
	{ id: "tam", label: "Tam" },
	{ id: "indirimli", label: "Öğrenci" },
];
const VEHICLES = [
	{ id: "otobus", label: "Otobüs" },
	{ id: "tramvay", label: "Tramvay" },
];

let seq = 0;
const newLeg = (patch = {}) => ({ key: ++seq, kind: "otobus", line: "", tram: "1-42", atMin: 0, ...patch });

export default function FareCalc() {
	const [passenger, setPassenger] = useState("tam");
	const [legs, setLegs] = useState(() => [newLeg({ line: new URLSearchParams(location.search).get("hat") ?? "" })]);
	const lines = useAsync(() => api.lines(), []);
	const tariff = useAsync(() => api.fares(), []);

	useEffect(() => {
		document.title = "Ücret hesaplama · Samsun Ulaşım";
	}, []);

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
	const sortedLines = useMemo(
		() => [...(lines.data?.results ?? [])].sort((a, b) => a.code.localeCompare(b.code, "tr", { numeric: true }) || a.id - b.id),
		[lines.data],
	);

	return (
		<>
			<PageHeader
				title="Ücret hesaplama"
				description={
					rules
						? `Binişlerinizi sırayla ekleyin. İlk binişten sonraki ${rules.ucretsizPencereDk} dakika içindeki ilk aktarma ücretsizdir; daha pahalı bir hatta geçerseniz yalnızca fark alınır.`
						: "Binişlerinizi sırayla ekleyin; aktarma indirimi kendiliğinden uygulanır."
				}
				crumbs={[{ href: "/", label: "Ana sayfa" }, { label: "Ücret hesaplama" }]}
			/>
			<div className="mx-auto grid max-w-page gap-5 px-4 py-5 sm:py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start lg:gap-8 lg:px-6 lg:py-8">
				<div className="space-y-5">
					<Card title="Yolcu" id="yolcu">
						<Tabs label="Yolcu tipi" idBase="yolcu" panel={false} items={PASSENGERS} value={passenger} onChange={setPassenger} />
					</Card>

					<ol className="space-y-5" aria-label="Binişler">
						{legs.map((leg, i) => (
							<Leg key={leg.key} leg={leg} index={i} lines={sortedLines} onChange={(p) => update(leg.key, p)} onRemove={legs.length > 1 ? () => remove(leg.key) : null} />
						))}
					</ol>
					{legs.length < 4 && (
						<button type="button" className="btn btn-secondary w-full sm:w-auto" onClick={add}>
							Aktarma ekleyin
						</button>
					)}
				</div>

				<section aria-live="polite" aria-labelledby="sonuc-baslik" className="rounded-lg border border-line bg-surface shadow-sm lg:sticky lg:top-24">
					<h2 id="sonuc-baslik" className="border-b border-line px-4 py-3 text-lg font-bold sm:px-5">
						Toplam ücret
					</h2>
					<div className="p-4 sm:p-5">
						{!ready && <p className="text-ink-2">Toplamı görmek için her otobüs binişinde bir hat seçin.</p>}
						{result.error && <ErrorNotice error={result.error} />}
						{ready && result.data && (
							<>
								<p className="text-3xl font-bold tabular-nums">{tl(result.data.total)}</p>
								<ol className="mt-4 space-y-3 border-t border-line pt-4">
									{result.data.steps.map((s, i) => (
										<li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
											<span className="font-semibold tabular-nums">{tl(s.charged)}</span>
											<span className="text-ink-2">{s.explanation}</span>
										</li>
									))}
								</ol>
							</>
						)}
					</div>
				</section>
			</div>
		</>
	);
}

function Leg({ leg, index, lines, onChange, onRemove }) {
	const id = useId();
	return (
		<li className="rounded-lg border border-line bg-surface shadow-sm">
			<div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
				<h3 className="font-bold">{index === 0 ? "İlk biniş" : `${index}. aktarma`}</h3>
				{onRemove && (
					<button type="button" className="btn btn-secondary btn-sm" onClick={onRemove}>
						Kaldırın
					</button>
				)}
			</div>
			<div className="space-y-4 p-4 sm:p-5">
				<Tabs label="Araç" idBase={`${id}-arac`} panel={false} items={VEHICLES} value={leg.kind} onChange={(k) => onChange({ kind: k })} />
				<div className={index > 0 ? "grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]" : undefined}>
					{leg.kind === "otobus" ? (
						<div>
							<label htmlFor={`${id}-line`} className="label">
								Hat
							</label>
							<select id={`${id}-line`} name="hat" value={leg.line} onChange={(e) => onChange({ line: e.target.value })} className="input">
								<option value="">Hat seçin</option>
								{lines.map((l) => (
									<option key={l.id} value={String(l.id)}>
										{l.code} {lineTitle(l)}
									</option>
								))}
							</select>
						</div>
					) : (
						<div>
							<label htmlFor={`${id}-tram`} className="label">
								Kaç istasyon gideceksiniz?
							</label>
							<select id={`${id}-tram`} name="tramvay" value={leg.tram} onChange={(e) => onChange({ tram: e.target.value })} className="input">
								{TRAM_TIERS.map((t) => (
									<option key={t.id} value={t.id}>
										{t.label}
									</option>
								))}
							</select>
						</div>
					)}
					{index > 0 && (
						<div>
							<label htmlFor={`${id}-at`} className="label">
								İlk binişten kaç dk sonra?
							</label>
							<input
								id={`${id}-at`}
								name="dakika"
								autoComplete="off"
								type="number"
								inputMode="numeric"
								min="0"
								max="600"
								step="5"
								value={leg.atMin}
								onChange={(e) => onChange({ atMin: e.target.value })}
								className="input tabular-nums"
							/>
						</div>
					)}
				</div>
			</div>
		</li>
	);
}
