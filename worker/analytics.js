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
