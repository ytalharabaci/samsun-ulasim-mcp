/**
 * Samsun Ulaşım işareti: iki durağı birleştiren güzergâh çizgisi. Kalkış noktası vurgu renginde.
 * Renkler temadan bağımsız sabittir; işaret her zeminde aynı görünür.
 */
export function LogoMark({ size = 32, className }) {
	return (
		<svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false" className={className}>
			<rect width="32" height="32" rx="7" fill="#133a63" />
			<path d="M9.5 22.5V15a5.5 5.5 0 0 1 5.5-5.5h7.5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
			<circle cx="9.5" cy="22.5" r="3.25" fill="#3cc4bf" />
			<circle cx="22.5" cy="9.5" r="3.25" fill="#fff" />
		</svg>
	);
}

export function Logo({ className = "" }) {
	return (
		<span className={`inline-flex items-center gap-2.5 ${className}`}>
			<LogoMark />
			<span className="text-lg leading-none font-bold tracking-tight text-ink">Samsun Ulaşım</span>
		</span>
	);
}
