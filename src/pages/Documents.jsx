import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { api } from "../api.js";
import { EmptyState, ErrorNotice } from "../components/ui/EmptyState.jsx";
import { DocumentIcon, SearchIcon } from "../components/ui/icons.jsx";
import { LineBadge } from "../components/ui/LineBadge.jsx";
import { PageHeader } from "../components/ui/PageHeader.jsx";
import { SkeletonRows } from "../components/ui/Skeleton.jsx";
import { lineTitle } from "../lines.js";
import { useAsync } from "../lib.js";

/** Sefer bilgilendirme belgeleri: belgesi olan hatların PDF'leri, hat koduna göre. */
export default function Documents() {
	const all = useAsync(() => api.lines(), []);
	const [q, setQ] = useState("");
	const query = useDeferredValue(q.trim().toLocaleLowerCase("tr-TR"));

	useEffect(() => {
		document.title = "Sefer bilgilendirme belgeleri · Samsun Ulaşım";
	}, []);

	const docs = useMemo(() => {
		const withPdf = all.data?.results.filter((l) => l.pdfUrl) ?? null;
		if (!withPdf || !query) return withPdf;
		return withPdf.filter((l) => `${l.code} ${lineTitle(l)}`.toLocaleLowerCase("tr-TR").includes(query));
	}, [all.data, query]);

	return (
		<>
			<PageHeader
				title="Sefer bilgilendirme belgeleri"
				description="Hatların yayımlanmış sefer saati belgeleri (PDF)."
				crumbs={[{ href: "/", label: "Ana sayfa" }, { label: "Sefer belgeleri" }]}
			/>
			<div className="mx-auto max-w-page space-y-4 px-4 py-5 sm:py-6 lg:px-6 lg:py-8">
				<div className="relative max-w-md">
					<label htmlFor="belge-ara" className="sr-only">
						Hat kodu veya adı arayın
					</label>
					<SearchIcon className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
					<input
						id="belge-ara"
						type="search"
						autoComplete="off"
						spellCheck={false}
						placeholder="Hat kodu veya adı arayın…"
						value={q}
						onChange={(e) => setQ(e.target.value)}
						className="input pl-10"
					/>
				</div>

				{all.error && <ErrorNotice error={all.error} />}
				{!docs && !all.error && (
					<div className="overflow-hidden rounded-lg border border-line bg-surface">
						<SkeletonRows />
					</div>
				)}
				{docs && (
					<>
						<p className="text-sm text-muted" aria-live="polite">
							{docs.length} belge
						</p>
						{docs.length === 0 ? (
							<div className="rounded-lg border border-line bg-surface">
								<EmptyState title={`“${q.trim()}” için belge yok`} icon={DocumentIcon}>
									Hat kodunu (R4, 12) ya da hat adını deneyin.
								</EmptyState>
							</div>
						) : (
							<ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
								{docs.map((l) => (
									<li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
										<LineBadge item={l} />
										<Link href={`/hat/${l.id}`} className="min-w-0 flex-1 font-semibold text-ink">
											<span className="sr-only">{l.code} hattı: </span>
											{lineTitle(l)}
										</Link>
										<a
											href={l.pdfUrl}
											target="_blank"
											rel="noopener"
											aria-label={`${l.code} hattının belgesini açın (PDF)`}
											className="btn btn-secondary btn-sm"
										>
											<DocumentIcon size={18} />
											Belgeyi açın (PDF)
										</a>
									</li>
								))}
							</ul>
						)}
					</>
				)}
			</div>
		</>
	);
}
