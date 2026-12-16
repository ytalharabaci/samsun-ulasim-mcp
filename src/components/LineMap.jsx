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
		const sea = css.getPropertyValue("--sea").trim() || "#0b4f6c";
		const route = L.polyline(shape, { color: sea, weight: 5, opacity: 0.85 }).addTo(map);

		const last = stops.length - 1;
		for (const s of stops) {
			if (s.lat == null) continue;
			const terminal = s.seq === 0 || s.seq === last;
			L.circleMarker([s.lat, s.lng], {
				radius: terminal ? 7 : 3,
				color: sea,
				weight: terminal ? 2 : 1.5,
				fillColor: terminal ? sea : "#fff",
				fillOpacity: 1,
			})
				.bindTooltip(s.name)
				.addTo(map);
		}
		map.fitBounds(route.getBounds(), { padding: [16, 16] });
		return () => map.remove();
	}, [shape, stops]);

	return <div ref={el} className="map" role="img" aria-label="Güzergâh haritası" />;
}
