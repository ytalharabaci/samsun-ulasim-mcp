// Demo akışının 3. adımı: PWA uçak modunda açılıyor mu?
// Önce `pnpm build && pnpm preview --port 4173`, sonra `pnpm smoke`.
// playwright-cli run-code ile çalışır: dosya tek bir async (page) => {...} ifadesidir.
async (page) => {
	const base = "http://localhost:4173";
	const check = (ok, message) => {
		if (!ok) throw new Error(`Smoke test başarısız: ${message}`);
	};

	// 1. Çevrimiçi: service worker kurulsun, kontrolü alsın, veri önbelleğe girsin
	await page.goto(`${base}/`);
	await page.evaluate(() => navigator.serviceWorker.ready);
	await page.reload();
	await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
	await page.goto(`${base}/hat/365`);
	await page.locator(".times li").first().waitFor();
	await page.waitForTimeout(1000);

	// 2. Uçak modu
	await page.context().setOffline(true);
	try {
		await page.goto(`${base}/hat/365`);
		await page.locator(".times li").first().waitFor({ timeout: 10_000 });
		const times = await page.locator(".times li").count();
		check(times > 0, "hat sayfasında sefer saati yok");

		await page.goto(`${base}/`);
		await page.locator(".row").first().waitFor({ timeout: 10_000 });
		const rows = await page.locator(".row").count();
		check(rows > 50, `ana sayfada ${rows} hat var`);

		const adminOpened = await page.goto(`${base}/admin`).then(
			() => true,
			() => false,
		);
		check(!adminOpened, "yönetim paneli çevrimdışı önbellekten açıldı");

		return `Çevrimdışı tamam: hat sayfasında ${times} sefer, ana sayfada ${rows} hat; panel önbellekte değil.`;
	} finally {
		await page.context().setOffline(false);
	}
}
