import { useState } from "react";
import { adminApi } from "../api.js";
import TripForm from "../parts/TripForm.jsx";
import { ActionStatus, Loading } from "../ui.jsx";
import { toLocalInput, useAction, useLoad } from "../util.js";

const today = () => toLocalInput(new Date().toISOString()).slice(0, 10);

/** Havalimanı servisi: tarih bazlı seferler. Kaynakta saatler uçuşlara göre her hafta değişir; buradan elle güncellenir. */
export default function Airport() {
	const [date, setDate] = useState(today);
	const data = useLoad(() => adminApi.airportTrips(date), [date]);
	const action = useAction();

	async function remove(trip) {
		if (!confirm(`${trip.line} ${trip.depart} seferi silinsin mi?`)) return;
		if (await action.run(() => adminApi.deleteAirportTrip(trip.id), "Sefer silindi.")) data.reload();
	}

	return (
		<>
			<h1 className="text-2xl font-bold">Havalimanı servisi</h1>
			<p className="text-sm text-ink-2">
				Seferler uçuşlara göre her hafta değişir. Güncel saatleri{" "}
				<a href="https://samair.samsun.bel.tr/seferler" className="link" target="_blank" rel="noopener noreferrer">
					kaynak sitedeki sefer listesinden
				</a>{" "}
				buraya girin. Kalkış hattın ilk durağındandır.
			</p>

			<div className="flex flex-wrap items-end gap-4">
				<div className="field">
					<label htmlFor="sefer-tarih">Tarih</label>
					<input id="sefer-tarih" name="tarih" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
				</div>
				{data.data?.dates.length > 0 && (
					<p className="pb-3 text-sm text-ink-2">
						Seferi olan günler: {data.data.dates.map((d) => `${d.date.slice(8)}.${d.date.slice(5, 7)} (${d.count})`).join(", ")}
					</p>
				)}
			</div>

			{data.loading && !data.data && <Loading />}
			{data.error && <p className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-ink">{data.error.message}</p>}
			{data.data && (
				<div className="overflow-x-auto rounded-lg border border-line bg-surface">
					<table className="data-table">
						<caption className="sr-only">{date} seferleri</caption>
						<thead>
							<tr>
								<th scope="col">Hat</th>
								<th scope="col">Kalkış</th>
								<th scope="col">Varış</th>
								<th scope="col">Uçak firması</th>
								<th scope="col">Uçuş</th>
								<th scope="col">
									<span className="sr-only">İşlem</span>
								</th>
							</tr>
						</thead>
						<tbody>
							{data.data.trips.map((t) => (
								<tr key={t.id}>
									<td className="font-semibold">{t.line}</td>
									<td className="tabular-nums">{t.depart}</td>
									<td className="tabular-nums">{t.arrive ?? "—"}</td>
									<td>{t.airlines || "—"}</td>
									<td className="tabular-nums">{t.flights || "—"}</td>
									<td className="text-right">
										<button type="button" className="tool-btn tool-btn-danger" onClick={() => remove(t)} aria-label={`${t.line} ${t.depart} seferini sil`}>
											×
										</button>
									</td>
								</tr>
							))}
							{!data.data.trips.length && (
								<tr>
									<td colSpan={6} className="text-ink-2">
										Bu gün için sefer yok.
									</td>
								</tr>
							)}
						</tbody>
					</table>
				</div>
			)}
			<ActionStatus action={action} />
			<TripForm date={date} onSaved={data.reload} />
		</>
	);
}
