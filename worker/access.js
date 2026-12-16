import { createRemoteJWKSet, jwtVerify } from "jose";

/** @type {Map<string, ReturnType<typeof createRemoteJWKSet>>} */
const jwksCache = new Map();

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Cloudflare Access koruması. Access önde isteği zaten süzer; Worker ayrıca
 * Cf-Access-Jwt-Assertion JWT'sini imza, issuer ve AUD açısından doğrular (derinlemesine savunma).
 *
 * Yerel geliştirme: Access ayarları (ACCESS_AUD / ACCESS_TEAM_DOMAIN) tanımlı değilse ve
 * istek localhost'a geliyorsa doğrulama atlanır. Production'da host her zaman gerçek alan adıdır;
 * ayarlar eksikse istek reddedilir (fail closed).
 *
 * @type {import("hono").MiddlewareHandler}
 */
export async function requireAccess(c, next) {
	const { ACCESS_AUD: aud, ACCESS_TEAM_DOMAIN: team } = c.env;

	if (!aud || !team) {
		if (LOCAL_HOSTS.has(new URL(c.req.url).hostname)) {
			c.set("adminEmail", "dev@localhost");
			return next();
		}
		return c.json({ error: "Yönetim erişimi yapılandırılmamış" }, 503);
	}

	const token = c.req.header("Cf-Access-Jwt-Assertion");
	if (!token) return c.json({ error: "Yetkisiz" }, 401);

	const issuer = `https://${team}`;
	let jwks = jwksCache.get(issuer);
	if (!jwks) {
		jwks = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
		jwksCache.set(issuer, jwks);
	}

	try {
		const { payload } = await jwtVerify(token, jwks, { issuer, audience: aud });
		c.set("adminEmail", payload.email);
	} catch {
		return c.json({ error: "Geçersiz erişim belirteci" }, 403);
	}
	return next();
}
