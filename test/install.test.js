import { describe, expect, it } from "vitest";
import { installMode } from "../src/install.js";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const IPAD_DESKTOP_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36";

describe("installMode", () => {
	it("zaten uygulama olarak açıldıysa: installed", () => {
		expect(installMode({ standalone: true, ua: ANDROID, hasPrompt: true })).toBe("installed");
	});

	it("tarayıcı yükleme önerisi hazırsa: prompt", () => {
		expect(installMode({ standalone: false, ua: ANDROID, hasPrompt: true })).toBe("prompt");
	});

	it("iPhone/iPad Safari'de öneri olayı yok: ios (Ana Ekrana Ekle yönergesi)", () => {
		expect(installMode({ standalone: false, ua: IPHONE, hasPrompt: false })).toBe("ios");
		// iPadOS masaüstü UA'sı gönderir; dokunmatik olmasıyla ayrılır
		expect(installMode({ standalone: false, ua: IPAD_DESKTOP_UA, hasPrompt: false, touch: true })).toBe("ios");
		expect(installMode({ standalone: false, ua: IPAD_DESKTOP_UA, hasPrompt: false, touch: false })).toBe(null);
	});

	it("öneri yoksa ve iOS değilse gösterilecek bir şey yok", () => {
		expect(installMode({ standalone: false, ua: ANDROID, hasPrompt: false })).toBe(null);
	});
});
