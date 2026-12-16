import { adminApi } from "../api.js";
import RulesForm from "../parts/RulesForm.jsx";
import TariffTable from "../parts/TariffTable.jsx";
import { Loading } from "../ui.jsx";
import { useLoad } from "../util.js";

export default function Tariffs() {
	const data = useLoad(() => adminApi.tariffs());
	return (
		<>
			<h1>Tarife</h1>
			<p className="hint">Hattın kendi ücreti varsa genel tarifeyi ezer. Ücret hesabı bu değerleri anında kullanır.</p>
			{data.loading && !data.data && <Loading />}
			{data.error && <p className="notice error">{data.error.message}</p>}
			{data.data && (
				<>
					<TariffTable initial={data.data.tariffs} onSaved={data.reload} />
					<RulesForm initial={data.data.rules} onSaved={data.reload} />
				</>
			)}
		</>
	);
}
