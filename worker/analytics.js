// Workers Analytics Engine: her API / MCP çağrısı için bir olay. Kişisel veri yok
// (IP, kullanıcı, konum tutulmaz); sadece hangi uç nokta/araç, hangi hat, ne kadar sürdü.
//
// Şema: blob1 = kanal ("api" | "mcp"), blob2 = uç nokta ya da araç adı, blob3 = hat ref'i,
//       double1 = süre (ms), double2 = HTTP durum kodu (MCP'de 200/500), index1 = kanal

/**
 * @param {{ EVENTS?: AnalyticsEngineDataset }} env
 * @param {{ channel: "api" | "mcp", name: string, line?: string | number | null, ms: number, status?: number }} e
 */
export function track(env, { channel, name, line = null, ms, status = 200 }) {
	try {
		env.EVENTS?.writeDataPoint({
			blobs: [channel, name, line == null ? "" : String(line)],
			doubles: [Math.round(ms), status],
			indexes: [channel],
		});
	} catch {
		// Analitik asla isteği bozmamalı
	}
}

export const DATASET = "samsun_ulasim_events";

/**
 * Panel için özet: kanal/uç nokta dağılımı, en çok sorulan hatlar, günlük çağrı sayısı.
 * Analytics Engine SQL API'si (CF_ACCOUNT_ID + CF_API_TOKEN secret'ları gerekir).
 * @param {{ CF_ACCOUNT_ID?: string, CF_API_TOKEN?: string }} env
 * @param {number} days
 */
export async function analyticsSummary(env, days = 7) {
	if (!env.CF_ACCOUNT_ID || !env.CF_API_TOKEN) return { configured: false };
	const d = Math.min(Math.max(Math.trunc(days) || 7, 1), 90);
	const since = `timestamp > NOW() - INTERVAL '${d}' DAY`;

	const query = async (sql) => {
		const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/analytics_engine/sql`, {
			method: "POST",
			headers: { Authorization: `Bearer ${env.CF_API_TOKEN}` },
			body: `${sql} FORMAT JSON`,
		});
		if (!res.ok) throw new Error(`Analytics Engine: ${res.status} ${await res.text()}`);
		return (await res.json()).data;
	};

	const [byName, topLines, daily] = await Promise.all([
		query(
			`SELECT blob1 AS channel, blob2 AS name, SUM(_sample_interval) AS calls, quantileExactWeighted(0.5)(double1, _sample_interval) AS p50_ms, SUM(_sample_interval * (double2 >= 400)) AS errors FROM ${DATASET} WHERE ${since} GROUP BY channel, name ORDER BY calls DESC`,
		),
		query(`SELECT blob3 AS line, SUM(_sample_interval) AS calls FROM ${DATASET} WHERE ${since} AND blob3 != '' GROUP BY line ORDER BY calls DESC LIMIT 10`),
		query(`SELECT toStartOfDay(timestamp) AS day, blob1 AS channel, SUM(_sample_interval) AS calls FROM ${DATASET} WHERE ${since} GROUP BY day, channel ORDER BY day`),
	]);
	return { configured: true, days: d, byName, topLines, daily };
}
