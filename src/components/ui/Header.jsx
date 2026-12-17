import { Link } from "wouter";
import { Logo } from "./Logo.jsx";
import { activeHref, NAV } from "./nav.js";

export function Header({ path }) {
	const active = activeHref(path);
	return (
		<header className="z-40 border-b border-line bg-surface lg:sticky lg:top-0">
			<div className="h-1 bg-brand" aria-hidden="true" />
			<div className="mx-auto flex h-14 max-w-page items-center gap-6 px-4 sm:h-16 lg:px-6">
				<Link href="/" className="no-underline" aria-label="Samsun Ulaşım ana sayfa">
					<Logo />
				</Link>
				<nav aria-label="Ana menü" className="ml-auto hidden h-full sm:block">
					<ul className="flex h-full">
						{NAV.filter((n) => n.header).map((item) => {
							const current = item.href === active;
							return (
								<li key={item.href} className={item.wideOnly ? "hidden h-full lg:block" : "h-full"}>
									<Link
										href={item.href}
										aria-current={current ? "page" : undefined}
										className={`flex h-full items-center border-b-[3px] whitespace-nowrap px-3 pt-[3px] font-semibold no-underline transition-colors lg:px-4 ${
											current ? "border-brand text-ink" : "border-transparent text-ink-2 hover:text-ink"
										}`}
									>
										{item.label}
									</Link>
								</li>
							);
						})}
					</ul>
				</nav>
			</div>
		</header>
	);
}
