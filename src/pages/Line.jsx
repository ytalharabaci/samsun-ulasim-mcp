import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { api } from "../api.js";
import { ErrorNotice, LineBadge, StarIcon } from "../components.jsx";
import { CATEGORY_LABEL, DAYS, inText, routeName, tl, useAsync, useFavorites } from "../lib.js";

const LineMap = lazy(() => import("../components/LineMap.jsx"));

export default function Line({ id }) {
	const line = useAsync(() => api.line(id), [id]);
	// null = bugün; seçilen gün URL'de (?gun=) tutulur, bağlantı paylaşılabilir
	const [day, setDay] = useState(() => {
		const g = new URLSearchParams(location.search).get("gun");
		return DAYS.some((d) => d.id === g) ? g : null;
	});
	const pickDay = (d) => {
		setDay(d);
		const url = new URL(location.href);
		d ? url.searchParams.set("gun", d) : url.searchParams.delete("gun");
		history.replaceState(history.state, "", url);
	};
	const [tick, setTick] = useState(0);
	const deps = useAsync(() => api.departures(id, { day: day ?? undefined, limit: 3 }), [id, day, tick]);
	const { isFav, toggle } = useFavorites();

	// Sıradaki sefer dakikası bayatlamasın
	useEffect(() => {
		const t = setInterval(() => setTick((n) => n + 1), 60_000);
		return () => clearInterval(t);
	}, []);

	useEffect(() => {
		if (line.data) document.title = `${line.data.code} ${routeName(line.data)} · Samsun Ulaşım`;
	}, [line.data]);

	if (line.error) return <ErrorNotice error={line.error} />;
	if (!line.data) return <LineSkeleton />;
	const l = line.data;
	const dir = deps.data?.directions?.[0];
	const today = deps.data?.when;
	const activeDay = day ?? today?.dayType;

	return (
		<>
			<header className="section">
				<div className="line-head">
					<LineBadge line={l} large />
					<div>
						<h1>{routeName(l)}</h1>
						<p className="row-sub">
							{CATEGORY_LABEL[l.category]}
							{l.start?.name && `. Kalkış: ${l.start.name}`}
						</p>
					</div>
					<button type="button" className="icon-btn" aria-pressed={isFav(l.id)} onClick={() => toggle(l)} aria-label={isFav(l.id) ? "Sık kullanılanlardan çıkar" : "Sık kullanılanlara ekle"}>
						<StarIcon filled={isFav(l.id)} />
					</button>
				</div>
				{l.otherDirections.map((o) => (
					<Link key={o.id} href={`/hat/${o.id}`} className="hint">
						Ters yön: {routeName(o)}
					</Link>
				))}
			</header>

			<NextDeparture dir={dir} today={today} isToday={!day || day === today?.dayType} />

			<section className="section" aria-labelledby="saatler">
				<h2 id="saatler">Sefer saatleri</h2>
				<div className="segmented" role="group" aria-label="Gün">
					{DAYS.map((d) => (
						<button key={d.id} type="button" aria-pressed={activeDay === d.id} onClick={() => pickDay(d.id === today?.dayType ? null : d.id)}>
							{d.label}
						</button>
					))}
				</div>
				<Times dir={dir} today={today} isToday={!day || day === today?.dayType} />
			</section>

			<section className="section" aria-labelledby="guzergah">
				<h2 id="guzergah">Güzergâh</h2>
				{l.landmarks.length > 0 && <p className="hint">Önemli lokasyonlar: {l.landmarks.join(", ")}</p>}
				<Strip stops={l.stops} />
			</section>

			{l.shape?.length > 0 && (
				<section className="section" aria-labelledby="harita">
					<h2 id="harita">Harita</h2>
					<Suspense fallback={<div className="map" />}>
						<LineMap shape={l.shape} stops={l.stops} />
					</Suspense>
				</section>
			)}

			<section className="section" aria-labelledby="ucret">
				<h2 id="ucret">Ücret</h2>
				<dl className="facts">
					<dt>Tam</dt>
					<dd>{tl(l.fare.tam)}</dd>
					<dt>Öğrenci</dt>
					<dd>{tl(l.fare.indirimli)}</dd>
				</dl>
				{l.fare.source === "genel_tarife" && <p className="hint">Bu hat için ücret yayımlanmamış; genel tarife gösteriliyor.</p>}
				<p className="hint">
					Aktarmalı yolculuk mu? <Link href={`/ucret?hat=${l.id}`}>Ücretini hesapla</Link>
				</p>
				{l.pdfUrl && (
					<p className="hint">
						<a href={l.pdfUrl} target="_blank" rel="noopener">
							Sefer saatleri açıklaması (PDF)
						</a>
					</p>
				)}
			</section>
		</>
	);
}

