import { api } from "../api.js";
import { Card } from "../components/ui/Card.jsx";
import { ErrorNotice } from "../components/ui/EmptyState.jsx";
import { LineBadge } from "../components/ui/LineBadge.jsx";
import { Photo } from "../components/ui/Photo.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { TabPanel, Tabs } from "../components/ui/Tabs.jsx";
import { TRAM_GROUP } from "../lines.js";
import { DAYS, tl, useAsync, useClock, useDayParam } from "../lib.js";
import { tramNow } from "../now.js";
import { headwayTable, headwayText, stationGroups } from "../tram.js";

const range = ({ min, max }) => (min === max ? `${min} dk` : `${min}–${max} dk`);

/** Tramvay: kaynakta saat listesi yok; şu anki ve gün bazlı sefer sıklığı, istasyonlar, kademe ücretleri. */
export default function TramDetail() {
	// Sıklık tablosu bir kez alınır; "şu an" her dakika tarayıcıda hesaplanır.
	const clock = useClock();
	const info = useAsync(() => api.tramInfo(), []);
	const now = info.data ? tramNow(info.data.headways, clock) : null;
	const [day, setDay] = useDayParam();
	const activeDay = day ?? clock.dayType;

	if (info.error) return <ErrorNotice error={info.error} />;
	const table = info.data ? headwayTable(info.data.headways, activeDay) : null;

	return (
		<div className="space-y-5">
			<Card>
				<div className="flex items-start gap-4">
					<LineBadge item={TRAM_GROUP} size="lg" />
					<div>
						<h2 className="text-xl font-bold sm:text-2xl">Tramvay</h2>
						<p className="mt-1 text-ink-2">Tramvay için saat listesi yayımlanmıyor; seferler belirli aralıklarla yapılıyor.</p>
					</div>
				</div>
				<div className="mt-4">
					<TramNow data={now} />
				</div>
			</Card>

			<Photo
				src="/images/tramvay-durak.webp"
				alt="Tekkeköy yönündeki durakta bekleyen turkuaz tramvay"
				width={800}
				height={450}
				credit={{
					author: "Krnzysf",
					license: "CC BY-SA 4.0",
					source: "https://commons.wikimedia.org/wiki/File:Samsun-CNR-Tram.jpg",
					licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/deed.tr",
				}}
			/>

			<Card title="Sefer sıklığı" id="siklik">
				<Tabs label="Gün" idBase="tram-gun" items={DAYS} value={activeDay} onChange={(d) => setDay(d === clock.dayType ? null : d)} />
				<TabPanel idBase="tram-gun" value={activeDay} className="mt-4">
					{!table ? (
						<Skeleton className="h-48 w-full" />
					) : !table.ranges.length ? (
						<p className="text-ink-2">Bu gün için sefer bilgisi yayımlanmamış.</p>
					) : (
						<div className="overflow-x-auto">
							<table className="w-full text-left tabular-nums">
								<caption className="sr-only">Saat aralığına göre sefer sıklığı (dakika)</caption>
								<thead>
									<tr className="border-b border-line text-sm text-ink-2">
										<th scope="col" className="py-2 pr-4 font-semibold">
											Saat
										</th>
										{table.directions.map((d) => (
											<th key={d.id} scope="col" className="py-2 pr-4 font-semibold">
												{d.label}
											</th>
										))}
									</tr>
								</thead>
								<tbody>
									{table.ranges.map((r) => (
										<tr key={`${r.from}-${r.to}`} className="border-b border-line last:border-0">
											<th scope="row" className="py-2 pr-4 font-semibold whitespace-nowrap">
												{r.from}–{r.to}
											</th>
											{table.directions.map((d) => (
												<td key={d.id} className="py-2 pr-4 whitespace-nowrap">
													{r.byDirection[d.id] ? range(r.byDirection[d.id]) : "—"}
												</td>
											))}
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
				</TabPanel>
			</Card>

			<Card title="İstasyonlar" id="istasyonlar">
				{!info.data ? (
					<Skeleton className="h-24 w-full" />
				) : info.data.stations.length ? (
					<div className="space-y-5">
						<p className="text-sm text-ink-2">Yurtlar'dan Stadyum'a doğru sıralı. Sıra numaraları ücret kademesi değildir.</p>
						{stationGroups(info.data.stations).map((g) => (
							<section key={g.stations[0].seq} aria-label={g.zone ?? undefined}>
								{g.zone && <h3 className="mb-1 font-bold text-ink">{g.zone}</h3>}
								<ol className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
									{g.stations.map((s) => (
										<li key={s.seq} className="flex gap-3 py-1">
											<span className="w-6 shrink-0 text-right text-muted tabular-nums">{s.seq}</span>
											{s.name}
										</li>
									))}
								</ol>
							</section>
						))}
					</div>
				) : (
					<p className="text-ink-2">İstasyon listesi henüz eklenmedi.</p>
				)}
			</Card>

			<Card title="Ücret" id="tram-ucret">
				{!info.data ? (
					<Skeleton className="h-24 w-full" />
				) : (
					<table className="w-full text-left tabular-nums">
						<thead>
							<tr className="border-b border-line text-sm text-ink-2">
								<th scope="col" className="py-2 font-semibold">
									Kademe
								</th>
								<th scope="col" className="py-2 text-right font-semibold">
									Tam
								</th>
								<th scope="col" className="py-2 text-right font-semibold">
									Öğrenci
								</th>
							</tr>
						</thead>
						<tbody>
							{info.data.fares.map((f) => (
								<tr key={f.tier} className="border-b border-line last:border-0">
									<th scope="row" className="py-2 font-normal">
										{f.label}
									</th>
									<td className="py-2 text-right font-semibold">{tl(f.tam)}</td>
									<td className="py-2 text-right font-semibold">{tl(f.indirimli)}</td>
								</tr>
							))}
						</tbody>
					</table>
				)}
			</Card>
		</div>
	);
}

function TramNow({ data }) {
	if (!data) return <Skeleton className="h-24 w-full" />;
	const h = data.headway;
	const box = "rounded-lg border px-4 py-4 sm:px-5";
	if (!h.running) {
		return <p className={`${box} border-line bg-surface-2 text-ink-2`}>Şu an sefer yok.{h.firstAt && ` İlk sefer ${h.firstAt}.`}</p>;
	}
	return (
		<section aria-label="Şu anki sefer sıklığı" className={`${box} border-accent/30 bg-accent-soft`}>
			<p className="text-sm font-semibold text-ink-2">Şu an</p>
			<p className="mt-1 text-2xl font-bold sm:text-3xl">{headwayText(h)}</p>
			<p className="mt-1 text-sm text-ink-2">
				Saat {data.when.time} itibarıyla, {h.from}–{h.to} arası sıklık.
			</p>
		</section>
	);
}
