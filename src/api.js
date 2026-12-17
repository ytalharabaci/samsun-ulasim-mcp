// İnce fetch katmanı. GET yanıtları sayfa ömrü boyunca bellekte tutulur (sefer tablosu ve "şu an"a bağlı olanlar hariç);
// çevrimdışı önbelleği service worker sağlar.

const memo = new Map();

/**
 * cache: sayfa ömrü boyunca bellekte tut. shared: yalnızca aynı anda giden istekleri birleştir
 * (ör. liste ve detay aynı tabloyu birlikte ister), yanıt gelince bırak; sonraki açılış yeniden doğrular.
 */
async function request(path, { method = "GET", body, cache = method === "GET", shared = false } = {}) {
	if ((cache || shared) && memo.has(path)) return memo.get(path);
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
	} else if (shared) {
		memo.set(path, p);
		p.finally(() => memo.delete(path)).catch(() => {});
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
	tramInfo: () => request("/api/tram"),
	cableCar: () => request("/api/cable-car", { cache: false }),
	ferry: () => request("/api/ferry"),
	airport: () => request("/api/airport"),
	airportTrips: ({ days } = {}) => request(`/api/airport/trips${qs({ days })}`, { cache: false }),
	timetable: () => request("/api/timetable", { cache: false, shared: true }),
	health: () => request("/api/health"),
	announcements: ({ line, limit } = {}) => request(`/api/announcements${qs({ line, limit })}`),
	announcement: (id) => request(`/api/announcements/${id}`),
	faq: () => request("/api/faq"),
	fares: () => request("/api/fares"),
	calculate: (plan) => request("/api/fare/calculate", { method: "POST", body: plan }),
};
