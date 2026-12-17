import { useEffect } from "react";
import { Link } from "wouter";
import { api } from "../api.js";
import { fareList, statusText } from "../cablecar.js";
import { Card } from "../components/ui/Card.jsx";
import { ErrorNotice } from "../components/ui/EmptyState.jsx";
import { PageHeader } from "../components/ui/PageHeader.jsx";
import { Photo } from "../components/ui/Photo.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { tl, useAsync, useClock } from "../lib.js";
import { cableCarNow } from "../now.js";

const STATIONS = [
	{ name: "Batıpark", note: "Sahildeki alt istasyon" },
	{ name: "Amisos Tepesi", note: "Baruthane tümülüslerinin olduğu üst istasyon" },
];

/** Teleferik: sefer listesi yok, çalışma saatleri içinde sürekli çalışır. Saatler bir kez alınır; açık/kapalı her dakika tarayıcıda (İstanbul saati) hesaplanır. */
export default function CableCar() {
	const clock = useClock();
	const info = useAsync(() => api.cableCar(), []);
	const data = info.data && { ...info.data, when: { ...info.data.when, time: clock.time }, status: cableCarNow(info.data.status, clock) };

	useEffect(() => {
		document.title = "Teleferik · Samsun Ulaşım";
	}, []);

	return (
		<>
			<PageHeader
				title="Teleferik"
				description="Batıpark ile Amisos Tepesi arasında"
				crumbs={[{ href: "/", label: "Ana sayfa" }, { label: "Teleferik" }]}
				back={{ href: "/", label: "Ana sayfa" }}
			/>
			<div className="mx-auto grid max-w-page gap-5 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:px-6 lg:py-10">
				<div className="space-y-5">
					{info.error ? <ErrorNotice error={info.error} /> : <NowCard data={data} />}
					<Card title="Güzergâh" id="guzergah">
						<ol className="relative space-y-6 pl-8 before:absolute before:top-2 before:bottom-2 before:left-[0.6875rem] before:w-0.5 before:bg-brand">
							{STATIONS.map((s) => (
								<li key={s.name} className="relative">
									<span className="absolute top-1 -left-8 size-6 rounded-full border-4 border-brand bg-surface" aria-hidden="true" />
									<span className="block text-lg font-bold">{s.name}</span>
									<span className="block text-sm text-ink-2">{s.note}</span>
								</li>
							))}
						</ol>
						<p className="mt-5 text-ink-2">
							Hat 323 metre uzunluğunda. 2005'te açıldı ve Karadeniz Bölgesi'nde hizmete giren ilk teleferik oldu. Sefer listesi yok; çalışma saatleri
							içinde sürekli çalışır.
						</p>
					</Card>
				</div>
				<div className="space-y-5">
					<Photo src="/images/teleferik.webp" alt="Arkasında deniz görünen, halata asılı kırmızı teleferik kabinleri" width={800} height={533} />
					<FareCard fares={info.data?.fares} />
				</div>
			</div>
		</>
	);
}

function NowCard({ data }) {
	if (!data) return <Skeleton className="h-36 w-full" />;
	const { status, when } = data;
	const text = statusText(status);
	return (
		<Card>
			<section
				aria-label="Şu anki durum"
				className={`rounded-lg border px-4 py-4 sm:px-5 ${status.running ? "border-accent/30 bg-accent-soft" : "border-line bg-surface-2"}`}
			>
				<p className="text-2xl font-bold sm:text-3xl">{text.title}</p>
				{text.detail && <p className="mt-1 font-semibold">{text.detail}</p>}
				<p className="mt-1 text-sm text-ink-2">Saat {when.time} itibarıyla.</p>
			</section>
			{status.open && (
				<p className="mt-4 text-ink-2">
					Çalışma saatleri:{" "}
					<span className="font-semibold text-ink tabular-nums">
						{status.open}–{status.close}
					</span>
				</p>
			)}
		</Card>
	);
}

function FareCard({ fares }) {
	return (
		<Card title="Ücret (tek yön)" id="teleferik-ucret">
			{!fares ? (
				<Skeleton className="h-24 w-full" />
			) : !fares.length ? (
				<p className="text-ink-2">Teleferik ücreti yayımlanmamış.</p>
			) : (
				<table className="w-full text-left tabular-nums">
					<caption className="sr-only">Kart tipine göre tek yön teleferik ücreti</caption>
					<tbody>
						{fareList(fares).map((f) => (
							<tr key={f.key} className="border-b border-line last:border-0">
								<th scope="row" className="py-2 font-normal">
									{f.label}
								</th>
								<td className="py-2 text-right font-semibold">{tl(f.amount)}</td>
							</tr>
						))}
					</tbody>
				</table>
			)}
			<p className="mt-4 text-sm text-ink-2">
				Teleferik aktarma kuralına girmez, her geçiş ayrı ücretlidir. Otobüs ve tramvay yolculukları için{" "}
				<Link href="/ucret" className="link">
					ücret hesaplayıcıyı
				</Link>{" "}
				kullanın.
			</p>
		</Card>
	);
}
