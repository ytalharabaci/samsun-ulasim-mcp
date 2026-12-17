# Güvenlik

Bu depo bir demo projedir; kullanıcı hesabı ya da kişisel veri tutmaz. Yine de bir güvenlik açığı bulursanız
lütfen herkese açık issue açmayın: GitHub'ın **Security › Report a vulnerability** (özel bildirim) özelliğini kullanın
ya da bilgi@samsunulasim.com adresine yazın. Sitedeki iletişim bilgisi: https://samsunulasim.com/.well-known/security.txt

## Pipeline'daki kontroller

| Kontrol | Nerede |
|---|---|
| Sızan secret (Gitleaks, tüm geçmiş) + GitHub push protection | `security.yml`, depo ayarı |
| Bağımlılık açıkları ve lisanslar (dependency-review, `pnpm audit`, Dependabot) | `security.yml`, `dependabot.yml` |
| Statik analiz (CodeQL, security-extended) | `codeql.yml` |
| SBOM (CycloneDX) ve production'da imzalı attestation | `security.yml` |
| Dinamik tarama (OWASP ZAP baseline, staging'e) | `deploy-staging.yml` |
| Güvenlik başlıkları (CSP, HSTS, nosniff…) | `public/_headers`, `worker/security.js` |

Yönetim paneli Cloudflare Access arkasındadır ve Worker JWT'yi ayrıca doğrular; yapılandırma yoksa kapalı kalır (503).
