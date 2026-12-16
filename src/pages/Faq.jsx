import { useEffect } from "react";
import { Link } from "wouter";
import { api } from "../api.js";
import { ErrorNotice } from "../components/ui/EmptyState.jsx";
import { ChevronRightIcon } from "../components/ui/icons.jsx";
import { PageHeader } from "../components/ui/PageHeader.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { useAsync } from "../lib.js";

/** Sık sorulan sorular: panelden düzenlenir. Akordeon için semantik <details> (klavye ve ekran okuyucu kendiliğinden). */
export default function Faq() {
	const faq = useAsync(() => api.faq(), []);

	useEffect(() => {
		document.title = "Sık sorulan sorular · Samsun Ulaşım";
	}, []);

	return (
		<>
			<PageHeader title="Sık sorulan sorular" crumbs={[{ href: "/", label: "Ana sayfa" }, { label: "Sık sorulan sorular" }]} />
			<div className="mx-auto max-w-3xl px-4 py-5 sm:py-6 lg:py-8">
				{faq.error && <ErrorNotice error={faq.error} />}
				{!faq.data && !faq.error && <Skeleton className="h-72 w-full" />}
				{faq.data && (
					<div className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
						{faq.data.results.map((f) => (
							<details key={f.id} className="group">
								<summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 font-semibold hover:bg-surface-2 sm:px-5 [&::-webkit-details-marker]:hidden">
									<ChevronRightIcon className="shrink-0 text-brand transition-transform group-open:rotate-90 motion-reduce:transition-none" />
									{f.question}
								</summary>
								<p className="px-4 pb-4 pl-12 text-ink-2 sm:px-5 sm:pl-13">{f.answer}</p>
							</details>
						))}
					</div>
				)}
				<p className="mt-6 text-ink-2">
					Güncel ücretler için{" "}
					<Link href="/ucret" className="link">
						ücret hesaplama
					</Link>{" "}
					sayfasına, sitenin ne olduğu için{" "}
					<Link href="/hakkinda" className="link">
						Hakkında
					</Link>{" "}
					sayfasına bakın.
				</p>
			</div>
		</>
	);
}
