import { useEffect, useState } from "react";
import { adminApi } from "../api.js";
import { ActionStatus, Loading, Notice } from "../ui.jsx";
import { move, useAction, useLoad, useUnsavedWarning } from "../util.js";

/** Sık sorulan sorular: sıralı liste, tamamı tek seferde kaydedilir. Ücret tutarı yazmayın; tutarlar tarifeden gelir. */
export default function Faq() {
	const data = useLoad(() => adminApi.faq());
	const [rows, setRows] = useState(null);
	const [dirty, setDirty] = useState(false);
	const [problem, setProblem] = useState(null);
	useUnsavedWarning(dirty);
	const action = useAction();

	useEffect(() => {
		if (data.data) setRows(data.data.results.map(({ question, answer }) => ({ question, answer })));
	}, [data.data]);

	const update = (next) => {
		setRows(next);
		setDirty(true);
	};
	const set = (i, key) => (e) => update(rows.map((r, j) => (j === i ? { ...r, [key]: e.target.value } : r)));

	async function save(e) {
		e.preventDefault();
		const items = rows.map((r) => ({ question: r.question.trim(), answer: r.answer.trim() })).filter((r) => r.question || r.answer);
		const half = items.findIndex((r) => !r.question || !r.answer);
		if (half >= 0) return setProblem(`${half + 1}. soruda soru ya da cevap boş.`);
		setProblem(null);
		if (await action.run(() => adminApi.saveFaq(items), (r) => `${r.count} soru kaydedildi.`)) {
			setDirty(false);
			data.reload();
		}
	}

	return (
		<>
			<div>
				<h1 className="text-2xl font-bold">Sık sorulan sorular</h1>
				<p className="text-sm text-ink-2">Sıra, sayfadaki sıradır. Cevaplara ücret tutarı yazmayın; güncel tutarlar tarifeden gelir ve ücret sayfasında görünür.</p>
			</div>
			{data.loading && !rows && <Loading />}
			{data.error && <Notice tone="error">{data.error.message}</Notice>}
			{rows && (
				<form className="space-y-4" onSubmit={save}>
					{rows.length === 0 && <Notice>Henüz soru yok. “Soru ekleyin” ile başlayın.</Notice>}
					<ol className="space-y-3">
						{rows.map((r, i) => (
							<li key={i} className="space-y-2 rounded-lg border border-line bg-surface p-4">
								<div className="flex items-center gap-2">
									<span className="w-6 text-right font-semibold text-muted tabular-nums">{i + 1}</span>
									<span className="ml-auto flex gap-1">
										<button type="button" className="tool-btn" onClick={() => update(move(rows, i, -1))} disabled={i === 0} aria-label={`${i + 1}. soruyu yukarı taşıyın`}>
											↑
										</button>
										<button type="button" className="tool-btn" onClick={() => update(move(rows, i, 1))} disabled={i === rows.length - 1} aria-label={`${i + 1}. soruyu aşağı taşıyın`}>
											↓
										</button>
										<button type="button" className="tool-btn tool-btn-danger" onClick={() => update(rows.filter((_, j) => j !== i))} aria-label={`${i + 1}. soruyu silin`}>
											×
										</button>
									</span>
								</div>
								<div className="field">
									<label htmlFor={`sss-soru-${i}`}>Soru</label>
									<input id={`sss-soru-${i}`} name={`soru-${i}`} maxLength={200} autoComplete="off" value={r.question} onChange={set(i, "question")} />
								</div>
								<div className="field">
									<label htmlFor={`sss-cevap-${i}`}>Cevap</label>
									<textarea id={`sss-cevap-${i}`} name={`cevap-${i}`} rows={3} maxLength={2000} value={r.answer} onChange={set(i, "answer")} />
								</div>
							</li>
						))}
					</ol>
					{problem && <Notice tone="error">{problem}</Notice>}
					<div className="flex flex-wrap items-center gap-3">
						<button type="button" className="btn btn-secondary" onClick={() => update([...rows, { question: "", answer: "" }])}>
							Soru ekleyin
						</button>
						<button type="submit" className="btn btn-primary" disabled={action.busy}>
							Soruları kaydedin
						</button>
						<ActionStatus action={action} />
					</div>
				</form>
			)}
		</>
	);
}
