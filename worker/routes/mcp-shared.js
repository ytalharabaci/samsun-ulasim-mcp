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


/**
 * Teleferik durumu, model için düz metin. Sefer listesi yok; çalışma saatleri içinde sürekli çalışır.
 * @param {{ running: boolean, open: string | null, close: string | null, opensToday?: boolean, inMinutes?: number, unknown?: boolean }} s
 */
export function cableCarText(s) {
	if (s.unknown) return "Teleferik çalışma saatleri yayımlanmamış.";
	const hours = `Çalışma saatleri: ${s.open}–${s.close}. Sefer listesi yok, bu saatler içinde sürekli çalışır.`;
	if (s.running) return `Teleferik şu an çalışıyor (Batıpark – Amisos Tepesi).\nKapanış: ${s.close} (${s.inMinutes} dk sonra).\n${hours}`;
	const when = s.opensToday ? `bugün ${s.open} (${s.inMinutes} dk sonra)` : `yarın ${s.open}`;
	return `Teleferik şu an kapalı (Batıpark – Amisos Tepesi).\nAçılış: ${when}.\n${hours}`;
}
