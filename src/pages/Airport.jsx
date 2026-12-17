import { useEffect, useState } from "react";
import { api } from "../api.js";
import { ShuttleLine } from "../components/airport/ShuttleLine.jsx";
import { ShuttleNext } from "../components/airport/ShuttleNext.jsx";
import { Card } from "../components/ui/Card.jsx";
import { ErrorNotice } from "../components/ui/EmptyState.jsx";
import { PageHeader } from "../components/ui/PageHeader.jsx";
import { Photo } from "../components/ui/Photo.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { TabPanel, Tabs } from "../components/ui/Tabs.jsx";
import { useAsync, useClock } from "../lib.js";
import { shuttlesNow } from "../now.js";

const SAMAIR = "https://samair.samsun.bel.tr/";

/** Havalimanı servisi (Samair): sıradaki servisler, hat hat duraklar ve ücretler. Seferler tarih bazlıdır (uçuşlara göre). */
export default function Airport() {
	// Bugünün ve yarının seferleri bir kez alınır (gün değişince yeniden); "sıradaki" her dakika tarayıcıda hesaplanır.
	const clock = useClock();
	const trips = useAsync(() => api.airportTrips({ days: 2 }), [clock.date]);
	const info = useAsync(() => api.airport(), []);
	const data = trips.data;
	const next = data && { ...data, ...shuttlesNow(data.trips, clock, 8) };
	const todayTrips = data?.trips.filter((t) => t.date === clock.date);
	const [code, setCode] = useState("H1");

	useEffect(() => {
		document.title = "Havalimanı servisi · Samsun Ulaşım";
	}, []);

	const line = info.data?.lines.find((l) => l.code === code);
	return (
		<>
			<PageHeader
				title="Havalimanı servisi"
				description="Şehir merkezi ve ilçelerden Çarşamba Havalimanı'na"
				crumbs={[{ href: "/", label: "Ana sayfa" }, { label: "Havalimanı servisi" }]}
				back={{ href: "/", label: "Ana sayfa" }}
			/>
			<div className="mx-auto grid max-w-page gap-5 px-4 py-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:px-6 lg:py-10">
				<div className="space-y-5">
					<Card title="Sıradaki servisler" id="siradaki">
						{trips.error ? <ErrorNotice error={trips.error} /> : <ShuttleNext data={next} />}
					</Card>
					<Card title="Hatlar" id="hatlar">
						{info.error ? (
							<ErrorNotice error={info.error} />
						) : !info.data ? (
							<Skeleton className="h-64 w-full" />
						) : (
							<>
								<Tabs label="Hat" idBase="servis-hat" items={info.data.lines.map((l) => ({ id: l.code, label: l.code }))} value={code} onChange={setCode} />
								<TabPanel idBase="servis-hat" value={code} className="mt-4">
									{line && <ShuttleLine key={line.code} line={line} trips={todayTrips?.filter((t) => t.line === code)} />}
								</TabPanel>
							</>
						)}
					</Card>
				</div>
				<div className="space-y-5">
					<Photo src="/images/havalimani-servisi.webp" alt="Çarşamba Havalimanı terminali önünde bekleyen beyaz servis otobüsü" width={800} height={533} />
					<Card title="Nasıl kullanılır?" id="kullanim">
						<ul className="list-disc space-y-2 pl-5 text-ink-2">
							<li>Rezervasyon ücretsizdir ve kalkıştan 2 saat öncesine kadar yapılır. Ücret binişte araçta ödenir.</li>
							<li>Sefer saatleri uçuşlara göre her hafta değişir. Kalkış saati hattın ilk durağındandır.</li>
							<li>Durakta en az 10 dakika önce olun. Yolcu başına bir valiz ve bir el bagajı alınır.</li>
						</ul>
						<p className="mt-4">
							<a href={SAMAIR} className="btn btn-secondary" target="_blank" rel="noopener noreferrer">
								Rezervasyon ve güncel saatler (Samair)
							</a>
						</p>
						<p className="mt-3 text-sm text-ink-2">Bilgiler hizmetin kamuya açık sayfalarından derlenmiştir; bu site rezervasyon almaz.</p>
					</Card>
				</div>
			</div>
		</>
	);
}
