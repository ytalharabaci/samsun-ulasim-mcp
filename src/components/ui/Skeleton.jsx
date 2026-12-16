/** Yükleniyor iskeleti. Hareket azaltma tercihinde titreşmez. */
export function Skeleton({ className = "h-4 w-full" }) {
	return <div className={`animate-pulse rounded-md bg-line motion-reduce:animate-none ${className}`} aria-hidden="true" />;
}

/** Liste satırı biçiminde iskelet. */
export function SkeletonRows({ count = 6 }) {
	return (
		<ul className="divide-y divide-line" aria-hidden="true">
			{Array.from({ length: count }, (_, i) => (
				<li key={i} className="flex items-center gap-3 px-4 py-3">
					<Skeleton className="h-9 w-12" />
					<div className="flex-1 space-y-2">
						<Skeleton className="h-4 w-3/4" />
						<Skeleton className="h-3 w-1/3" />
					</div>
				</li>
			))}
		</ul>
	);
}
