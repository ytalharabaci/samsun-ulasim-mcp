# CI/CD ve DevSecOps: development → staging → production

## Context
Bugün kod yerelde yazılıyor ve doğrudan `pnpm deploy` ile canlıya çıkıyor. Test, güvenlik taraması ve ara ortam yok. GitHub reposu public ve henüz boş: `ytalharabaci/samsun-ulasim-mcp` var ama hiçbir şey push edilmedi.

Hedef üç ortamlı bir akış:

| Ortam | Nerede | Ne olur |
|---|---|---|
| Development | Yerel (`pnpm dev`, yerel D1/R2) | Kod, birim test |
| Staging | `samsun-ulasim-staging` Worker | `staging` dalına merge: test, migrasyon, deploy, smoke, OWASP ZAP |
| Production | `samsun-ulasim` Worker (bugünkü canlı) | `staging` → `main` PR'ı merge edilir, siz onaylarsınız, sonra deploy |

Kullanıcının kararları:
- **Staging kaynakları:** ayrı Worker ve ayrı D1, R2 ortak.
- **Production'a geçiş:** merge ve ardından elle onay ("production" ortamında onaylayıcı siz).
- **Cloudflare API token'ı:** kullanıcı panelden oluşturur. cf'nin OAuth oturumu token oluşturamıyor.
- **Dallar:** iki dala da doğrudan commit kapalı. `staging`'e ancak PR ile ve testler geçince girilir.
- **Araçlar** (hepsi ücretsiz; public repo olduğu için CodeQL, secret scanning ve dependency review de ücretsiz):
  - gitleaks
  - SBOM (Syft, CycloneDX)
  - CodeQL
  - OWASP ZAP baseline
  - Dependabot
  - dependency-review
  - `pnpm audit`

Araç ve komutlar: **gh CLI** ve **cf CLI**. Komutlar tahmin edilmez; `cf cli search`, `--help`, `--dry-run` ve `cf docs search` "Use cf in CI" sayfası kullanılır. Action sürümleri yazılmadan önce doğrulanır.

İlk iş: bu tasarımı `docs/superpowers/specs/2026-12-17-ci-cd-devsecops-design.md` olarak kaydet.

