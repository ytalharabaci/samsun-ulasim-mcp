import { describe, expect, it } from "vitest";
import { mcpToolText } from "../scripts/smoke-lib.js";

const sse = (obj) => `event: message\ndata: ${JSON.stringify(obj)}\n\n`;

describe("mcpToolText", () => {
	it("SSE yanıtından aracın metnini çıkarır", () => {
		const body = sse({ jsonrpc: "2.0", id: 1, result: { content: [{ type: "text", text: "Toplam: 23,00 TL" }] } });
		expect(mcpToolText(body)).toBe("Toplam: 23,00 TL");
	});
	it("düz JSON yanıtını da okur, birden çok metni birleştirir", () => {
		const body = JSON.stringify({ result: { content: [{ type: "text", text: "a" }, { type: "text", text: "b" }] } });
		expect(mcpToolText(body)).toBe("a\nb");
	});
	it("JSON-RPC hatasını hata olarak fırlatır", () => {
		expect(() => mcpToolText(sse({ error: { code: -32602, message: "Tool nope not found" } }))).toThrow(/Tool nope not found/);
	});
	it("aracın kendi hata sonucunu da hata sayar", () => {
		expect(() => mcpToolText(sse({ result: { isError: true, content: [{ type: "text", text: "Hat bulunamadı" }] } }))).toThrow(/Hat bulunamadı/);
	});
	it("tanınmayan gövdede anlamlı hata verir", () => {
		expect(() => mcpToolText("<html>")).toThrow(/MCP yanıtı okunamadı/);
	});
});
