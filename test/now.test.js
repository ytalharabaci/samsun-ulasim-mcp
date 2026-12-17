import { describe, expect, it } from "vitest";
import { etagMatches, versionEtag } from "../worker/etag.js";
import { limiterFor } from "../worker/ratelimit.js";
import { istanbulClock, nextForAll } from "../worker/time.js";

// 2026-12-18 Cuma, 2026-12-19 Cumartesi. İstanbul = UTC+3.
const at = (s) => istanbulClock(new Date(`${s}Z`));

const schedules = {
	1: { hafta_ici: ["06:00", "12:00", "23:30"], cumartesi: ["08:00"], pazar: [] },
	2: { hafta_ici: ["07:00"], cumartesi: [], pazar: [] },
	3: { hafta_ici: [], cumartesi: [], pazar: [] },
};

describe("nextForAll", () => {
	it("her hattın bugünkü kalan ilk seferini verir", () => {
		const next = nextForAll(schedules, at("2026-12-18T07:00:00")); // cuma 10:00
		expect(next[1]).toEqual({ time: "12:00", inMinutes: 120, tomorrow: false });
	});

	it("bugün bittiyse ertesi günün gün tipine geçer (cuma gecesi → cumartesi)", () => {
		const next = nextForAll(schedules, at("2026-12-18T20:45:00")); // cuma 23:45
		expect(next[1]).toEqual({ time: "08:00", inMinutes: 15 + 480, tomorrow: true });
		expect(next[2]).toBeUndefined(); // cumartesi seferi yok
	});

	it("seferi hiç olmayan hat sonuçta yer almaz", () => {
		expect(nextForAll(schedules, at("2026-12-18T03:00:00"))).not.toHaveProperty("3");
	});
});

describe("ETag", () => {
	it("veri sürümünden ETag üretir", () => {
		expect(versionEtag(42)).toBe('"v42"');
	});

	it("güçlü, zayıf (sıkıştırma sonrası) ve liste hâlindeki eşleşmeleri tanır", () => {
		expect(etagMatches('"v42"', '"v42"')).toBe(true);
		expect(etagMatches('W/"v42"', '"v42"')).toBe(true);
		expect(etagMatches('"v41", W/"v42"', '"v42"')).toBe(true);
		expect(etagMatches("*", '"v42"')).toBe(true);
	});

	it("farklı sürüm ya da başlık yoksa eşleşmez", () => {
		expect(etagMatches('"v41"', '"v42"')).toBe(false);
		expect(etagMatches(undefined, '"v42"')).toBe(false);
	});
});

describe("limiterFor", () => {
	it("halka açık API ve MCP sınırlanır", () => {
		expect(limiterFor("/api/lines")).toBe("API_LIMIT");
		expect(limiterFor("/mcp")).toBe("MCP_LIMIT");
		expect(limiterFor("/mcp/")).toBe("MCP_LIMIT");
	});

	it("panel (Access korumalı), PDF ve görseller sınırlanmaz", () => {
		expect(limiterFor("/api/admin/lines")).toBeNull();
		expect(limiterFor("/pdf/r4.pdf")).toBeNull();
		expect(limiterFor("/img/images/announcements/a.webp")).toBeNull();
	});
});
