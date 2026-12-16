import { badgeKind } from "../../lines.js";

const KIND = { bus: "bg-bus", tram: "bg-tram", night: "bg-night" };
const SIZE = {
	md: "h-9 min-w-12 px-2 text-base",
	lg: "h-12 min-w-16 px-3 text-xl",
};

/**
 * Hat rozeti: otobüs, tramvay ve gece için ayrı renk, hepsinde beyaz yazı (≥ 4.5:1, iki temada da).
 * Dekoratiftir; hat türü ve kodu ekran okuyucuya satırın kendi metniyle söylenir.
 */
export function LineBadge({ item, size = "md" }) {
	return (
		<span
			className={`inline-flex shrink-0 items-center justify-center rounded-md leading-none font-bold text-white tabular-nums ${KIND[badgeKind(item)]} ${SIZE[size]}`}
			aria-hidden="true"
			translate="no"
		>
			{item.code || "—"}
		</span>
	);
}