## Dal ve PR akışı
```text
özellik dalı ──PR──> staging ──(merge: staging deploy + smoke + ZAP)──PR──> main ──(onay)──> production
```
- `staging` ve `main` rulesets ile korunur (gh api):
  - PR zorunlu, onay sayısı 0 (tek geliştirici kendi PR'ını onaylayamaz).
  - Zorunlu kontroller geçmeli.
  - Dal güncel olmalı.
  - Force push ve dal silme kapalı.
  - Bypass yok; admin de dahil.
- `main`'e yalnızca `staging`'den PR açılabilir. Bunu `ci.yml`'deki `pr-source` işi denetler: hedef `main` ise kaynak `staging` olmalı, değilse iş kırmızı olur. Bu iş zorunlu kontroldür.
- Merge yöntemi yalnızca **merge commit**: squash `staging` ile `main`'in geçmişini ayırır. "Head dalını otomatik sil" kapalı kalır, yoksa `staging` silinir.

## Cloudflare tarafı (cf CLI)
- **`cloudflare.config.ts`** fonksiyon biçimine geçer (`defineConfig(({ mode }) => …)`; doğrulanmış "Modes" dokümanı). Mod değerleri:

  | | production (varsayılan) | staging |
  |---|---|---|
  | Worker | `samsun-ulasim` | `samsun-ulasim-staging` |
  | D1 | mevcut | yeni staging D1 |
  | AE dataseti | `samsun_ulasim_events` | `samsun_ulasim_events_staging` |
  | `FILES_PREFIX` değişkeni | `""` | `"staging/"` |
  | R2 bucket | ortak | ortak |

- Kaynak kimlikleri (D1 ID'leri, bucket, dataset) tek bir düz JS modülünde durur: `resources.js`. Hem `cloudflare.config.ts` hem `scripts/*.js` hem de `package.json` script'leri (node üzerinden) aynı yerden okur. Bugün ID üç yerde tekrar ediyor: `scripts/seed-remote.js:18`, `scripts/seed-content.js:11`, `package.json`.
- **Ortak R2'de staging ayrımı:**
  - Worker, yazdığı ve listelediği anahtarlara `env.FILES_PREFIX` ekler. Bunlar duyuru görselleri (`worker/routes/admin-content.js`, `/img` rotası `worker/index.js`), yedekler (`worker/backup.js` `BACKUP_PREFIX`) ve import anahtarı (`worker/routes/admin.js` `BUNDLE_KEY`).
  - D1'deki `image_key` mantıksal kalır (öneksiz). Önek yalnızca R2 erişiminde eklenir.
  - `pdfs/` salt okunur ve iki ortamda ortaktır.
  - Küçük saf yardımcı `fileKey(env, key)` birim testlidir.
- `worker/analytics.js:23` `DATASET` sabiti env'den okunur (`env.EVENTS_DATASET`). Staging analitiği ayrı tabloya gider.
- **Staging kurulumu**, bir kez ve yerelde, cf OAuth ile:
  1. Staging D1'i oluştur (`cf cli search` ile komut bulunur).
  2. `cf d1 migrations apply <staging-id>`.
  3. `seed-remote.js --mode staging` ve `seed-content.js --mode staging`. Görseller `staging/images/…` altına gider.
  4. Staging Worker'ı ilk kez deploy et.
  5. Staging paneli için **ayrı Access uygulaması**: aynı e-posta politikası, staging host'unun `/admin` ve `/api/admin` yolları. Mevcut uygulamalara dokunulmaz.
  6. Staging Worker'a `ACCESS_AUD` ve `ACCESS_TEAM_DOMAIN` secret'ları.
- **`package.json`:**
  - `db:migrate:staging`
  - `deploy:staging` (`cf deploy --mode staging`)
  - `seed:*` script'lerine `--mode` desteği
  - Mevcut `deploy` production olarak kalır.

## GitHub Actions (`.github/workflows/`)
Ortak kurallar:
- Her action **commit SHA'sıyla sabitlenir** (sürüm yorumu yanında). Dependabot günceller.
- Varsayılan izin `contents: read`; iş bazında en az izin.
- `pnpm/action-setup` + `actions/setup-node` (pnpm önbellekli), `pnpm install --frozen-lockfile`.
- Cloudflare secret'ları yalnızca **environment secret**: `staging` ve `production` ortamlarında `CLOUDFLARE_API_TOKEN` ve `CLOUDFLARE_ACCOUNT_ID`. PR işleri token görmez; dry-run kimlik bilgisi istemez.

Workflow'lar:
1. **`ci.yml`**: PR (staging, main) ve push (staging, main) ile çalışır.
   - `pr-source`: main'e yalnızca staging'den PR.
   - `test`: `pnpm test` ve `pnpm build`.
   - `deploy-check`: `cf deploy --dry-run`, hedef dala göre mod.
2. **`security.yml`**: PR, push ve haftalık.
   - `gitleaks`: tüm geçmiş, `fetch-depth: 0`; kişisel hesapta ücretsiz action ya da doğrudan binary. Gerekirse `.gitleaks.toml` ile bilinen yanlış pozitifler (D1 ID'leri gibi gizli olmayan kimlikler).
   - `dependency-review`: yalnızca PR'da; yüksek önemde açık ve uyumsuz lisans PR'ı durdurur.
   - `audit`: `pnpm audit --prod --audit-level high`.
   - `sbom`: Syft (`anchore/sbom-action`), CycloneDX JSON artifact. main'de ayrıca `actions/attest-sbom` ile imzalı SBOM attestation'ı (public repoda ücretsiz).
3. **`codeql.yml`**: `javascript-typescript` ve `actions` dilleri, `security-extended` sorguları; PR, push ve haftalık.
4. **`deploy-staging.yml`**: `staging`'e push (merge) ile çalışır, `environment: staging`.
   - Sırayla: `pnpm test`, `cf d1 migrations apply <staging>` (migrasyon testi), `cf deploy --mode staging`.
   - `smoke`: post-deploy kontroller `scripts/smoke-remote.js` (node, ağ) ile yapılır.
     - `/api/health` 200.
     - Ana sayfa, `/hatlar`, `/duyurular` 200.
     - `/admin` 302 (Access).
     - MCP `calculate_fare` (indirimli R4 + tramvay 1-42, 40. dk) **23,00 TL**.
     - `get_next_departures` R4 cevap veriyor.
     - Demo akışının 1–2. adımı CI'da otomatik doğrulanmış olur.
   - `zap`: `zaproxy/action-baseline` staging URL'sine.
     - Pasif tarama; `/admin` ve `/api/admin` hariç.
     - Kurallar `.zap/rules.tsv` dosyasında: gerçek bulgular FAIL, bilinen yanlış pozitifler gerekçeli IGNORE.
     - Rapor artifact olarak saklanır; issue açma kapalı.
5. **`deploy-production.yml`**: `main`'e push (merge) ile çalışır, `environment: production`.
   - Ortam ayarı: zorunlu onaylayıcı siz, yalnızca `main` dalı.
   - Onaydan sonra: prod D1 migrasyonu, `cf deploy`, aynı smoke script'i prod URL'sine.
6. **`.github/dependabot.yml`**: `npm` (pnpm kilidini okur) ve `github-actions`, haftalık, **hedef dal `staging`**. Minor/patch güncellemeleri gruplanır.

## ZAP'in bulacağı gerçek açıklar: güvenlik başlıkları
Bugün yanıtlarda CSP ve benzeri başlıklar yok. ZAP baseline bunları kesin işaretler.
- Statik dosyalar için `public/_headers` (Workers Static Assets; sözdizimi `cf docs search` ile doğrulanır).
- Worker yanıtları için Hono'da küçük bir ortak middleware.
- Başlıklar:
  - `Content-Security-Policy`:
    - `default-src 'self'`
    - `img-src 'self' data: https://*.tile.openstreetmap.org`
    - `script-src 'self' https://static.cloudflareinsights.com`
    - `connect-src 'self' https://cloudflareinsights.com`
    - `style-src 'self' 'unsafe-inline'` (Leaflet satır içi stil kullanıyor)
    - `frame-ancestors 'none'`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy`: kamera, mikrofon ve konum kapalı.
- Doğrulama: harita, PWA, beacon ve panel konsol hatası olmadan çalışmalı (playwright); Lighthouse en iyi uygulamalar 100 kalmalı.

## Repo ayarları (gh CLI)
- Secret scanning ve **push protection** açık.
- Dependabot alerts ve security updates açık.
- Private vulnerability reporting açık.
- `SECURITY.md` eklenir.
- Ortamlar: `staging` (dal: `staging`) ve `production` (dal: `main`, onaylayıcı siz). Secret'ları **siz** girersiniz: `gh secret set CLOUDFLARE_API_TOKEN --env staging` (ve production). Değer bana yapıştırılmaz.
- **API token izinleri** (yalnızca bu hesap):
  - Account › Workers Scripts: Edit
  - Account › D1: Edit
  - Account › Workers R2 Storage: Edit
  - Account › Account Settings: Read

  Kesin listeyi uygulama anında `cf docs search` ile doğrulayıp size veririm.

## İlk push sırası (geri dönüşü zor adımlar en sonda)
1. Yerelde `gitleaks` ile **tüm geçmişi** tara (binary indirilir, scratchpad'de çalışır). Bulgu varsa push etmeden dur ve size sor: repo public.
2. `main`'i push et, `main`'den `staging`'i oluşturup push et.
3. Rulesets, ortamlar, repo güvenlik ayarları (gh api).
4. Token'ı oluşturup secret'ları girmeniz için tam adımlarla durulur.
5. Bu işin kendisi akıştan geçer:
   1. `chore/ci` dalı açılır ve `staging`'e PR atılır; tüm kontroller yeşil olur.
   2. Merge edilir: staging deploy, smoke ve ZAP çalışır.
   3. `staging` → `main` PR'ı merge edilir, siz onaylarsınız, production deploy edilir.

## Doğrulama
- **Testler:** `pnpm test` yeşil; yeni testler `fileKey` ve smoke yanıt ayrıştırıcısı için (saf kısım).
- **Dry-run:** `cf deploy --dry-run` ve `cf deploy --dry-run --mode staging`; iki modda doğru Worker adı ve bağlamalar görünmeli.
- **Yerel ve staging:** `pnpm dev` hâlâ çalışıyor (mod `development` = production bağlamaları yerel simülasyonla). Staging'de panel ayrı Access uygulamasıyla açılıyor. Staging'de yüklenen görsel R2'de `staging/images/…` altında; production'da görünmüyor.
- **PR akışı ve ruleset'ler:**
  - Doğrudan `git push origin main` reddediliyor.
  - Özellik dalından `main`'e PR'da `pr-source` kırmızı.
  - `staging` PR'ında tüm kontroller koşuyor: test, build, dry-run, gitleaks, dependency-review, audit, CodeQL.
  - Merge sonrası staging deploy, smoke (23,00 TL) ve ZAP raporu oluşuyor.
  - `main` merge'ünde production onay bekliyor; onaydan sonra deploy ve smoke koşuyor.
- **Güvenlik çıktıları:**
  - CodeQL sonuçları Security sekmesinde.
  - SBOM artifact'ı indirilebiliyor; main'de attestation `gh attestation verify` ile doğrulanıyor.
  - Dependabot ilk PR'larını `staging`'e açıyor.
- **Demo akışı:** 1–4. adımlar production'da çalışıyor, `pnpm smoke` (çevrimdışı) geçiyor.
- **CLAUDE.md:** yeni bölüm "Ortamlar ve CI/CD": dal akışı, kurallar, workflow'lar, staging kaynakları, `FILES_PREFIX`, "doğrudan `pnpm deploy` yerine PR akışı". Komutlar tablosu güncellenir. Ayrıca `docs/` altında kısa bir akış şeması.
