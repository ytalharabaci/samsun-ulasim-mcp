import { describe, expect, it } from "vitest";
import { toDailyRows } from "../src/admin/parts/daily.js";

describe("toDailyRows", () => {
	const now = new Date("2026-12-16T21:00:00Z");

	it("kanalları gün satırında toplar, boş günleri 0 ile doldurur", () => {
		const rows = toDailyRows(
			[
				{ day: "2026-12-14 00:00:00", channel: "api", calls: "5" },
				{ day: "2026-12-16 00:00:00", channel: "mcp", calls: "3" },
				{ day: "2026-12-16 00:00:00", channel: "api", calls: 2 },
			],
			3,
			now,
		);
		expect(rows.map(({ day, api, mcp }) => [day, api, mcp])).toEqual([
			["2026-12-14", 5, 0],
			["2026-12-15", 0, 0],
			["2026-12-16", 2, 3],
		]);
	});

	it("aralık dışındaki günleri almaz", () => {
		expect(toDailyRows([{ day: "2026-12-01 00:00:00", channel: "api", calls: 9 }], 1, now)).toMatchObject([{ day: "2026-12-16", api: 0 }]);
	});
});