function NextDeparture({ dir, today, isToday }) {
	if (!dir || !today) return <div className="next is-empty"><div className="skeleton" style={{ width: "60%" }} /></div>;
	if (!dir.hasSchedule) return <p className="next is-empty">Bu hat için sefer saati yayımlanmamış.</p>;
	const n = dir.next[0];
	if (!n) return <p className="next is-empty">Yakında sefer yok.</p>;
	return (
		<section className="next" aria-label="Sıradaki sefer" aria-live="polite">
			<span className="next-time">{n.time}</span>
			<span className="next-in">{n.tomorrow ? "yarın" : inText(n.inMinutes)}</span>
			<p className="next-sub">
				{isToday ? `Sıradaki sefer, saat ${today.time} itibarıyla` : `${today.dayLabel} tarifesine göre`}
				{dir.next[1] && `. Sonraki: ${dir.next[1].time}${dir.next[1].tomorrow ? " (yarın)" : ""}`}
			</p>
		</section>
	);
}

function Times({ dir, today, isToday }) {
	if (!dir) return <div className="skeleton" />;
	if (!dir.today.length) return <p className="notice">Bu gün için sefer yok.</p>;
	const nextTime = isToday ? dir.next.find((n) => !n.tomorrow)?.time : null;
	return (
		<ul className="times">
			{dir.today.map((t) => {
				const past = isToday && t < today.time;
				const isNext = t === nextTime;
				return (
					<li key={t} className={isNext ? "is-next" : past ? "past" : undefined} aria-current={isNext ? "time" : undefined}>
						<span className="sr-only">{past ? "Geçti: " : isNext ? "Sıradaki: " : ""}</span>
						{t}
					</li>
				);
			})}
		</ul>
	);
}

/** Dikey güzergâh şeridi; uzun hatlarda ortası katlanır. */
function Strip({ stops }) {
	const [open, setOpen] = useState(false);
	const shown = useMemo(() => {
		if (open || stops.length <= 12) return { head: stops, hidden: 0, tail: [] };
		return { head: stops.slice(0, 5), hidden: stops.length - 10, tail: stops.slice(-5) };
	}, [stops, open]);
	if (!stops.length) return <p className="notice">Durak listesi yok.</p>;
	const item = (s) => (
		<li key={`${s.seq}-${s.code}`} className={s.seq === 0 || s.seq === stops.length - 1 ? "terminal" : undefined}>
			{s.name}
			<span className="stop-code">{s.code}</span>
		</li>
	);
	return (
		<ol className="strip" aria-label={`${stops.length} durak`}>
			{shown.head.map(item)}
			{shown.hidden > 0 && (
				<li className="collapse">
					<button type="button" onClick={() => setOpen(true)}>
						{shown.hidden} durak daha
					</button>
				</li>
			)}
			{shown.tail.map(item)}
		</ol>
	);
}

function LineSkeleton() {
	return (
		<div className="section" aria-busy="true">
			<div className="skeleton" style={{ height: "2.75rem", width: "70%" }} />
			<div className="skeleton" style={{ height: "5rem" }} />
			<div className="skeleton" style={{ height: "10rem" }} />
		</div>
	);
}
