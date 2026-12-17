import { describe, expect, it } from "vitest";
import { redirectRules } from "../scripts/redirects.js";

describe("redirectRules", () => {
	const [site, root] = redirectRules({ url: "https://samsunulasim.com", adminUrl: "https://admin.samsunulasim.com" });

	it("sitedeki /admin ve alt yolları panel host'una, yolu koruyarak", () => {
		expect(site.expression).toBe('(http.host eq "samsunulasim.com" and (http.request.uri.path eq "/admin" or starts_with(http.request.uri.path, "/admin/")))');
		expect(site.action_parameters.from_value.target_url.expression).toBe('concat("https://admin.samsunulasim.com", http.request.uri.path)');
		expect(site.expression).not.toContain("/api/admin");
	});

	it("panel host'unun kökü panele", () => {
		expect(root.expression).toBe('(http.host eq "admin.samsunulasim.com" and http.request.uri.path eq "/")');
		expect(root.action_parameters.from_value).toMatchObject({ status_code: 302, target_url: { value: "https://admin.samsunulasim.com/admin" } });
	});
});
