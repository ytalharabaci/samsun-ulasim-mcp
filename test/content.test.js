import { describe, expect, it } from "vitest";
import { checkImage, paragraphs, toAnnouncement } from "../worker/content.js";

const row = {
	id: 3,
	title: "R4 sefer saatleri",
	summary: "Kısa özet",
	body: "Birinci paragraf.\n\nİkinci\nsatır devam.\n\n\n  ",
	image_key: "images/announcements/abc.webp",
	line_code: "R4",
	published: 1,
	published_at: "2026-12-10T07:00:00.000Z",
};

describe("paragraphs", () => {
	it("boş satırla böler, kenar boşluklarını ve boş parçaları atar", () => {
		expect(paragraphs(row.body)).toEqual(["Birinci paragraf.", "İkinci\nsatır devam."]);
	});
	it("Windows satır sonlarını da tanır", () => {
		expect(paragraphs("a\r\n\r\nb")).toEqual(["a", "b"]);
	});
});

describe("toAnnouncement", () => {
	it("liste biçimi: gövde yok, görsel yolu ve hat", () => {
		expect(toAnnouncement(row)).toEqual({
			id: 3,
			title: "R4 sefer saatleri",
			summary: "Kısa özet",
			imageUrl: "/img/images/announcements/abc.webp",
			publishedAt: "2026-12-10T07:00:00.000Z",
			line: { code: "R4" },
		});
	});
	it("tam biçim paragrafları içerir; görsel ve hat yoksa null", () => {
		const a = toAnnouncement({ ...row, image_key: null, line_code: null }, { full: true });
		expect(a.imageUrl).toBeNull();
		expect(a.line).toBeNull();
		expect(a.paragraphs).toHaveLength(2);
	});
});

describe("checkImage", () => {
	it("izinli türler uzantı döner", () => {
		expect(checkImage({ type: "image/png", size: 1000 })).toBe("png");
		expect(checkImage({ type: "image/jpeg", size: 1000 })).toBe("jpg");
		expect(checkImage({ type: "image/webp", size: 1000 })).toBe("webp");
	});
	it("başka tür reddedilir", () => {
		expect(() => checkImage({ type: "image/svg+xml", size: 10 })).toThrow(/JPEG, PNG veya WebP/);
	});
	it("1 MB üstü reddedilir", () => {
		expect(() => checkImage({ type: "image/png", size: 1024 * 1024 + 1 })).toThrow(/1 MB/);
	});
	it("boş dosya reddedilir", () => {
		expect(() => checkImage({ type: "image/png", size: 0 })).toThrow(/boş/);
	});
});
