/**
 * Fotoğraf + kaynak satırı. Özgür lisanslı fotoğraflarda lisans gereği yazar ve lisans gösterilir.
 * @param {{ src: string, alt: string, width: number, height: number, credit?: { author: string, license: string, source: string, licenseUrl: string }, className?: string }} props
 */
export function Photo({ src, alt, width, height, credit, className = "" }) {
	return (
		<figure className={`overflow-hidden rounded-lg border border-line bg-surface ${className}`}>
			<img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" className="aspect-video w-full bg-brand-soft object-cover" />
			{credit && (
				<figcaption className="px-4 py-2 text-xs text-ink-2">
					Fotoğraf:{" "}
					<a href={credit.source} className="link" target="_blank" rel="noopener noreferrer">
						{credit.author}
					</a>
					,{" "}
					<a href={credit.licenseUrl} className="link" target="_blank" rel="noopener noreferrer">
						{credit.license}
					</a>
				</figcaption>
			)}
		</figure>
	);
}
