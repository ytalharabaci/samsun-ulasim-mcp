// Tarayıcının yükleme önerisi (beforeinstallprompt) sayfa açılır açılmaz gelir; bileşen henüz yoksa kaçmasın diye
// modül yüklenirken dinlenir (main.jsx bu dosyayı içe aktarır). Olay yalnızca Chromium tabanlı tarayıcılarda var.
import { useEffect, useState } from "react";
import { installMode } from "./install.js";

let deferred = null;
let installed = false;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

if (typeof window !== "undefined") {
	window.addEventListener("beforeinstallprompt", (e) => {
		e.preventDefault(); // tarayıcının kendi küçük çubuğu yerine bizim düğmemiz
		deferred = e;
		notify();
	});
	window.addEventListener("appinstalled", () => {
		deferred = null;
		installed = true;
		notify();
	});
}

const currentMode = () =>
	installMode({
		standalone: installed || window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true,
		ua: navigator.userAgent,
		hasPrompt: Boolean(deferred),
		touch: navigator.maxTouchPoints > 1,
	});

/** { mode, install }: install() tarayıcının yükleme penceresini açar, sonuç "accepted" | "dismissed". */
export function useInstall() {
	const [mode, setMode] = useState(currentMode);
	useEffect(() => {
		const update = () => setMode(currentMode());
		listeners.add(update);
		update();
		return () => listeners.delete(update);
	}, []);

	async function install() {
		if (!deferred) return "dismissed";
		const prompt = deferred;
		deferred = null; // olay bir kez kullanılabilir
		prompt.prompt();
		const { outcome } = await prompt.userChoice;
		notify();
		return outcome;
	}

	return { mode, install };
}
