// Ücret ve aktarma hesabı. Rakamlar koda gömülmez: hat ücretleri, tarifeler ve aktarma kuralı
// parametreleri D1'den gelir. Bu modül yalnızca kural mantığını içerir.

/** @typedef {"tam" | "indirimli"} Passenger  indirimli = öğrenci / eğitim */

/**
 * @typedef {object} Leg
 * @property {string} label           "R4 Atakent - …" ya da "Tramvay (1-42 istasyon)"
 * @property {number} fare            bu yolcu tipi için biniş ücreti
 * @property {number} atMin           ilk binişten kaç dakika sonra binildiği (ilk biniş: 0)
 */

/**
 * @typedef {object} TransferRules
 * @property {number} free_window_min      ücretsiz aktarma penceresi (dk)
 * @property {number} free_transfer_count  pencere içinde kaç aktarma ücretsiz
 * @property {number} paid_transfer_fee    ücretli aktarma bedeli
 * @property {number} charge_difference    1: daha pahalı hatta geçişte fark alınır
 */

const tl = (n) => `${n.toFixed(2).replace(".", ",")} TL`;
const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Bir yolculuk planının toplam ücretini adım adım açıklayarak hesaplar.
 *
 * Kural (kaynaktaki iki metin birleştirildi):
 * - İlk biniş tam ücret.
 * - İlk binişten sonraki pencere (60 dk) içindeki ilk aktarma ücretsiz; daha pahalı hatta
 *   geçilirse o ana kadar ödenen en yüksek biniş ücreti ile aradaki fark alınır.
 * - Pencere içindeki sonraki aktarmalar ve pencere dışındaki aktarmalar sabit aktarma ücretlidir.
 *
 * @param {Leg[]} legs
 * @param {TransferRules} rules
 */
export function calculateFare(legs, rules) {
	if (!legs.length) throw new Error("En az bir biniş gerekli");
	for (let i = 1; i < legs.length; i++) {
		if (legs[i].atMin < legs[i - 1].atMin) throw new Error("Binişler zaman sırasına göre verilmeli");
	}

	const steps = [];
	let freeUsed = 0;
	let highestPaidFare = legs[0].fare;

	steps.push({
		label: legs[0].label,
		atMin: 0,
		charged: round2(legs[0].fare),
		rule: "ilk_binis",
		explanation: `İlk biniş: ${tl(legs[0].fare)}`,
	});

	for (const leg of legs.slice(1)) {
		const inWindow = leg.atMin <= rules.free_window_min;
		let charged;
		let rule;
		let explanation;

		if (inWindow && freeUsed < rules.free_transfer_count) {
			freeUsed++;
			const diff = rules.charge_difference ? Math.max(0, leg.fare - highestPaidFare) : 0;
			charged = diff;
			rule = diff > 0 ? "ucretsiz_aktarma_fark" : "ucretsiz_aktarma";
			explanation =
				diff > 0
					? `${leg.atMin}. dakikada aktarma, ${rules.free_window_min} dk içinde: ücretsiz, ancak daha pahalı hatta geçildiği için fark alınır (${tl(leg.fare)} − ${tl(highestPaidFare)} = ${tl(diff)})`
					: `${leg.atMin}. dakikada aktarma, ${rules.free_window_min} dk içinde: ücretsiz`;
		} else {
			charged = rules.paid_transfer_fee;
			rule = inWindow ? "ucretli_aktarma_sayi" : "ucretli_aktarma_sure";
			explanation = inWindow
				? `${leg.atMin}. dakikada ${freeUsed + 1}. aktarma: ücretsiz aktarma hakkı kullanıldı, aktarma ücreti ${tl(charged)}`
				: `${leg.atMin}. dakikada aktarma, ${rules.free_window_min} dk geçtiği için aktarma ücreti ${tl(charged)}`;
		}

		highestPaidFare = Math.max(highestPaidFare, leg.fare);
		steps.push({ label: leg.label, atMin: leg.atMin, charged: round2(charged), rule, explanation });
	}

	const total = round2(steps.reduce((sum, s) => sum + s.charged, 0));
	return { total, currency: "TRY", totalText: tl(total), steps };
}

/**
 * Bir otobüs hattının yolcu tipine göre ücreti. Hat sayfasındaki ücret genel tarifeyi ezer;
 * hattın ücreti yoksa kategorisinin genel tarifesine düşülür.
 *
 * @param {{ fare_full: number | null, fare_reduced: number | null, category: string }} line
 * @param {{ mode: string, tier: string, full: number, reduced: number }[]} tariffs
 * @param {Passenger} passenger
 */
export function busFare(line, tariffs, passenger) {
	if (line.fare_full != null) {
		const fare = passenger === "indirimli" ? (line.fare_reduced ?? line.fare_full) : line.fare_full;
		return { fare, source: "hat" };
	}
	const tier = ["ekspres", "ring"].includes(line.category) ? line.category : "normal";
	const t = tariffs.find((x) => x.mode === "otobus" && x.tier === tier);
	if (!t) throw new Error("Otobüs tarifesi bulunamadı");
	return { fare: passenger === "indirimli" ? t.reduced : t.full, source: "genel_tarife" };
}

/**
 * Tramvay ücreti (istasyon sayısı kademesine göre).
 * @param {"1-24" | "1-42" | "kampus"} tier
 * @param {{ mode: string, tier: string, full: number, reduced: number, label: string }[]} tariffs
 * @param {Passenger} passenger
 */
export function tramFare(tier, tariffs, passenger) {
	const t = tariffs.find((x) => x.mode === "tramvay" && x.tier === tier);
	if (!t) throw new Error(`Tramvay kademesi bulunamadı: ${tier}`);
	return { fare: passenger === "indirimli" ? t.reduced : t.full, label: `Tramvay (${t.label})` };
}
