# CI/CD ve DevSecOps akışı

Kod üç ortamdan geçer. Hiçbir dala doğrudan push edilemez; her değişiklik bir PR'dır.

```text
özellik dalı ──PR──> staging ──merge──> [test → migrasyon → deploy → smoke → ZAP]  (staging Worker)
                                │
                                └──PR──> production ──merge──> [onay → test → migrasyon → deploy → smoke]  (production Worker)
```

## Bir değişikliği yayına almak

1. `staging`'den dal açın, değişikliği yapın, PR'ı `staging`'e açın.
2. PR'da 8 zorunlu kontrol koşar: PR kaynağı, Test ve build, Deploy önizlemesi, Gitleaks, Bağımlılık incelemesi, pnpm audit, CodeQL (javascript-typescript), CodeQL (actions).
3. Yeşilse merge edin (yalnızca merge commit). `deploy-staging.yml` staging D1'ine migrasyonu uygular, staging Worker'ı yayınlar, smoke testini ve OWASP ZAP taramasını çalıştırır.
4. Staging'de kontrol edin (UAT): https://samsun-ulasim-staging.ytalharabaci.workers.dev
5. `staging` → `production` PR'ı açın (`gh pr create --base production --head staging`), kontroller yeşilse merge edin.
6. `deploy-production.yml` "production" ortamında onay bekler. Actions sekmesinden **Review deployments → Approve** deyin; production migrasyonu, deploy ve smoke koşar.

## Kontroller ne yakalar

| Kontrol | Yakaladığı | Ne zaman |
|---|---|---|
| PR kaynağı | `production`'a staging dışından gelen PR | her PR |
| Test ve build | birim testleri (Vitest), Vite build | her PR ve push |
| Deploy önizlemesi | `cf deploy --dry-run`: yapılandırma hataları, yanlış bağlama | her PR ve push |
| Gitleaks | geçmişin herhangi bir yerine girmiş secret | her PR, push, haftalık |
| Bağımlılık incelemesi | PR'ın eklediği yüksek önemde açık, GPL/AGPL lisans | her PR |
| pnpm audit | çalışma anı bağımlılıklarında yüksek önemde açık | her PR, push, haftalık |
| CodeQL | JS'de ve workflow'larda güvenlik açıkları (security-extended) | her PR, push, haftalık |
| SBOM | CycloneDX bağımlılık listesi (artifact); production'da imzalı attestation | her PR ve push |
| Smoke | sağlık, sayfalar, CSP, panelin Access arkasında olması, MCP'den R4 seferi ve 23,00 TL ücret | her deploy'dan sonra |
| OWASP ZAP baseline | eksik güvenlik başlıkları ve diğer pasif bulgular | staging deploy'undan sonra |

Dependabot haftalık güncelleme ve güvenlik PR'larını `staging`'e açar; onlar da aynı akıştan geçer.

SBOM attestation'ını doğrulamak için: production dalındaki "Güvenlik" çalışmasından `samsun-ulasim-worker` artifact'ını indirip
`gh attestation verify samsun-ulasim-worker.tgz -R ytalharabaci/samsun-ulasim-mcp`.

## Bir kez yapılan kurulum

Bunlar yapıldı; yeniden kurmak gerekirse:

- **Staging kaynakları** (cf OAuth ile, yerelde): staging D1'i `resources.js`'te. `pnpm db:migrate:staging`, `pnpm seed:staging`, `pnpm seed:content:staging`, `pnpm run deploy:staging`. Staging için ayrı bir Access uygulaması ve staging Worker'da `ACCESS_AUD`, `ACCESS_TEAM_DOMAIN` secret'ları.
- **GitHub** (gh CLI): `staging` varsayılan dal; iki dalda ruleset; `staging` ve `production` ortamları (production ortamında zorunlu onaylayıcı, yalnızca `production` dalı); secret scanning + push protection, Dependabot uyarıları ve güvenlik güncellemeleri, özel açık bildirimi.
- **Cloudflare API token'ı** (panelden, yalnızca bu hesap için): "Edit Cloudflare Workers" şablonu + **Account › D1 › Edit**. İki ortama da girilir:

  ```sh
  gh secret set CLOUDFLARE_API_TOKEN --env staging
  gh secret set CLOUDFLARE_API_TOKEN --env production
  gh secret set CLOUDFLARE_ACCOUNT_ID --env staging
  gh secret set CLOUDFLARE_ACCOUNT_ID --env production
  ```

## Sorun giderme

- **ZAP kırmızı:** raporu (`zap-report` artifact'ı) açın. Gerçek bulguysa düzeltin; yanlış pozitifse `.zap/rules.tsv`'ye gerekçesiyle `IGNORE` satırı ekleyin.
- **Smoke kırmızı ama deploy geçti:** Worker yayında, veri ya da davranış bozuk. Cloudflare panelinden önceki sürüme dönün (Workers › Deployments) ya da düzeltmeyi aynı akışla gönderin.
- **Bir işin adını değiştirdiniz ve PR "expected" bekliyor:** ruleset'teki zorunlu kontrol adını da güncelleyin.
