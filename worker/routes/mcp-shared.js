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

/**
 * Feribot, model için düz metin: iki yönün sıradaki kalkışları.
 * @param {{ name: string, to: string, times: string[], next: { time: string, inMinutes: number, tomorrow: boolean }[] }[]} piers
 */
export function ferryText(piers) {
	const lines = piers.map((p) => {
		const route = `${p.name} → ${p.to}`;
		if (!p.times.length) return `- ${route}: sefer saati yayımlanmamış.`;
		return `- ${route}: ${p.next.map((n) => `${n.time} (${n.tomorrow ? "yarın" : `${n.inMinutes} dk sonra`})`).join(", ")}`;
	});
	return `Altınkaya 55 feribotu (Kayıkbaşı ↔ Kuruçay), sıradaki kalkışlar:\n${lines.join("\n")}\nKalkış saatleri her gün aynıdır.`;
}

/** Genel tarife, model için düz metin. @param {Awaited<ReturnType<typeof import("../services.js").tariff>>} t */
export function tariffText(t) {
	const row = (x) => `- ${x.label}: tam ${tl(x.tam)}, indirimli ${tl(x.indirimli)}`;
	const flat = (x) => `- ${x.label}: ${tl(x.tam)}`;
	const a = t.aktarma;
	return [
		"Tramvay:",
		...t.tramvay.map(row),
		"Otobüs:",
		...t.otobus.map(row),
		"Teleferik (Batıpark – Amisos Tepesi, tek yön):",
		...t.teleferik.map(row),
		"Feribot (Altınkaya 55, Kayıkbaşı ↔ Kuruçay), yolcu:",
		...t.feribot.yolcu.map(row),
		"Feribot, araç başına:",
		...t.feribot.arac.map(flat),
		"Samsunum gezi gemileri:",
		...t.gezintiGemileri.map(row),
		`Aktarma: ${a.ucretsizPencereDk} dk içindeki ilk ${a.ucretsizAktarmaSayisi} aktarma ücretsiz${a.farkAlinir ? " (pahalı hatta geçişte fark alınır)" : ""}; diğerleri ${tl(a.ucretliAktarmaTL)}.`,
		t.not,
	].join("\n");
}
