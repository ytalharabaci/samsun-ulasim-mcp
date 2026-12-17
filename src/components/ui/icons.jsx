// Arayüz simgeleri: 24px ızgara, 2px çizgi, currentColor. Hepsi dekoratif (aria-hidden); anlamı yanındaki metin taşır.

function Icon({ size = 20, children, className, filled = false, ...rest }) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill={filled ? "currentColor" : "none"}
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			focusable="false"
			className={className}
			{...rest}
		>
			{children}
		</svg>
	);
}

export const SearchIcon = (p) => (
	<Icon {...p}>
		<circle cx="11" cy="11" r="7" />
		<path d="m20 20-3.5-3.5" />
	</Icon>
);

export const StarIcon = ({ filled, ...p }) => (
	<Icon filled={filled} {...p}>
		<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
	</Icon>
);

export const ChevronRightIcon = (p) => (
	<Icon {...p}>
		<path d="m9 6 6 6-6 6" />
	</Icon>
);

export const ArrowLeftIcon = (p) => (
	<Icon {...p}>
		<path d="M19 12H5m6-6-6 6 6 6" />
	</Icon>
);

export const RouteIcon = (p) => (
	<Icon {...p}>
		<circle cx="6" cy="19" r="2" />
		<circle cx="18" cy="5" r="2" />
		<path d="M8 19h8.5a3.5 3.5 0 0 0 0-7h-9a3.5 3.5 0 0 1 0-7H16" />
	</Icon>
);

export const TicketIcon = (p) => (
	<Icon {...p}>
		<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
		<path d="M13 6v2m0 3v2m0 3v2" />
	</Icon>
);

export const ClockIcon = (p) => (
	<Icon {...p}>
		<circle cx="12" cy="12" r="9" />
		<path d="M12 7v5l3 2" />
	</Icon>
);

export const DocumentIcon = (p) => (
	<Icon {...p}>
		<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
		<path d="M14 3v5h5M9 13h6m-6 4h6" />
	</Icon>
);

export const InfoIcon = (p) => (
	<Icon {...p}>
		<circle cx="12" cy="12" r="9" />
		<path d="M12 11v5m0-8h.01" />
	</Icon>
);

export const HomeIcon = (p) => (
	<Icon {...p}>
		<path d="m3 11 9-7 9 7" />
		<path d="M5 10v10h5v-6h4v6h5V10" />
	</Icon>
);

export const MegaphoneIcon = (p) => (
	<Icon {...p}>
		<path d="M4 10v4a1 1 0 0 0 1 1h3l7 4V5L8 9H5a1 1 0 0 0-1 1z" />
		<path d="M18.5 9a4 4 0 0 1 0 6M8 15l1.5 5" />
	</Icon>
);

export const TramIcon = (p) => (
	<Icon {...p}>
		<rect x="6" y="6" width="12" height="12" rx="3" />
		<path d="M6 13h12M9 3h6M12 3v3M9 18l-2 3m8-3 2 3" />
	</Icon>
);

export const CableCarIcon = (p) => (
	<Icon {...p}>
		<path d="M3 4l18 4M12 6v5" />
		<rect x="6" y="11" width="12" height="9" rx="2" />
		<path d="M6 15h12" />
	</Icon>
);

export const DownloadIcon = (p) => (
	<Icon {...p}>
		<path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 20h14" />
	</Icon>
);

/** iOS Safari'nin Paylaş simgesine benzer: yukarı ok çıkan kutu. */
export const ShareIcon = (p) => (
	<Icon {...p}>
		<path d="M12 3v12M8 7l4-4 4 4" />
		<path d="M8 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-2" />
	</Icon>
);

export const HelpIcon = (p) => (
	<Icon {...p}>
		<circle cx="12" cy="12" r="9" />
		<path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6m0 3h.01" />
	</Icon>
);
