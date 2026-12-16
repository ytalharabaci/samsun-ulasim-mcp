import { InfoIcon } from "./icons.jsx";

/** Boş ya da yönlendirici durum: ne olduğu ve ne yapılabileceği. */
export function EmptyState({ title, children, action, icon: Icon = InfoIcon }) {
	return (
		<div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
			<Icon size={28} className="text-muted" />
			<p className="text-lg font-semibold">{title}</p>
			{children && <p className="max-w-sm text-ink-2">{children}</p>}
			{action && <div className="mt-2">{action}</div>}
		</div>
	);
}

/** Hata bildirimi; isteğe bağlı yeniden deneme. */
export function ErrorNotice({ error, onRetry }) {
	return (
		<div role="alert" className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-ink">
			<p className="font-semibold">{error.message}</p>
			{onRetry && (
				<button type="button" className="btn btn-secondary btn-sm mt-2" onClick={onRetry}>
					Yeniden deneyin
				</button>
			)}
		</div>
	);
}
