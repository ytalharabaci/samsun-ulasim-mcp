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

	tramStations: () => admin("/tram-stations"),
	saveTramStations: (stations) => put("/tram-stations", { stations }),

	bundle: () => admin("/bundle"),
	importFromR2: () => post("/import"),
	backups: () => admin("/backups"),
	createBackup: () => post("/backups"),
	restore: (key) => post("/backups/restore", { key }),

	analytics: (days) => admin(`/analytics?days=${days}`),
};

export const EXPORT_URL = "/api/admin/export";
