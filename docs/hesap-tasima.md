# Cloudflare hesabı taşıma planı

Proje kişisel hesaptan (`ytalharabaci`) Samsun Ulaşım için açılan ayrı hesaba (`samsunulasim`) taşınacak. Bu belge, taşımanın hangi sırayla ve hangi komutlarla yapılacağını kayıt altına alır. Taşıma henüz yapılmadı; o güne kadar her şey eski hesapta çalışır.

## Zamanlama

- `samsunulasim.com` Cloudflare Registrar'da **17 Aralık 2026**'da kaydedildi. Registrar, alan adını başka bir Cloudflare hesabına ancak kayıttan **10 gün sonra** taşımaya izin veriyor: en erken **28 Aralık 2026**.
- Plan: hazırlık (A) önceden, kesintisiz yapılır; geçiş (B) yılbaşına doğru tek oturumda yapılır.
- Taşımadan sonra alan adı 30 gün boyunca başka bir kayıt firmasına transfer edilemez. Bu proje için sorun değil.

## Taşınmayanlar ve yeniden kurulacaklar

| Ne | Durum |
|---|---|
| Worker'lar, D1, R2 | Yeni hesapta yeniden oluşturulur; veri kopyalanır (A) |
| Zone ayarları: DNS, yönlendirme kuralları, Email Routing, HSTS | Taşımada **gelmez**; yeni zone'da yeniden kurulur (B3) |
| SSL sertifikası | Yeni zone'da yeniden verilir; birkaç dakikalık kesinti olabilir |
| Access uygulamaları, Zero Trust takım alan adı | Yeni hesapta yeniden kurulur; `ACCESS_AUD` ve `ACCESS_TEAM_DOMAIN` değişir |
| Analytics Engine geçmişi | Taşınmaz; yeni hesapta sıfırdan başlar |
| workers.dev adresleri | Değişir (`*.samsunulasim.workers.dev`); asıl adres alan adı olduğu için önemsiz |
| GitHub secret'ları | Yeni hesabın token'ı ve hesap kimliği girilir |

## Komut kuralı

Her komut `cf` ile çalışır (Wrangler ve rclone yok). Hesap, komut başına ortam değişkeniyle seçilir:

```bash
export OLD=<eski hesap kimliği>
export NEW=<yeni hesap kimliği>
CLOUDFLARE_ACCOUNT_ID=$NEW cf d1 list
```

Komutlar önce `--dry-run` ile önizlenir.

## A. Hazırlık (28 Aralık'tan önce, kesintisiz)

1. **Oturum.** `cf auth login --force` ile yeniden girilir. Tarayıcıdaki izin ekranında **iki hesap da** seçilmeli. Kontrol: `cf accounts list` iki hesabı gösterir.
2. **Zero Trust.** Yeni hesapta panelden Zero Trust açılır, takım adı seçilir. Bu ad yeni `ACCESS_TEAM_DOMAIN` olur.
3. **Kaynaklar** (yeni hesapta):
   - `cf d1 create`: `samsun-ulasim` ve `samsun-ulasim-staging` (konum: EEUR). Çıkan kimlikler `resources.js`'e yazılır.
   - `cf r2 buckets create samsun-ulasim-files`.
   - Analytics Engine dataset'leri ilk yazmada kendiliğinden oluşur.
   - Rate limit namespace'leri hesap içinde geçerli; `resources.js`'teki numaralar aynen kullanılabilir.
4. **Kod değişikliği** (tek PR):
   - `resources.js`: yeni `accountId` ve yeni D1 kimlikleri. `domains` geçici olarak boş, çünkü alan adı henüz eski hesapta.
   - `cloudflare.config.ts`: `accountId: target.accountId`.
5. **Şema.** `node scripts/migrate.js` (production ve `--mode staging`).
6. **Veri (D1).**
   - Eski D1, bundle biçiminde dışa aktarılır. Yazılacak küçük bir script, `scripts/export-remote.js`, bunu yapar: `worker/backup.js` içindeki `exportBundle`'ı `cf d1 query` üzerinden çalıştırır, sonucu JSON dosyasına yazar.
   - Bundle yeni D1'e `node scripts/seed-remote.js <bundle.json>` ile yüklenir. `importBundle` hatları, durakları, seferleri, tarifeleri, tramvay istasyonlarını, duyuruları, SSS'yi ve havalimanı servisini kapsar.
   - Panel düzenlemeleri bu yolla taşınır.
