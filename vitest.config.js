import { defineConfig } from "vitest/config";

// Saf fonksiyon testleri (time, fare, parse, search) Node'da çalışır; Worker runtime'ı gerekmez.
export default defineConfig({
	test: { include: ["test/**/*.test.js"] },
});
