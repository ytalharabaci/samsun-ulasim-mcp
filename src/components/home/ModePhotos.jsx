import { Link } from "wouter";

const MODES = [
	{
		href: "/hatlar",
		label: "Otobüs hatları",
		text: "Sefer saatleri, güzergâhlar ve duraklar",
		src: "/images/otobus.webp",
		width: 738,
		height: 415,
		alt: "Şarj istasyonunda bekleyen yeşil elektrikli otobüs",
	},
	{
		href: "/tramvay",
		label: "Tramvay",
		text: "Sefer sıklığı, istasyonlar ve kademe ücretleri",
		src: "/images/tramvay.webp",
		width: 580,
		height: 326,
		alt: "Raylar üzerinde kırmızı Samsun tramvayı",
	},
	{
		href: "/teleferik",
		label: "Teleferik",
		text: "Batıpark'tan Amisos Tepesi'ne, çalışma saatleri ve ücret",
		src: "/images/teleferik.webp",
		width: 800,
		height: 533,
		alt: "Arkasında deniz görünen, halata asılı kırmızı teleferik kabinleri",
	},
	{
		href: "/havalimani",
		label: "Havalimanı servisi",
		text: "Merkez ve ilçelerden havalimanına, uçuşlara göre seferler",
		src: "/images/havalimani-servisi.webp",
		width: 800,
		height: 533,
		alt: "Çarşamba Havalimanı terminali önünde bekleyen beyaz servis otobüsü",
	},
	{
		href: "/deniz",
		label: "Deniz ulaşımı",
		text: "Altınkaya feribotu saatleri ve ücretleri, Samsunum gezi gemileri",
		src: "/images/gemi.webp",
		width: 800,
		height: 533,
		alt: "Limanda yanaşmış, beyaz gövdeli Samsunum gezi gemisi",
	},
];

/** Ana sayfa: otobüs, tramvay, teleferik, havalimanı servisi ve deniz ulaşımı için fotoğraflı geçiş kartları. */
export function ModePhotos() {
	return (
		<section aria-labelledby="ulasim-baslik">
			<h2 id="ulasim-baslik" className="mb-3 text-xl font-bold">
				Ulaşım seçenekleri
			</h2>
			<ul className="grid gap-3 sm:grid-cols-2">
				{MODES.map((m) => {
					// Tek sayıda kartta sonuncusu iki sütunu kaplar; geniş ekranda fotoğraf solda, metin sağda
					const wide = MODES.length % 2 === 1 && m === MODES.at(-1);
					return (
					<li key={m.href} className={wide ? "sm:col-span-2" : undefined}>
						<Link
							href={m.href}
							className={`group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface text-ink no-underline transition-colors hover:border-brand ${wide ? "sm:flex-row" : ""}`}
						>
							<img
								src={m.src}
								alt={m.alt}
								width={m.width}
								height={m.height}
								loading="lazy"
								decoding="async"
								className={`aspect-video w-full bg-brand-soft object-cover ${wide ? "sm:w-1/2" : ""}`}
							/>
							<span className={`flex flex-col gap-1 p-4 ${wide ? "sm:justify-center sm:p-6" : ""}`}>
								<span className="font-bold group-hover:text-link">{m.label}</span>
								<span className="text-sm text-ink-2">{m.text}</span>
							</span>
						</Link>
					</li>
					);
				})}
			</ul>
		</section>
	);
}
