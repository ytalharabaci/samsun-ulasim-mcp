import { Link } from "wouter";
import { api } from "../../api.js";
import { useAsync } from "../../lib.js";
import { LogoMark } from "./Logo.jsx";
import { CONTACT_EMAIL, FOOTER_GROUPS, REPO_URL } from "./nav.js";

const dateFmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeZone: "Europe/Istanbul" });

export function Footer() {
	const health = useAsync(() => api.health(), []);
	const dataDate = health.data?.dataDate;
	return (
		<footer className="mt-12 border-t border-line bg-surface">
			<div className="mx-auto grid max-w-page gap-8 px-4 py-8 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)] lg:px-6 lg:py-10">
				<div className="space-y-2 text-sm text-ink-2 sm:col-span-2 lg:col-span-1">
					<p className="flex items-center gap-2 text-base font-bold text-ink">
						<LogoMark size={24} />
						Samsun Ulaşım
					</p>
					<p className="max-w-sm">Resmi uygulama değildir. Kamuya açık sefer ve ücret bilgilerinden derlenmiştir.</p>
					{dataDate && (
						<p>
							Veri tarihi: <time dateTime={dataDate}>{dateFmt.format(new Date(dataDate))}</time>
						</p>
					)}
					<p>
						İletişim:{" "}
						<a href={`mailto:${CONTACT_EMAIL}`} className="link">
							{CONTACT_EMAIL}
						</a>
					</p>
					<p>
						<a href={REPO_URL} className="link inline-flex min-h-11 items-center sm:min-h-9" target="_blank" rel="noopener noreferrer">
							Kaynak kodu GitHub'da
						</a>
					</p>
				</div>
				{FOOTER_GROUPS.map((group) => (
					<nav key={group.title} aria-labelledby={`alt-${group.title}`}>
						<h2 id={`alt-${group.title}`} className="mb-2 text-sm font-bold text-ink">
							{group.title}
						</h2>
						<ul className="text-sm">
							{group.links.map((n) => (
								<li key={n.href}>
									<Link href={n.href} className="inline-flex min-h-11 items-center text-ink-2 hover:text-ink sm:min-h-9">
										{n.label}
									</Link>
								</li>
							))}
						</ul>
					</nav>
				))}
			</div>
		</footer>
	);
}
