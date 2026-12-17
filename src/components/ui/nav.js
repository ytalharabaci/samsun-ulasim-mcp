// Menü öğeleri: üst menü (≥ 640px), alt sekme çubuğu (< 640px) ve footer aynı dosyadan beslenir.
// wideOnly: üst menüde yalnızca ≥ 1024px (640–1024 arasında altı öğe sığmıyor).

const isLines = (p) => p === "/hatlar" || p.startsWith("/hat/");

export const NAV = [
	{ href: "/", label: "Ana sayfa", match: (p) => p === "/", header: true, tab: true },
	{ href: "/hatlar", label: "Hatlar", match: (p) => isLines(p) || p === "/tramvay", header: true, tab: true },
	{ href: "/tramvay", label: "Tramvay", match: (p) => p === "/tramvay", header: true },
	{ href: "/teleferik", label: "Teleferik", match: (p) => p === "/teleferik", header: true, wideOnly: true },
	{ href: "/ucret", label: "Ücret hesapla", short: "Ücret", match: (p) => p === "/ucret", header: true, tab: true },
	{ href: "/duyurular", label: "Duyurular", match: (p) => p === "/duyurular" || p.startsWith("/duyurular/"), header: true },
	{ href: "/favoriler", label: "Favoriler", match: (p) => p === "/favoriler", tab: true },
];

/** Projenin kaynak kodu (açık depo). */
export const REPO_URL = "https://github.com/ytalharabaci/samsun-ulasim-mcp";

/** İletişim adresi (samsunulasim.com alan adında). */
export const CONTACT_EMAIL = "bilgi@samsunulasim.com";

export const FOOTER_GROUPS = [
	{
		title: "Ulaşım",
		links: [
			{ href: "/hatlar", label: "Hatlar ve sefer saatleri" },
			{ href: "/tramvay", label: "Tramvay" },
			{ href: "/teleferik", label: "Teleferik" },
			{ href: "/havalimani", label: "Havalimanı servisi" },
			{ href: "/deniz", label: "Feribot ve gezi gemileri" },
			{ href: "/sefer-bilgilendirme", label: "Sefer bilgilendirme belgeleri" },
			{ href: "/ucret", label: "Ücret hesaplama" },
		],
	},
	{
		title: "Bilgi",
		links: [
			{ href: "/duyurular", label: "Duyurular" },
			{ href: "/sss", label: "Sık sorulan sorular" },
			{ href: "/hakkinda", label: "Hakkında" },
			{ href: "/favoriler", label: "Favoriler" },
		],
	},
];

/** Üst menüde etkin öğe. Tramvay sayfasında "Hatlar" değil "Tramvay" etkindir. */
export const activeHref = (path) => (path === "/tramvay" ? "/tramvay" : NAV.find((n) => n.header && n.match(path))?.href);
