// Teleferik sayfasının saf yardımcıları: durum metni ve ücret listesi.

const duration = (min) => {
	const h = Math.floor(min / 60);
	const m = min % 60;
	return [h && `${h} sa`, m && `${m} dk`].filter(Boolean).join(" ");
};

/**
 * Sunucunun hesapladığı durum (İstanbul saati) → başlık + açıklama.
 * @param {{ running: boolean, open: string | null, close: string | null, opensToday?: boolean, inMinutes?: number, unknown?: boolean }} s
 */
export function statusText(s) {
	if (s.unknown) return { title: "Çalışma saatleri yayımlanmamış", detail: null };
	if (s.running) return { title: "Şu an çalışıyor", detail: `Kapanış ${s.close}, ${duration(s.inMinutes)} sonra` };
	return {
		title: "Şu an kapalı",
		detail: s.opensToday ? `Açılış bugün ${s.open}, ${duration(s.inMinutes)} sonra` : `Açılış yarın ${s.open}`,
	};
}

/**
 * Tarife satırları → kart tipine göre düz liste. Tam ve indirimli aynıysa tek satır.
 * @param {{ tier: string, label: string, tam: number, indirimli: number }[]} fares
 */
export function fareList(fares) {
	return fares.flatMap((f) =>
		f.tam === f.indirimli
			? [{ key: f.tier, label: f.label, amount: f.tam }]
			: [
					{ key: `${f.tier}-tam`, label: `${f.label}, tam`, amount: f.tam },
					{ key: `${f.tier}-indirimli`, label: `${f.label}, öğrenci (eğitim kartı)`, amount: f.indirimli },
				],
	);
}
