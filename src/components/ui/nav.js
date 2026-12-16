// Ana menü öğeleri: üst menü (≥ 640px) ve alt sekme çubuğu (< 640px) aynı listeden beslenir.

export const NAV = [
	{ href: "/", label: "Hatlar", match: (p) => p === "/" || p.startsWith("/hat/") || p === "/tramvay", tab: true },
	{ href: "/tramvay", label: "Tramvay", match: (p) => p === "/tramvay", tab: false },
	{ href: "/favoriler", label: "Favoriler", match: (p) => p === "/favoriler", tab: true },
	{ href: "/ucret", label: "Ücret hesapla", short: "Ücret", match: (p) => p === "/ucret", tab: true },
];

/** Üst menüde "Hatlar" tramvay sayfasında etkin görünmez; orada "Tramvay" etkindir. */
export const activeHref = (path) => (path === "/tramvay" ? "/tramvay" : NAV.find((n) => n.match(path))?.href);
