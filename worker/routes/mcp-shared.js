// MCP araçlarının ortak yardımcıları: yanıt biçimi, hata eşlemesi, analitik.
import { track } from "../analytics.js";
import { InputError, NotFoundError } from "../services.js";

export const tl = (n) => `${Number(n).toFixed(2).replace(".", ",")} TL`;
export const READ_ONLY = { readOnlyHint: true, openWorldHint: false };

/** Metin + yapılandırılmış veri: model metni okur, istemci veriyi kullanabilir. */
export const reply = (text, data) => ({ content: [{ type: "text", text }], structuredContent: data });
export const fail = (message) => ({ content: [{ type: "text", text: message }], isError: true });

/**
 * @param {any} env
 * @param {string} name
 * @param {(args: any) => Promise<ReturnType<typeof reply>>} fn
 */
export const tool = (env, name, fn) => async (args) => {
	const started = Date.now();
	let status = 200;
	try {
		return await fn(args);
	} catch (e) {
		if (e instanceof InputError || e instanceof NotFoundError) {
			status = 400;
			return fail(e.message);
		}
		status = 500;
		console.error(e);
		return fail("Beklenmeyen bir hata oluştu.");
	} finally {
		track(env, { channel: "mcp", name, line: args?.line ?? null, ms: Date.now() - started, status });
	}
};

