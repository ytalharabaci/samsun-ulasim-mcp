import { useEffect, useState } from "react";
import { useAsync } from "../lib.js";

/** useAsync + elle yeniden yükleme (kaydettikten sonra). */
export function useLoad(fn, deps = []) {
	const [n, setN] = useState(0);
	const state = useAsync(fn, [...deps, n]);
	return { ...state, reload: () => setN((x) => x + 1) };
}

/** Kaydedilmemiş değişiklik varken sekme kapanır ya da sayfa yenilenirse tarayıcı uyarır. */
export function useUnsavedWarning(dirty) {
	useEffect(() => {
		if (!dirty) return;
		const warn = (e) => e.preventDefault();
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [dirty]);
}

/** Kaydet/geri yükle gibi işlemler: meşgul durumu ve sonuç mesajı. */
export function useAction() {
	const [state, setState] = useState({ busy: false, message: null, error: null });
	async function run(fn, okMessage) {
		setState({ busy: true, message: null, error: null });
		try {
			const result = await fn();
			setState({ busy: false, message: typeof okMessage === "function" ? okMessage(result) : okMessage, error: null });
			return result;
		} catch (e) {
			setState({ busy: false, message: null, error: e.message });
			return null;
		}
	}
	return { ...state, run };
}

/** "34,50" ya da "34.50" → 34.5; boş → null; geçersiz → NaN */
export function parseMoney(text) {
	const s = String(text ?? "").trim();
	if (!s) return null;
	return Number(s.replace(",", "."));
}

export const moneyText = (n) => (n == null ? "" : String(n).replace(".", ","));

/** Diziyi yerinde değil, kopyalayarak bir adım kaydırır. */
export function move(list, index, delta) {
	const to = index + delta;
	if (to < 0 || to >= list.length) return list;
	const next = [...list];
	[next[index], next[to]] = [next[to], next[index]];
	return next;
}

const dateFmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });
/** ISO ya da D1'in "YYYY-MM-DD HH:MM:SS" (UTC) biçimi → tr-TR, İstanbul saati */
export function dateText(value) {
	if (!value) return "—";
	const iso = value.includes("T") ? value : `${value.replace(" ", "T")}Z`;
	const d = new Date(iso);
	return Number.isNaN(d.getTime()) ? value : dateFmt.format(d);
}

const sizeFmt = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
export const sizeText = (bytes) => (bytes >= 1e6 ? `${sizeFmt.format(bytes / 1e6)} MB` : `${sizeFmt.format(bytes / 1e3)} KB`);

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** "06:25* 07:00, 7:40" → [{time, hasFootnote}] ve hatalı parçalar. */
export function parseTimes(text) {
	const times = [];
	const invalid = [];
	for (const raw of text.split(/[\s,;]+/).filter(Boolean)) {
		const footnote = raw.endsWith("*");
		const t = (footnote ? raw.slice(0, -1) : raw).replace(".", ":").padStart(5, "0");
		if (TIME.test(t)) times.push({ time: t, hasFootnote: footnote });
		else invalid.push(raw);
	}
	times.sort((a, b) => a.time.localeCompare(b.time));
	return { times, invalid };
}

/** Durak kodu: 5 haneli rakam. */
export const isValidStopCode = (code) => /^\d{5}$/.test(code);

// Sunucudaki doğrulamayla aynı kaba Samsun kutusu (worker/routes/admin-stops.js)
const COORD_RANGE = { lat: [40, 43, "Enlem"], lng: [34, 38, "Boylam"] };

/**
 * Enlem/boylam alanı: "41,2867" ya da "41.2867". Boş = konum yok (null).
 * @param {string} text @param {"lat" | "lng"} axis
 */
export function parseCoord(text, axis) {
	const s = String(text ?? "").trim();
	if (!s) return { value: null, error: null };
	const value = Number(s.replace(",", "."));
	const [min, max, label] = COORD_RANGE[axis];
	if (!Number.isFinite(value)) return { value: null, error: `${label} bir sayı olmalı.` };
	if (value < min || value > max) return { value: null, error: `${label} ${min} ile ${max} arasında olmalı.` };
	return { value, error: null };
}

// Türkiye 2016'dan beri yıl boyu UTC+3; datetime-local alanı tarayıcının saat diliminden bağımsız İstanbul saatini gösterir.
const ISTANBUL_OFFSET_MS = 3 * 60 * 60 * 1000;

/** ISO → "YYYY-MM-DDTHH:MM" (İstanbul saati), <input type="datetime-local"> için. */
export const toLocalInput = (iso) => new Date(new Date(iso).getTime() + ISTANBUL_OFFSET_MS).toISOString().slice(0, 16);

/** <input type="datetime-local"> değeri (İstanbul saati) → ISO; boş ya da geçersizse null. */
export function fromLocalInput(value) {
	const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value ?? "");
	if (!m) return null;
	const [, y, mo, d, h, mi] = m.map(Number);
	const ms = Date.UTC(y, mo - 1, d, h, mi) - ISTANBUL_OFFSET_MS;
	// Taşan değerleri (13. ay, 99. saat) reddet: geri çevirince aynı değer çıkmalı
	return toLocalInput(ms) === value ? new Date(ms).toISOString() : null;
}

/** Duyurunun paneldeki durumu. Gelecek tarihli yayın zamanlanmış sayılır; halka açık tarafta o ana kadar görünmez. */
export function announcementStatus({ published, publishedAt }, now = new Date()) {
	if (!published) return "Taslak";
	return new Date(publishedAt) > now ? "Zamanlanmış" : "Yayında";
}
