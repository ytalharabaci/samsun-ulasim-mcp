import { useEffect } from "react";
import { api } from "../api.js";
import { FerryNow } from "../components/sea/FerryNow.jsx";
import { Card } from "../components/ui/Card.jsx";
import { ErrorNotice } from "../components/ui/EmptyState.jsx";
import { PageHeader } from "../components/ui/PageHeader.jsx";
import { Photo } from "../components/ui/Photo.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { ferryNow, nightNote, shipsWithFares, SHIPS_SEASON } from "../ferry.js";
import { tl, useAsync, useClock } from "../lib.js";

/** Deniz ulaşımı: Altınkaya 55 feribotu (sabit saatler, yolcu ve araç ücretleri) ve Samsunum gezi gemileri. */
export default function Sea() {
	// Saatler ve ücretler bir kez alınır; sıradaki kalkış her dakika tarayıcıda (İstanbul saati) hesaplanır.
	const clock = useClock();
	const info = useAsync(() => api.ferry(), []);
	const data = info.data;

	useEffect(() => {
		document.title = "Deniz ulaşımı · Samsun Ulaşım";
	}, []);

	return (
		<>
			<PageHeader
				title="Deniz ulaşımı"
				description="Altınkaya feribotu ve Samsunum gezi gemileri"
				crumbs={[{ href: "/", label: "Ana sayfa" }, { label: "Deniz ulaşımı" }]}
				back={{ href: "/", label: "Ana sayfa" }}
			/>
			<div className="mx-auto grid max-w-page gap-5 px-4 py-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:px-6 lg:py-10">
				<div className="space-y-5">
					<Card title="Feribot: Kayıkbaşı – Kuruçay" id="feribot">
						{info.error ? <ErrorNotice error={info.error} /> : <FerryNow piers={data && ferryNow(data.piers, clock, 1)} clock={clock} />}
						<p className="mt-4 text-sm text-ink-2">Altınkaya Barajı üzerinde, her gün aynı saatlerde. Saat {clock.time} itibarıyla.</p>
					</Card>
					<FerryFares data={data} />
				</div>
				<div className="space-y-5">
					<Photo src="/images/gemi.webp" alt="Limanda yanaşmış, beyaz gövdeli Samsunum gezi gemisi" width={800} height={533} />
					<ShipsCard fares={data?.fares.gemi} />
				</div>
			</div>
		</>
	);
}

function FareRows({ rows, caption }) {
	return (
		<table className="w-full text-left tabular-nums">
			<caption className="sr-only">{caption}</caption>
			<tbody>
				{rows.map((f) => (
					<tr key={f.key} className="border-b border-line last:border-0">
						<th scope="row" className="py-2 pr-3 font-normal">
							{f.label}
						</th>
						<td className="py-2 text-right font-semibold whitespace-nowrap">{tl(f.amount)}</td>
					</tr>
				))}
			</tbody>
		</table>
	);
}

function FerryFares({ data }) {
	if (!data) return <Skeleton className="h-64 w-full" />;
	const { yolcu, arac } = data.fares;
	const note = nightNote(data.nightMultiplier);
	return (
		<Card title="Feribot ücretleri" id="feribot-ucret">
			<h3 className="font-bold">Yolcu</h3>
			<FareRows caption="Feribot yolcu ücreti" rows={yolcu.flatMap((f) => [
				{ key: `${f.tier}-tam`, label: "Tam", amount: f.tam },
				{ key: `${f.tier}-ogrenci`, label: "Öğrenci", amount: f.indirimli },
			])} />
			<h3 className="mt-5 font-bold">Araç (araç başına)</h3>
			<FareRows caption="Feribot araç ücretleri" rows={arac.map((f) => ({ key: f.tier, label: f.label, amount: f.tam }))} />
			<ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-ink-2">
				{note && <li>{note}</li>}
				<li>Kamu araçlarına indirim uygulanır. İtfaiye, ambulans, resmi kurum cenaze aracı ve kolluk araçlarından ücret alınmaz.</li>
				<li>Feribot aktarma kuralına girmez, her geçiş ayrı ücretlidir.</li>
			</ul>
		</Card>
	);
}

function ShipsCard({ fares }) {
	return (
		<Card title="Samsunum gezi gemileri" id="gezi-gemileri">
			<p className="rounded-lg border border-line bg-surface-2 px-4 py-3 text-ink-2">{SHIPS_SEASON}</p>
			{!fares ? (
				<Skeleton className="mt-4 h-40 w-full" />
			) : (
				<ul className="mt-4 divide-y divide-line">
					{shipsWithFares(fares).map((s) => (
						<li key={s.tier} className="py-3 first:pt-0 last:pb-0">
							<p className="font-bold">{s.name}</p>
							<p className="text-sm text-ink-2">
								{s.pier} kalkışlı, tur {s.duration}
							</p>
							{s.fare && (
								<p className="mt-1 tabular-nums">
									Tam {tl(s.fare.tam)}, öğrenci {tl(s.fare.indirimli)}
								</p>
							)}
						</li>
					))}
				</ul>
			)}
			<p className="mt-4 text-sm text-ink-2">Seferler hava koşullarına göre iptal edilebilir; saatler doluluğa göre belirlenir.</p>
		</Card>
	);
}
