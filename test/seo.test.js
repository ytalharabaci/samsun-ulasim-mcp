import { describe, expect, it } from "vitest";
import { PUBLIC_PATHS, robotsTxt, sitemapXml } from "../scripts/seo.js";

describe("robotsTxt", () => {
	it("production: panel, API ve MCP taranmaz, sitemap alan adıyla", () => {
		const txt = robotsTxt({ indexable: true, site: "https://samsunulasim.com" });
		expect(txt).toContain("Disallow: /admin");
		expect(txt).toContain("Disallow: /api/");
		expect(txt).toContain("Sitemap: https://samsunulasim.com/sitemap.xml");
	});

	it("staging: hiçbir sayfa taranmaz", () => {
		expect(robotsTxt({ indexable: false, site: "x" })).toBe("User-agent: *\nDisallow: /\n");
	});
});

describe("sitemapXml", () => {
	it("tam adresli url listesi", () => {
		const xml = sitemapXml("https://samsunulasim.com", ["/", "/hat/365"]);
		expect(xml).toContain("<loc>https://samsunulasim.com/</loc>");
		expect(xml).toContain("<loc>https://samsunulasim.com/hat/365</loc>");
		expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
	});

	it("halka açık sayfalarda panel yok", () => {
		expect(PUBLIC_PATHS.some((p) => p.startsWith("/admin"))).toBe(false);
	});
});
