// İnce fetch katmanı. GET yanıtları sayfa ömrü boyunca bellekte tutulur ("şu an"a bağlı olanlar hariç);
// çevrimdışı önbelleği service worker sağlar.

const memo = new Map();

async function request(path, { method = "GET", body, cache = method === "GET" } = {}) {
	if (cache && memo.has(path)) return memo.get(path);
	const p = fetch(path, {
		method,
		headers: body ? { "content-type": "application/json" } : undefined,
		body: body ? JSON.stringify(body) : undefined,
	}).then(async (res) => {
		const data = await res.json().catch(() => ({}));
		if (!res.ok) throw new Error(data.error || `İstek başarısız (${res.status})`);
		return data;
	});
	if (cache) {
		memo.set(path, p);
		p.catch(() => memo.delete(path));
	}
	return p;
}

const qs = (o) => {
	const s = new URLSearchParams(Object.entries(o).filter(([, v]) => v != null && v !== "")).toString();
	return s ? `?${s}` : "";
};

export const api = {
	lines: (q = "") => request(`/api/lines${qs({ q })}`),
	line: (id) => request(`/api/lines/${id}`),
	departures: (id, { day, at, limit } = {}) => request(`/api/lines/${id}/departures${qs({ day, at, limit })}`, { cache: false }),
	tram: () => request("/api/tram/departures", { cache: false }),
	tramInfo: () => request("/api/tram"),
	cableCar: () => request("/api/cable-car", { cache: false }),
	airport: () => request("/api/airport"),
	airportNext: () => request("/api/airport/next", { cache: false }),
	airportTrips: () => request("/api/airport/trips", { cache: false }),
	next: () => request("/api/next", { cache: false }),
	health: () => request("/api/health"),
	announcements: ({ line, limit } = {}) => request(`/api/announcements${qs({ line, limit })}`),
	announcement: (id) => request(`/api/announcements/${id}`),
	faq: () => request("/api/faq"),
	fares: () => request("/api/fares"),
	calculate: (plan) => request("/api/fare/calculate", { method: "POST", body: plan }),
};
