// Yönetim API istemcisi. Önbellek yok: panel her zaman güncel veriyi görmeli.
// Access oturum çerezi (CF_Authorization) aynı köken isteklerinde kendiliğinden gider.

async function request(path, { method = "GET", body } = {}) {
	const res = await fetch(path, {
		method,
		headers: body === undefined ? undefined : { "content-type": "application/json" },
		body: body === undefined ? undefined : JSON.stringify(body),
	});
	const data = await res.json().catch(() => ({}));
	if (!res.ok) {
		const error = new Error(data.error || `İstek başarısız (${res.status})`);
		error.status = res.status;
		error.data = data; // ör. 409'da durağı kullanan hatlar
		throw error;
	}
	return data;
}

const admin = (path, options) => request(`/api/admin${path}`, options);
const put = (path, body) => admin(path, { method: "PUT", body });
const post = (path, body) => admin(path, { method: "POST", body });
const del = (path) => admin(path, { method: "DELETE" });

export const adminApi = {
	me: () => admin("/me"),
	status: () => admin("/status"),

	lines: () => admin("/lines"),
	line: (id) => admin(`/lines/${id}`),
	saveLine: (id, patch) => put(`/lines/${id}`, patch),
	saveStops: (id, stopCodes) => put(`/lines/${id}/stops`, { stopCodes }),
	saveDepartures: (id, day, times) => put(`/lines/${id}/departures/${day}`, { times }),
	stops: (q, page) => admin(`/stops?${new URLSearchParams({ q, page })}`),
	stop: (code) => admin(`/stops/${encodeURIComponent(code)}`),
	createStop: (stop) => post("/stops", stop),
	saveStop: (code, stop) => put(`/stops/${encodeURIComponent(code)}`, stop),
	deleteStop: (code) => admin(`/stops/${encodeURIComponent(code)}`, { method: "DELETE" }),
	searchStops: (q) => request(`/api/stops?q=${encodeURIComponent(q)}`),

	tariffs: () => admin("/tariffs"),
	saveTariffs: (tariffs) => put("/tariffs", { tariffs }),
	saveRules: (rules) => put("/transfer-rules", rules),
	saveCableCar: (hours) => put("/cable-car", hours),
	saveFerry: (ferry) => put("/ferry", ferry),

	airportTrips: (date) => admin(`/airport/trips?date=${date}`),
	addAirportTrip: (trip) => post("/airport/trips", trip),
	deleteAirportTrip: (id) => del(`/airport/trips/${id}`),

	tramStations: () => admin("/tram-stations"),
	saveTramStations: (stations) => put("/tram-stations", { stations }),

	bundle: () => admin("/bundle"),
	importFromR2: () => post("/import"),
	backups: () => admin("/backups"),
	createBackup: () => post("/backups"),
	restore: (key) => post("/backups/restore", { key }),

	analytics: (days) => admin(`/analytics?days=${days}`),

	announcements: () => admin("/content/announcements"),
	announcement: (id) => admin(`/content/announcements/${id}`),
	createAnnouncement: (a) => post("/content/announcements", a),
	saveAnnouncement: (id, a) => put(`/content/announcements/${id}`, a),
	deleteAnnouncement: (id) => admin(`/content/announcements/${id}`, { method: "DELETE" }),
	uploadImage: async (id, file) => {
		const form = new FormData();
		form.append("image", file);
		const res = await fetch(`/api/admin/content/announcements/${id}/image`, { method: "PUT", body: form });
		const data = await res.json().catch(() => ({}));
		if (!res.ok) throw new Error(data.error || `Görsel yüklenemedi (${res.status})`);
		return data;
	},
	removeImage: (id) => admin(`/content/announcements/${id}/image`, { method: "DELETE" }),
	faq: () => admin("/content/faq"),
	saveFaq: (items) => put("/content/faq", { items }),
};

export const EXPORT_URL = "/api/admin/export";
