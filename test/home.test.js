import { describe, expect, it } from "vitest";
import { activeHref } from "../src/components/ui/nav.js";
import { popularGroups } from "../src/home.js";
import { headwayText } from "../src/tram.js";

describe("popularGroups", () => {
	const groups = [
		{ key: "12|gunduz", code: "12" },
		{ key: "R4|gunduz", code: "R4" },
		{ key: "E1|gece", code: "E1", isNight: true },
		{ key: "E1|gunduz", code: "E1" },
	];

	it("kod sırasını korur, gündüz grubunu geceye tercih eder", () => {
		expect(popularGroups(groups, ["R4", "E1", "12"]).map((g) => g.key)).toEqual(["R4|gunduz", "E1|gunduz", "12|gunduz"]);
	});

	it("bulunamayan kodu atlar", () => {
		expect(popularGroups(groups, ["X9", "12"]).map((g) => g.code)).toEqual(["12"]);
	});

	it("yalnızca gece grubu varsa onu döner", () => {
		expect(popularGroups([{ key: "G1|gece", code: "G1", isNight: true }], ["G1"])).toHaveLength(1);
	});
});

describe("headwayText", () => {
	it("tek sıklık", () => {
		expect(headwayText({ running: true, segments: [{ minutes: 10 }, { minutes: 10 }] })).toBe("10 dakikada bir");
	});
	it("aralık", () => {
		expect(headwayText({ running: true, segments: [{ minutes: 14 }, { minutes: 7 }] })).toBe("7–14 dakikada bir");
	});
	it("sefer yokken null", () => {
		expect(headwayText({ running: false, segments: [] })).toBeNull();
		expect(headwayText(undefined)).toBeNull();
	});
});

describe("activeHref", () => {
	it.each([
		["/", "/"],
		["/hatlar", "/hatlar"],
		["/hat/365", "/hatlar"],
		["/tramvay", "/tramvay"],
		["/duyurular", "/duyurular"],
		["/duyurular/3", "/duyurular"],
		["/ucret", "/ucret"],
		["/sss", undefined],
	])("%s → %s", (path, href) => {
		expect(activeHref(path)).toBe(href);
	});
});
