// Uygulamayı yükleme (PWA): hangi seçeneğin gösterileceğine karar veren saf fonksiyon.

/**
 * installed: zaten ana ekrandan açılmış; prompt: tarayıcı yükleme önerisi hazır (Chrome, Edge, Samsung Internet);
 * ios: iPhone/iPad Safari, öneri olayı yok, "Paylaş → Ana Ekrana Ekle" yönergesi; null: gösterilecek bir şey yok.
 * @param {{ standalone: boolean, ua: string, hasPrompt: boolean, touch?: boolean }} env
 * @returns {"installed" | "prompt" | "ios" | null}
 */
export function installMode({ standalone, ua, hasPrompt, touch = false }) {
	if (standalone) return "installed";
	if (hasPrompt) return "prompt";
	// iPadOS 13+ Safari masaüstü (Macintosh) UA'sı gönderir; dokunmatik ekranla ayrılır
	const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch);
	return ios ? "ios" : null;
}
