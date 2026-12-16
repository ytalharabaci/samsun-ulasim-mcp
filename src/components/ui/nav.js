// Menü öğeleri: üst menü (≥ 640px), alt sekme çubuğu (< 640px) ve footer aynı dosyadan beslenir.

const isLines = (p) => p === "/hatlar" || p.startsWith("/hat/");

export const NAV = [
	{ href: "/", label: "Ana sayfa", match: (p) => p === "/", header: true, tab: true },
	{ href: "/hatlar", label: "Hatlar", match: (p) => isLines(p) || p === "/tramvay", header: true, tab: true },
	{ href: "/tramvay", label: "Tramvay", match: (p) => p === "/tramvay", header: true },
	{ href: "/ucret", label: "Ücret hesapla", short: "Ücret", match: (p) => p === "/ucret", header: true, tab: true },
	{ href: "/duyurular", label: "Duyurular", match: (p) => p === "/duyurular" || p.startsWith("/duyurular/"), header: true },
	{ href: "/favoriler", label: "Favoriler", match: (p) => p === "/favoriler", tab: true },
];

export const FOOTER_GROUPS = [
	{
		title: "Ulaşım",
		links: [
			{ href: "/hatlar", label: "Hatlar ve sefer saatleri" },
			{ href: "/tramvay", label: "Tramvay" },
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
