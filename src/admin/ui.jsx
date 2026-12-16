/** İşlem sonucunu ekran okuyuculara da duyurur. */
export function ActionStatus({ action }) {
	return (
		<p className={`adm-status${action.error ? " is-error" : ""}`} role="status" aria-live="polite">
			{action.error ?? action.message ?? ""}
		</p>
	);
}

export function Loading() {
	return (
		<div className="section" aria-busy="true">
			<p className="sr-only">Yükleniyor…</p>
			<div className="skeleton" style={{ width: "40%" }} />
			<div className="skeleton" />
			<div className="skeleton" style={{ width: "70%" }} />
		</div>
	);
}
