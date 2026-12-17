// smoke-remote.js'in saf kısmı: MCP yanıtını okur. Ağ yok, test/smoke.test.js ile test edilir.

/**
 * Streamable HTTP yanıtından (SSE ya da düz JSON) `tools/call` sonucunun metnini döndürür.
 * JSON-RPC hatası ya da aracın `isError` sonucu hata olarak fırlatılır.
 * @param {string} body
 */
export function mcpToolText(body) {
	const payload = body.trimStart().startsWith("{")
		? body
		: body
				.split("\n")
				.filter((line) => line.startsWith("data:"))
				.map((line) => line.slice(5).trim())
				.at(-1);

	let message;
	try {
		message = JSON.parse(payload ?? "");
	} catch {
		throw new Error(`MCP yanıtı okunamadı: ${body.slice(0, 80)}`);
	}

	if (message.error) throw new Error(`MCP hatası: ${message.error.message}`);
	const text = (message.result?.content ?? [])
		.filter((c) => c.type === "text")
		.map((c) => c.text)
		.join("\n");
	if (message.result?.isError) throw new Error(`Araç hata döndürdü: ${text}`);
	return text;
}
