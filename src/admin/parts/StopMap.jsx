// Durak konumu seçici (ayrı chunk, Leaflet). Tıklama ya da işaretçiyi sürükleme konumu bildirir.
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";

const SAMSUN = [41.2867, 36.33];

export default function StopMap({ position, onPick }) {
	const el = useRef(null);
	const map = useRef(null);
	const marker = useRef(null);
	const pick = useRef(onPick);
	pick.current = onPick;

	useEffect(() => {
		const m = L.map(el.current, { scrollWheelZoom: false }).setView(position ?? SAMSUN, position ? 16 : 12);
		L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
			maxZoom: 19,
			attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıda bulunanlar',
		}).addTo(m);
		m.on("click", (e) => pick.current([e.latlng.lat, e.latlng.lng]));
		map.current = m;
		return () => m.remove();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// Alanlardan ya da haritadan gelen konum işaretçiye yansır
	useEffect(() => {
		const m = map.current;
		if (!position) {
			marker.current?.remove();
			marker.current = null;
			return;
		}
		if (!marker.current) {
			// Leaflet'in varsayılan resimli ikonu yerine CSS'siz daire işaretçi
			marker.current = L.marker(position, {
				draggable: true,
				keyboard: true,
				title: "Durak konumu",
				icon: L.divIcon({
					className: "",
					html: '<span style="display:block;width:22px;height:22px;border-radius:50%;background:#133a63;border:3px solid #fff;box-shadow:0 1px 4px rgb(0 0 0 / .4)"></span>',
					iconSize: [22, 22],
					iconAnchor: [11, 11],
				}),
			}).addTo(m);
			marker.current.on("dragend", () => {
				const { lat, lng } = marker.current.getLatLng();
				pick.current([lat, lng]);
			});
			m.setView(position, Math.max(m.getZoom(), 16));
		} else {
			marker.current.setLatLng(position);
		}
	}, [position?.[0], position?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps

	return <div ref={el} className="isolate h-72 w-full rounded-md border border-line sm:h-80" role="application" aria-label="Durak konumu haritası" />;
}
