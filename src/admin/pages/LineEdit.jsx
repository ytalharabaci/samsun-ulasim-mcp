import { useEffect } from "react";
import { Link } from "wouter";
import { LineBadge } from "../../components.jsx";
import { adminApi } from "../api.js";
import DeparturesEditor from "../parts/DeparturesEditor.jsx";
import LineForm from "../parts/LineForm.jsx";
import StopsEditor from "../parts/StopsEditor.jsx";
import { Loading } from "../ui.jsx";
import { useLoad } from "../util.js";

/** Bir hattın üç düzenlenebilir parçası: bilgiler, sefer saatleri, durak sırası. Her biri ayrı kaydedilir. */
export default function LineEdit({ id }) {
	const line = useLoad(() => adminApi.line(id), [id]);
	const l = line.data;

	useEffect(() => {
		if (l) document.title = `${l.code} düzenle · Yönetim`;
	}, [l]);

	return (
		<>
			<p>
				<Link href="/hatlar">Tüm hatlar</Link>
			</p>
			{line.loading && !l && <Loading />}
			{line.error && <p className="notice error">{line.error.message}</p>}
			{l && (
				<>
					<header className="adm-line-head">
						<LineBadge line={l} large />
						<div>
							<h1>{l.name}</h1>
							<p className="hint">
								Hat numarası {l.id}.{" "}
								<a href={`/hat/${l.id}`} target="_blank" rel="noreferrer">
									Halka açık sayfada aç
								</a>
							</p>
						</div>
					</header>
					{/* key: yeniden yüklemede formlar sunucudaki son hâlden başlar */}
					<LineForm key={`f${l.updated_at}`} line={l} onSaved={line.reload} />
					<DeparturesEditor lineId={l.id} schedule={l.schedule} onSaved={line.reload} />
					<StopsEditor key={`s${l.updated_at}`} lineId={l.id} initial={l.stops} onSaved={line.reload} />
				</>
			)}
		</>
	);
}
