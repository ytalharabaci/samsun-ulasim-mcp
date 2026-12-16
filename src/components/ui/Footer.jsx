import { Link } from "wouter";
import { api } from "../../api.js";
import { useAsync } from "../../lib.js";
import { LogoMark } from "./Logo.jsx";
import { NAV } from "./nav.js";

const dateFmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeZone: "Europe/Istanbul" });

export function Footer() {
	const health = useAsync(() => api.health(), []);
	const dataDate = health.data?.dataDate;
	return (
		<footer className="mt-12 border-t border-line bg-surface">
			<div className="mx-auto grid max-w-page gap-6 px-4 py-8 sm:grid-cols-[minmax(0,1fr)_auto] lg:px-6">
				<div className="space-y-2 text-sm text-ink-2">
					<p className="flex items-center gap-2 text-base font-bold text-ink">
						<LogoMark size={24} />
						Samsun Ulaşım
					</p>
					<p>Resmi uygulama değildir. Kamuya açık sefer ve ücret bilgilerinden derlenmiştir.</p>
					{dataDate && (
						<p>
							Veri tarihi: <time dateTime={dataDate}>{dateFmt.format(new Date(dataDate))}</time>
						</p>
					)}
				</div>
				<nav aria-label="Alt menü">
					<ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm sm:flex-col">
						{NAV.map((n) => (
							<li key={n.href}>
								<Link href={n.href} className="inline-flex min-h-11 items-center text-ink-2 hover:text-ink sm:min-h-8">
									{n.label}
								</Link>
							</li>
						))}
					</ul>
				</nav>
			</div>
		</footer>
	);
}
