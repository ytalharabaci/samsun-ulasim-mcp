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

export const DATASET = "samsun_ulasim_events"; // varsayılan; ortamın dataseti env.EVENTS_DATASET

/**
 * Panel için özet: kanal/uç nokta dağılımı, en çok sorulan hatlar, günlük çağrı sayısı.
 * Analytics SQL binding'i ile sorgulanır: Worker'ın kendi hesabına bağlıdır, token gerekmez.
 * Binding yalnızca Cloudflare'da çalışır; yerelde { configured: false } döner.
 * @param {{ ANALYTICS_SQL?: { query(q: { query: string, params?: unknown }): Promise<{ data: any[] }> } }} env
 * @param {number} days
 */
export async function analyticsSummary(env, days = 7) {
	if (!env.ANALYTICS_SQL) return { configured: false };
	const d = Math.min(Math.max(Math.trunc(days) || 7, 1), 90);
	// SQL API adlandırması: örnekleme sütunu sampleInterval (eski API'de _sample_interval).
	const table = `events.analyticsEngine.${env.EVENTS_DATASET || DATASET}`;
	const since = `timestamp > NOW() - INTERVAL '${d}' DAY`;
	const query = async (sql) => (await env.ANALYTICS_SQL.query({ query: sql })).data;

	const [byName, topLines, daily] = await Promise.all([
		query(
			`SELECT blob1 AS channel, blob2 AS name, SUM(sampleInterval) AS calls, quantileExactWeighted(0.5)(double1, sampleInterval) AS p50_ms, SUM(IF(double2 >= 400, sampleInterval, 0)) AS errors FROM ${table} WHERE ${since} GROUP BY channel, name ORDER BY calls DESC`,
		),
		query(`SELECT blob3 AS line, SUM(sampleInterval) AS calls FROM ${table} WHERE ${since} AND blob3 != '' AND double2 < 400 GROUP BY line ORDER BY calls DESC LIMIT 10`),
		query(`SELECT toStartOfDay(timestamp) AS day, blob1 AS channel, SUM(sampleInterval) AS calls FROM ${table} WHERE ${since} GROUP BY day, channel ORDER BY day`),
	]);
	return { configured: true, days: d, byName, topLines, daily };
}
