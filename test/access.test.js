import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { requireAccess } from "../worker/access.js";

const app = new Hono();
app.use("*", requireAccess);
app.get("*", (c) => c.json({ email: c.get("adminEmail") }));

const configured = { ACCESS_AUD: "test-aud", ACCESS_TEAM_DOMAIN: "example.cloudflareaccess.com" };

describe("requireAccess", () => {
	it("ayar yok + localhost: geliştirme için geçer", async () => {
		const res = await app.request("http://localhost:5173/api/admin/me", {}, {});
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ email: "dev@localhost" });
	});

	it("ayar yok + gerçek alan adı: reddedilir (fail closed)", async () => {
		const res = await app.request("https://samsun-ulasim.example.dev/api/admin/me", {}, {});
		expect(res.status).toBe(503);
	});

	it("ayar var + belirteç yok: 401 (localhost'ta bile)", async () => {
		expect((await app.request("https://samsun-ulasim.example.dev/api/admin/me", {}, configured)).status).toBe(401);
		expect((await app.request("http://localhost:5173/api/admin/me", {}, configured)).status).toBe(401);
	});

	it("ayar var + bozuk belirteç: 403", async () => {
		const res = await app.request("https://samsun-ulasim.example.dev/api/admin/me", { headers: { "Cf-Access-Jwt-Assertion": "bozuk.belirtec" } }, configured);
		expect(res.status).toBe(403);
	});
});
