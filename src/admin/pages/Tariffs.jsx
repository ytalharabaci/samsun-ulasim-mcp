import { adminApi } from "../api.js";
import CableCarForm from "../parts/CableCarForm.jsx";
import FerryForm from "../parts/FerryForm.jsx";
import RulesForm from "../parts/RulesForm.jsx";
import TariffTable from "../parts/TariffTable.jsx";
import { Loading } from "../ui.jsx";
import { useLoad } from "../util.js";

export default function Tariffs() {
	const data = useLoad(() => adminApi.tariffs());
	return (
		<>
			<h1 className="text-2xl font-bold">Tarife</h1>
			<p className="text-sm text-ink-2">Hattın kendi ücreti varsa genel tarifeyi ezer. Ücret hesabı bu değerleri anında kullanır.</p>
			{data.loading && !data.data && <Loading />}
			{data.error && <p className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-ink">{data.error.message}</p>}
			{data.data && (
				<>
					<TariffTable initial={data.data.tariffs} onSaved={data.reload} />
					<RulesForm initial={data.data.rules} onSaved={data.reload} />
					<CableCarForm initial={data.data.cableCar} onSaved={data.reload} />
					<FerryForm initial={data.data.ferry} onSaved={data.reload} />
				</>
			)}
		</>
	);
}
