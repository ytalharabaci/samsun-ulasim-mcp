/**
 * İçerik kartı. Başlık verilirse bölüm olarak adlandırılır (aria-labelledby).
 * @param {{ title?: string, id?: string, action?: import("react").ReactNode, className?: string, children: import("react").ReactNode }} props
 */
export function Card({ title, id, action, className = "", children }) {
	const headingId = title && id ? `${id}-baslik` : undefined;
	return (
		<section id={id} aria-labelledby={headingId} className={`scroll-mt-24 rounded-lg border border-line bg-surface shadow-sm ${className}`}>
			{title && (
				<div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
					<h2 id={headingId} className="text-lg font-bold">
						{title}
					</h2>
					{action}
				</div>
			)}
			<div className="p-4 sm:p-5">{children}</div>
		</section>
	);
}
