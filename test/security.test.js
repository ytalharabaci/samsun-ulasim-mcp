import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SECURITY_HEADERS } from "../worker/security.js";

/** public/_headers'taki "/*" bloğunu { ad: değer } olarak okur. */
function staticHeaders() {
	const lines = readFileSync("public/_headers", "utf8").split(/\r?\n/);
	const start = lines.indexOf("/*");
	const out = {};
	for (const line of lines.slice(start + 1)) {
		if (!/^\s+\S/.test(line)) break;
		const i = line.indexOf(":");
		out[line.slice(0, i).trim()] = line.slice(i + 1).trim();
	}
	return out;
}

describe("güvenlik başlıkları", () => {
	it("statik dosyalar ve Worker yanıtları aynı başlıkları alır", () => {
		expect(staticHeaders()).toEqual(SECURITY_HEADERS);
	});
	it("CSP sayfanın çerçevelenmesini ve eklentileri kapatır", () => {
		const csp = SECURITY_HEADERS["Content-Security-Policy"];
		expect(csp).toContain("frame-ancestors 'none'");
		expect(csp).toContain("object-src 'none'");
		expect(csp).not.toContain("unsafe-eval");
		expect(csp).not.toContain("unsafe-inline");
	});
});
