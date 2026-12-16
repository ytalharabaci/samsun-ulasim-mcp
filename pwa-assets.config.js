import { defineConfig, minimal2023Preset } from "@vite-pwa/assets-generator/config";

// İkon zaten tam kenarlı ve maskable güvenli alanına göre çizildi (public/icon.svg):
// ek kenar boşluğu verilmez, kenar dolgusu kurumsal lacivert olur.
const brand = { background: "#133a63", fit: "contain" };

export default defineConfig({
	preset: {
		...minimal2023Preset,
		transparent: { ...minimal2023Preset.transparent, padding: 0 },
		maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: brand },
		apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: brand },
	},
	images: ["public/icon.svg"],
});
