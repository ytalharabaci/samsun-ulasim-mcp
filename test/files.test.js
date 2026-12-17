import { describe, expect, it } from "vitest";
import { modeFromArgs, targetFor } from "../resources.js";
import { fileKey } from "../worker/files.js";

describe("fileKey", () => {
	it("production'da anahtar aynen kalır", () => {
		expect(fileKey({ FILES_PREFIX: "" }, "backups/a.json")).toBe("backups/a.json");
		expect(fileKey({}, "images/announcements/x.webp")).toBe("images/announcements/x.webp");
	});
	it("staging'de önek eklenir", () => {
		expect(fileKey({ FILES_PREFIX: "staging/" }, "backups/a.json")).toBe("staging/backups/a.json");
	});
	it("önek iki kez eklenmez", () => {
		expect(fileKey({ FILES_PREFIX: "staging/" }, "staging/backups/a.json")).toBe("staging/backups/a.json");
	});
});

describe("hedef ortam", () => {
	it("yalnızca staging modu staging kaynaklarını seçer", () => {
		expect(targetFor("staging").worker).toBe("samsun-ulasim-staging");
		for (const m of ["production", "development", undefined]) expect(targetFor(m).worker).toBe("samsun-ulasim");
	});
	it("iki ortam aynı D1'i ya da aynı R2 önekini paylaşmaz", () => {
		expect(targetFor("staging").d1Id).not.toBe(targetFor("production").d1Id);
		expect(targetFor("staging").filesPrefix).not.toBe(targetFor("production").filesPrefix);
	});
	it("script argümanından mod", () => {
		expect(modeFromArgs(["node", "x.js"])).toBe("production");
		expect(modeFromArgs(["node", "x.js", "--mode", "staging"])).toBe("staging");
		expect(modeFromArgs(["node", "x.js", "--local", "--mode=staging"])).toBe("staging");
	});
});
