// Yalnızca hat sayfasında, ihtiyaç olunca yüklenir (ayrı chunk): Leaflet + OpenStreetMap.
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";

export default function LineMap({ shape, stops }) {
	const el = useRef(null);

	useEffect(() => {
		const map = L.map(el.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false });
		L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
			maxZoom: 18,
			attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıda bulunanlar',
		}).addTo(map);

		const css = getComputedStyle(document.documentElement);
		const brand = css.getPropertyValue("--brand").trim() || "#11845b";
		const surface = css.getPropertyValue("--surface").trim() || "#ffffff";
		const route = L.polyline(shape, { color: brand, weight: 5, opacity: 0.85 }).addTo(map);

		const last = stops.length - 1;
		for (const s of stops) {
			if (s.lat == null) continue;
			const terminal = s.seq === 0 || s.seq === last;
			L.circleMarker([s.lat, s.lng], {
				radius: terminal ? 7 : 3,
				color: brand,
				weight: terminal ? 2 : 1.5,
				fillColor: terminal ? brand : surface,
				fillOpacity: 1,
			})
				.bindTooltip(s.name)
				.addTo(map);
		}
		map.fitBounds(route.getBounds(), { padding: [16, 16] });
		return () => map.remove();
	}, [shape, stops]);

	return <div ref={el} className="isolate h-72 w-full rounded-md border border-line sm:h-96" role="img" aria-label="Güzergâh haritası" />;
}
