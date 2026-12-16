const dayFmt = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" });

/** AE'nin "YYYY-MM-DD HH:MM:SS" günlerini {day, api, mcp} satırlarına çevirir; boş günler 0. */
export function toDailyRows(daily, days, now = new Date()) {
	const byDay = new Map();
	for (const r of daily) {
		const key = String(r.day).slice(0, 10);
		const row = byDay.get(key) ?? { api: 0, mcp: 0 };
		row[r.channel] = (row[r.channel] ?? 0) + Number(r.calls);
		byDay.set(key, row);
	}
	const rows = [];
	for (let i = days - 1; i >= 0; i--) {
		const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
		const key = d.toISOString().slice(0, 10);
		rows.push({ day: key, label: dayFmt.format(d), api: 0, mcp: 0, ...byDay.get(key) });
	}
	return rows;
}
