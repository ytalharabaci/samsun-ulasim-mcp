import { Link } from "wouter";
import { ArrowLeftIcon } from "./icons.jsx";

/**
 * Sayfa başlığı bandı. Tablet ve masaüstünde konum yolu (breadcrumb), mobilde varsa geri bağlantısı.
 * @param {{ title: string, description?: string, crumbs?: { href?: string, label: string }[], back?: { href: string, label: string } }} props
 */
export function PageHeader({ title, description, crumbs = [], back }) {
	return (
		<div className="bg-band text-band-ink">
			<div className="mx-auto max-w-page px-4 py-5 sm:py-7 lg:px-6">
				{back && (
					<Link href={back.href} className="-ml-1 mb-2 inline-flex min-h-11 items-center gap-1.5 px-1 font-semibold text-band-ink no-underline hover:underline sm:hidden">
						<ArrowLeftIcon size={18} />
						{back.label}
					</Link>
				)}
				{crumbs.length > 0 && (
					<nav aria-label="Konum" className="mb-2 hidden text-sm sm:block">
						<ol className="flex flex-wrap items-center gap-x-2 text-band-muted">
							{crumbs.map((c, i) => (
								<li key={c.label} className="flex items-center gap-2">
									{i > 0 && <span aria-hidden="true">/</span>}
									{c.href ? (
										<Link href={c.href} className="text-band-ink underline-offset-2 hover:underline">
											{c.label}
										</Link>
									) : (
										<span aria-current="page">{c.label}</span>
									)}
								</li>
							))}
						</ol>
					</nav>
				)}
				<h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
				{description && <p className="mt-2 max-w-2xl text-band-muted">{description}</p>}
			</div>
		</div>
	);
}