7. **Dosyalar (R2).**
   - 91 nesne, yaklaşık 139 MB: `pdfs/`, `images/`, `data/`, `snapshots/`, `staging/`.
   - Eski bucket listelenir (`cf r2 objects list`), her nesne `cf r2 objects get` ile indirilip yeni hesaba `cf r2 objects put` ile yüklenir.
   - Kontrol: iki tarafta nesne sayısı ve toplam boyut aynı.
8. **Access.**
   - Yeni hesapta iki uygulama kurulur (production, staging). Yollar `/admin` ve `/api/admin`, politika "Yalnızca proje sahibi".
   - `ACCESS_AUD` ve `ACCESS_TEAM_DOMAIN` secret'larını kullanıcı her Worker'a kendisi girer.
9. **Deneme deploy'u.**
   - Yerelden yeni hesaba deploy edilir. Alan adı yok, Worker yalnızca workers.dev'de çalışır.
   - Kontrol: `node scripts/smoke-remote.js --url https://samsun-ulasim.samsunulasim.workers.dev` (staging için de aynısı).
   - Bu sırada CI hâlâ eski hesaba deploy eder.
10. **GitHub token'ı.**
    - Yeni hesap için API token'ını kullanıcı panelden oluşturur (`cf`'nin OAuth oturumu token oluşturamıyor).
    - Gereken izinler: Workers, D1, R2, Analytics, Rate Limiting, Workers Routes/Custom Domains.
    - Token geçiş gününe kadar bekletilir.

## B. Geçiş (28 Aralık sonrası, tek oturum)

1. **Son kopya.**
   - Eski D1'den yeni bir bundle alınır (A6). Bu adım hazırlıktan sonra panelde yapılan düzenlemeleri yakalar.
   - Bundle yeni D1'e yüklenir. R2'de yeni dosya varsa o da kopyalanır.
   - `cf dns records export --zone samsunulasim.com` ile DNS kayıtları saklanır.
   - DNSSEC kapalı olmalı.
2. **Alan adı.**
   - Yeni hesapta alan adı "website" olarak eklenir ve Free plan seçilir.
   - Eski hesapta: Registrar → Manage Domain → Configuration → hesap taşıma, hedef olarak yeni hesap kimliği girilir.
   - Yeni hesabın e-postasına gelen istek 5 gün içinde onaylanır; onaylanmazsa iptal olur.
3. **Yeni zone'un ayarları.**
   - **Email Routing:** açılır (MX/SPF/DKIM kayıtları kendiliğinden eklenir). `bilgi@samsunulasim.com` yönlendirme kuralı yeniden kurulur, hedef adres yeniden doğrulanır.
   - **Yönlendirme kuralları:** `node scripts/redirect-rules.js --check`, ardından `--apply`. Kurallar `resources.js`'ten üretilir: site → panel host'u.
   - **HSTS:** `security_header` ayarı, max-age 31536000 ve includeSubDomains ile (Worker'daki değerle aynı).
   - **Web Analytics:** isteğe bağlı.
4. **Yayın.**
   - `resources.js` `domains` geri açılır.
   - GitHub'da `staging` ve `production` ortamlarının `CLOUDFLARE_API_TOKEN` ve `CLOUDFLARE_ACCOUNT_ID` secret'ları yeni hesaba çevrilir.
   - Access uygulamalarına alan adı yolları eklenir: `samsunulasim.com`, `admin.samsunulasim.com`, `staging.samsunulasim.com`, `staging-admin.samsunulasim.com`.
   - PR → staging → production; deploy ve smoke.
5. **Kontrol.** Demo akışı:
   - MCP'de R4 sıradaki sefer,
   - 23,00 TL'lik aktarma hesabı,
   - PWA'nın çevrimdışı açılması,
   - panelde bir değişikliğin sitede görünmesi.

   Ayrıca `bilgi@`'ye deneme e-postası gönderilir.
6. **Eski hesabın temizliği** (ayrı onayla, en az bir hafta sonra):
   - Worker'lar `samsun-ulasim` ve `samsun-ulasim-staging`,
   - D1 veritabanları,
   - `samsun-ulasim-files` bucket'ı,
   - iki Access uygulaması.

   Hesaptaki başka projelere ve başka Access uygulamalarına dokunulmaz.

## Geri dönüş

- A aşamasında yalnızca yeni hesaba yazılır; eski hesap hiç değişmez.
- B4'e kadar CI eski hesaba deploy etmeye devam eder.
- Alan adı taşındıktan sonra sorun çıkarsa geri dönüş yolu: kod ve secret'lar eski hesaba geri çevrilmez, sorun yeni hesapta düzeltilir. Eski hesaptaki veri temizliğe kadar yedek olarak durur.
