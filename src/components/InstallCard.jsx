import { useState } from "react";
import { useInstall } from "../useInstall.js";
import { DownloadIcon, ShareIcon } from "./ui/icons.jsx";

const HIDE_KEY = "yukleme-karti-gizli"; // yalnızca bu cihazda

const readHidden = () => {
	try {
		return localStorage.getItem(HIDE_KEY) === "1";
	} catch {
		return false;
	}
};

/**
 * "Uygulamayı yükleyin". banner: ana sayfada, kapatılabilir, yalnızca yüklenebilirken görünür.
 * section: Hakkında sayfasında, her durumda bir açıklama gösterir.
 * @param {{ variant?: "banner" | "section" }} props
 */
export function InstallCard({ variant = "banner" }) {
	const { mode, install } = useInstall();
	const [hidden, setHidden] = useState(readHidden);
	const [message, setMessage] = useState(null);
	const banner = variant === "banner";

	if (banner && (hidden || mode === null || mode === "installed")) return null;

	function hide() {
		try {
			localStorage.setItem(HIDE_KEY, "1");
		} catch {
			/* gizli modda yazılamayabilir; yalnızca bu oturumda gizlenir */
		}
		setHidden(true);
	}

	async function onInstall() {
		const outcome = await install();
		setMessage(outcome === "accepted" ? "Uygulama yükleniyor. Ana ekranınızdan açabilirsiniz." : null);
	}

	return (
		<section aria-labelledby={`yukle-${variant}`} className="rounded-lg border border-brand/30 bg-brand-soft px-4 py-4 sm:px-5">
			<div className="flex items-start gap-3">
				<DownloadIcon size={24} className="mt-0.5 shrink-0 text-brand" />
				<div className="min-w-0 flex-1 space-y-2">
					<h2 id={`yukle-${variant}`} className="text-lg font-bold">
						{mode === "installed" ? "Uygulama bu cihazda yüklü" : "Uygulamayı yükleyin"}
					</h2>
					{mode !== "installed" && <p className="text-ink-2">Ana ekranınızdan tek dokunuşla açın. Sefer saatleri internet olmadan da görünür.</p>}
					{mode === "prompt" && (
						<div className="flex flex-wrap items-center gap-3 pt-1">
							<button type="button" className="btn btn-primary" onClick={onInstall}>
								Uygulamayı yükle
							</button>
							{banner && (
								<button type="button" className="btn btn-secondary" onClick={hide}>
									Şimdi değil
								</button>
							)}
						</div>
					)}
					{mode === "ios" && (
						<>
							<p className="text-ink">
								Safari'de alt çubuktaki <ShareIcon size={18} className="inline align-text-bottom" /> Paylaş simgesine, sonra{" "}
								<strong>Ana Ekrana Ekle</strong>'ye dokunun.
							</p>
							{banner && (
								<button type="button" className="btn btn-secondary" onClick={hide}>
									Tamam
								</button>
							)}
						</>
					)}
					{mode === null && (
						<p className="text-ink-2">
							Tarayıcınız şu an yükleme önermiyor. Chrome ya da Edge menüsünden <strong>Uygulamayı yükle</strong> veya <strong>Ana ekrana ekle</strong>{" "}
							seçeneğini kullanabilirsiniz.
						</p>
					)}
					{mode === "installed" && <p className="text-ink-2">Ana ekranınızdaki Samsun Ulaşım simgesiyle açabilirsiniz.</p>}
					{message && (
						<p role="status" className="font-semibold">
							{message}
						</p>
					)}
				</div>
			</div>
		</section>
	);
}
