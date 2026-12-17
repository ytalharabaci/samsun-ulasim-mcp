// Yönetim paneli ayrı alt alan adında: sitedeki /admin panel host'una, panel host'unun kökü /admin'e yönlenir.
// Kurallar kenarda (Cloudflare Single Redirects) çalışır; Worker'a istek düşmez. Uygulayan: scripts/redirect-rules.js.

const host = (url) => new URL(url).host;
const quote = (s) => JSON.stringify(s);

/**
 * Bir ortamın iki yönlendirme kuralı. 302: geri alınabilir, tarayıcı kalıcı önbelleğe almaz.
 * /api/admin yönlendirilmez (API çağrısı); orada Access ve Worker'daki JWT doğrulaması korur.
 * @param {{ url: string, adminUrl: string }} target
 */
export function redirectRules({ url, adminUrl }) {
	const site = host(url);
	const admin = host(adminUrl);
	// target_url: dinamik adres `expression`, sabit adres `value` ile verilir.
	const redirect = (target_url) => ({ from_value: { status_code: 302, preserve_query_string: true, target_url } });
	return [
		{
			description: `${site}/admin → ${admin}`,
			expression: `(http.host eq ${quote(site)} and (http.request.uri.path eq "/admin" or starts_with(http.request.uri.path, "/admin/")))`,
			action: "redirect",
			action_parameters: redirect({ expression: `concat(${quote(`https://${admin}`)}, http.request.uri.path)` }),
		},
		{
			description: `${admin}/ → /admin`,
			expression: `(http.host eq ${quote(admin)} and http.request.uri.path eq "/")`,
			action: "redirect",
			action_parameters: redirect({ value: `https://${admin}/admin` }),
		},
	];
}
