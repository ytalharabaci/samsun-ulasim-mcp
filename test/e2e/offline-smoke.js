// Demo akışının 3. adımı: PWA uçak modunda açılıyor mu?
// Önce `pnpm build && pnpm preview --port 4173`, sonra `pnpm smoke`.
// playwright-cli run-code ile çalışır: dosya tek bir async (page) => {...} ifadesidir.
async (page) => {
	const base = "http://localhost:4173";
	// Sefer ızgarası ("59 sefer" etiketli liste) ve hat satırları (yönler birleştirilmiş, tramvay ayrı)
	const TIMES = 'ul[aria-label$=" sefer"] li';
	const ROWS = '#icerik a[href^="/hat/"]';
	const check = (ok, message) => {
		if (!ok) throw new Error(`Smoke test başarısız: ${message}`);
	};

	// 1. Çevrimiçi: service worker kurulsun, kontrolü alsın, veri önbelleğe girsin
	await page.goto(`${base}/`);
	await page.evaluate(() => navigator.serviceWorker.ready);
	await page.reload();
	await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
	await page.goto(`${base}/hat/365`);
	await page.locator(TIMES).first().waitFor();
	await page.goto(`${base}/hatlar`);
	await page.locator(ROWS).first().waitFor();
	await page.waitForTimeout(1000);

	// 2. Uçak modu
	await page.context().setOffline(true);
	try {
		await page.goto(`${base}/hat/365`);
		await page.locator(TIMES).first().waitFor({ timeout: 10_000 });
		const times = await page.locator(TIMES).count();
		check(times > 0, "hat sayfasında sefer saati yok");

		await page.goto(`${base}/hatlar`);
		await page.locator(ROWS).first().waitFor({ timeout: 10_000 });
		const rows = await page.locator(ROWS).count();
		check(rows > 40, `hat listesinde ${rows} hat var`);

		// Ana sayfa (uygulama kabuğu) çevrimdışı açılıyor ve arama alanı kullanılabilir
		await page.goto(`${base}/`);
		await page.locator("#ana-ara").waitFor({ timeout: 10_000 });

		const adminOpened = await page.goto(`${base}/admin`).then(
			() => true,
			() => false,
		);
		check(!adminOpened, "yönetim paneli çevrimdışı önbellekten açıldı");

		return `Çevrimdışı tamam: hat sayfasında ${times} sefer, hat listesinde ${rows} hat, ana sayfa açılıyor; panel önbellekte değil.`;
	} finally {
		await page.context().setOffline(false);
	}
}
