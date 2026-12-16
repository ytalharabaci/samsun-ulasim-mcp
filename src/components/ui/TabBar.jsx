import { Link } from "wouter";
import { HomeIcon, RouteIcon, StarIcon, TicketIcon } from "./icons.jsx";
import { NAV } from "./nav.js";

const ICONS = { "/": HomeIcon, "/hatlar": RouteIcon, "/favoriler": StarIcon, "/ucret": TicketIcon };

/** Mobil alt sekme çubuğu (< 640px). Güvenli alan kadar boşluk bırakır. */
export function TabBar({ path }) {
	return (
		<nav aria-label="Ana menü" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden">
			<ul className="grid grid-cols-4">
				{NAV.filter((n) => n.tab).map((item) => {
					const current = item.match(path);
					const Icon = ICONS[item.href];
					return (
						<li key={item.href}>
							<Link
								href={item.href}
								aria-current={current ? "page" : undefined}
								className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.8125rem] font-semibold no-underline ${current ? "text-brand" : "text-muted"}`}
							>
								<Icon size={22} filled={current && item.href === "/favoriler"} />
								{item.short ?? item.label}
							</Link>
						</li>
					);
				})}
			</ul>
		</nav>
	);
}
