import { Skeleton } from "../components/ui/Skeleton.jsx";

/** İşlem sonucunu ekran okuyuculara da duyurur. Boşken yer kaplamaz. */
export function ActionStatus({ action }) {
	const text = action.error ?? action.message ?? "";
	return (
		<p
			role="status"
			aria-live="polite"
			className={`empty:hidden ${action.error ? "rounded-md bg-danger-soft px-3 py-2 text-ink" : "font-semibold text-ok"}`}
		>
			{text}
		</p>
	);
}

export function Loading() {
	return (
		<div className="space-y-3 py-4" aria-busy="true">
			<p className="sr-only">Yükleniyor…</p>
			<Skeleton className="h-5 w-2/5" />
			<Skeleton className="h-5 w-full" />
			<Skeleton className="h-5 w-3/4" />
		</div>
	);
}

/** Bilgi ya da hata kutusu. */
export function Notice({ tone = "info", children }) {
	return (
		<p
			role={tone === "error" ? "alert" : undefined}
			className={`rounded-lg border px-4 py-3 ${tone === "error" ? "border-danger/40 bg-danger-soft text-ink" : "border-line bg-surface-2 text-ink-2"}`}
		>
			{children}
		</p>
	);
}

/** Form alanının altındaki hata metni; alan aria-describedby ile "<id>-hata"ya bağlanır. */
export function FieldError({ id, message }) {
	if (!message) return null;
	return (
		<p id={`${id}-hata`} className="text-sm font-semibold text-danger">
			{message}
		</p>
	);
}
