# samsun-ulasim-mcp

Samsun toplu taşıma verisini (otobüs, tramvay, teleferik, havalimanı servisi, ücretler) bir **MCP sunucusu**, bir **REST API** ve **React ile yazılmış mobil öncelikli bir PWA** üzerinden sunan demo proje. Tek bir Cloudflare Worker olarak çalışır. Veri D1'de durur ve Access ile korunan bir yönetim panelinden düzenlenir.

Canlı adres: https://samsunulasim.com (MCP: `/mcp`, panel: https://admin.samsunulasim.com/admin; eski https://samsun-ulasim.ytalharabaci.workers.dev de açık, sayfalar canonical ile alan adına işaret eder). İletişim: bilgi@samsunulasim.com · Staging: https://staging.samsunulasim.com (panel: https://staging-admin.samsunulasim.com/admin; workers.dev adresi de açık)

## Bu proje ne için var

- Bir **iş görüşmesinde gösterilecek demo**. Ticari değil, canlı bir ürün değil.
- Her karar şu soruya göre verilir: **görüşmede güvenilir çalışıyor, iyi görünüyor ve kodu gösterilebilir mi?**
- Kapsam bilerek dar tutulur: otobüs, tramvay, teleferik (Batıpark – Amisos Tepesi), havalimanı servisi (Samair), deniz ulaşımı (Altınkaya feribotu, Samsunum gezi gemileri), ücret/aktarma hesaplama; bunların yanında duyurular, sefer bilgilendirme belgeleri (PDF), sık sorulan sorular ve hakkında sayfası. Otoparklar kapsam dışıdır. Kaynak sitedeki kurumsal sayfalar (tarihçe, iletişim) kimliğe bürünmek olacağı için, kart başvurusu/bakiye yükleme ise sahte işlem ve kişisel veri gerektirdiği için bilerek yok.
- Demonun yıldızı MCP'dir: Claude'a "Atakent'ten Üniversite'ye nasıl giderim, kaça mal olur?" diye sorulur, cevap bu sunucudan gelir. PWA aynı verinin vatandaş arayüzüdür.
- Kaynak sitenin yalnızca **yapısı** referans alındı (başlık bandı + konum yolu, net menü, düzenli footer). Kimlik bizim: adı **Samsun Ulaşım**, "Yeşil ulaşım" paleti (ulaşım yeşili #11845B + sarı vurgu #F2B705, yalnızca açık tema), güzergâh şeridi logosu (`src/styles/tokens.css`, `src/components/ui/Logo.jsx`).

## Kesin kurallar

- **SAMULAŞ adı, logosu ve görsel kimliği arayüzde kullanılmaz.** Footer'da tek satır: "Resmi uygulama değildir. Kamuya açık sefer ve ücret bilgilerinden derlenmiştir."
- **Çalışma anında kaynak siteye hiçbir istek atılmaz.** Worker yalnızca D1 ve R2'deki veriyi sunar. (Kaynaklar: SAMULAŞ sitesi `samulas/samulas-snapshot/`, havalimanı servisi sitesi `samulas/samair-snapshot/`; ikisi de tek seferlik indirildi.)
- **Veri tek seferliktir.** Cron, scraper, otomatik güncelleme yok. Düzeltmeler panelden elle yapılır.
- **Kişisel veri yok.** Kullanıcı hesabı, konum geçmişi, Samkart bilgisi tutulmaz. Favoriler sadece cihazda (`localStorage`) durur. Web Analytics çerezsizdir.
- **Zaman dilimi her zaman `Europe/Istanbul`.** Workers UTC'de çalışır. "Sıradaki sefer" ve gün tipi hesapları mutlaka İstanbul saatine çevrilerek yapılır (`worker/time.js`).
- **Ücret değerleri koda gömülmez.** Rakamlar D1'de (`tariffs`, `transfer_rules`, hat ücretleri), kural mantığı `worker/fare.js`'te.
- **Paket yöneticisi pnpm.** `npm`/`npx` değil, `pnpm`/`pnpm dlx`.
- **Kütüphane API'lerini hafızadan yazma.** React, Vite, Hono, MCP SDK, wouter, vite-plugin-pwa için Context7 (`npx ctx7@latest`), Cloudflare için `cf docs search` kullan.

## Teknoloji

| Katman | Seçim |
|---|---|
| Dil | **JavaScript (ESM + JSDoc)**. Tek TS dosyası `cloudflare.config.ts` (cf istiyor). |
| Runtime | Cloudflare Workers + Static Assets, `@cloudflare/vite-plugin` ile tek dev sunucusu |
| Backend router | Hono 5 |
| Veri | **D1** (veri), **R2** (PDF'ler, ham snapshot, yedekler), **Analytics Engine** (API/MCP kullanımı, yazma), **Analytics SQL binding** (okuma) |
| Yönetim erişimi | **Cloudflare Access** (edge) + Worker içinde JWT doğrulaması (`jose`) |
| MCP | `agents` paketinin `createMcpHandler`'ı + `@modelcontextprotocol/server` 2.4.0, Streamable HTTP, `/mcp`, stateless |
| Frontend | React 19 + Vite 8, yönlendirme **wouter** (`/hat/:id` paylaşılabilir) |
| Stil | **Tailwind v4** (`@tailwindcss/vite`) + tasarım token'ları (`src/styles/tokens.css`), Atkinson Hyperlegible Next |
| Harita | Leaflet + OSM, lazy chunk |
| PWA | vite-plugin-pwa (Workbox generateSW) |
| Test | Vitest (birim), playwright-cli (çevrimdışı smoke), Lighthouse |
| Parse | `scripts/parse.js`, Node + cheerio, yerelde bir kez çalışır |

Bilinçli olarak kullanılmayanlar: TanStack Query (bir `useAsync` hook'u yetiyor), Radix ve shadcn (bundle küçük kalsın; erişilebilirlik semantik HTML ve kendi `Tabs` bileşeniyle sağlanıyor).

## Cloudflare CLI: `cf`

Bu projede Wrangler yerine **`cf`** CLI'si ve **`cloudflare.config.ts`** kullanılır.

- **Komutları tahmin etme.** `cf cli search "<ne yapmak istediğin>"` ile bul, `--help` ile doğrula, `--dry-run` ile önizle. Arama metinleri anonim olsun (ad, e-posta, ID yok).
- Wrangler komutlarını `cf`'ye birebir çevirmeye çalışma. `cf` ile yapılamayan bir adım çıkarsa dur ve kullanıcıya sor; kendiliğinden Wrangler'a geçme.
- Bilinen sınır: cf'nin OAuth oturumu API token oluşturamıyor (`cf accounts tokens ...` 403). Projede token gerektiren bir şey bırakılmadı; analitik binding ile okunur. Sorguları denemek için: `cf sql query "<SQL>" --scope-account <hesap>`.
- `cf ... --body` dosya ya da stdin okumaz; büyük gövdeler komut satırı sınırına (Windows ~32 KB, `.cmd` kabuğunda 8 KB) takılır. `scripts/seed-remote.js` bu yüzden `cf`'yi doğrudan node ile ve parça parça çağırır.

## Kaynaklar

Kimlikler tek yerde: `resources.js` (`cloudflare.config.ts`, `scripts/*.js` ve `package.json` script'leri oradan okur).

| Kaynak | Production | Staging |
|---|---|---|
| Worker | `samsun-ulasim` | `samsun-ulasim-staging` |
| Alan adı | `samsunulasim.com`, panel `admin.samsunulasim.com` (Custom Domain, `resources.js` `domains`; workers.dev de açık) | `staging.samsunulasim.com`, panel `staging-admin.samsunulasim.com` (tek seviye: ücretsiz sertifika `admin.staging…`'i kapsamaz) |
| D1 (EEUR) | `samsun-ulasim` (`6d7567ee-…`) | `samsun-ulasim-staging` (`b0ae7252-…`) |
| R2 | `samsun-ulasim-files` (ortak): `pdfs/`, `data/bundle.json`, `snapshots/`, `backups/`, `images/` | aynı bucket, `staging/` önekiyle; `pdfs/` ortak |
| Analytics Engine | `samsun_ulasim_events` | `samsun_ulasim_events_staging` |
| Access uygulaması | "Samsun Ulaşım yönetim paneli" | "Samsun Ulaşım yönetim paneli (staging)" |

Access uygulamalarının ikisi de `/admin` ve `/api/admin` yollarını korur (panel host'u, site host'u ve workers.dev'de), yalnızca proje sahibinin e-postasına izin verir.
| Rate Limiting | `API_LIMIT`, `MCP_LIMIT` (namespace'ler `resources.js`'te, ortam başına ayrı) |
| Analytics SQL binding | `ANALYTICS_SQL`: panel analitiğini token'sız sorgular (SQL API: tablo `events.analyticsEngine.samsun_ulasim_events`, örnekleme sütunu `sampleInterval`) |
| Secret'lar | `ACCESS_AUD`, `ACCESS_TEAM_DOMAIN` (her Worker'da kendi Access uygulamasının değeri) |
| Değişkenler | `FILES_PREFIX` (R2 öneki: production `""`, staging `"staging/"`), `EVENTS_DATASET` |
| Build değişkeni | `VITE_CF_BEACON_TOKEN` (varsa Web Analytics beacon'ı eklenir) |

Hesapta bu projeye ait olmayan başka Access uygulamaları var; onlara dokunma.

## Mimari

```text
PWA (React) ──┐
Claude (MCP) ─┼─> Worker (Hono) ──> D1 (isolate içi, data_version anahtarlı önbellek)
Panel (Access)┘        ├─> R2: pdfs/  data/bundle.json  snapshots/  backups/
                       └─> Analytics Engine (her API/MCP çağrısı)
Panel analitiği ──> Analytics SQL binding (token yok)
```

```text
samsun-ulasim-mcp/
├── cloudflare.config.ts          # Worker, D1/R2/AE bağlantıları, assets; moda göre (production/staging)
├── resources.js                  # iki ortamın Cloudflare kaynak kimlikleri
├── vite.config.js                # React + Cloudflare + PWA + opsiyonel Web Analytics
├── migrations/                   # 0001_init (hat verisi), 0002_content (duyurular, SSS), 0003_cable_car (teleferik ücreti + saatleri), 0004_airport (havalimanı servisi), 0005_ferry (feribot saatleri, feribot ve gemi ücretleri)
├── data/content/                 # başlangıç içeriği: seed.sql (projeyi tanıtan duyurular, SSS) + kapak görselleri
├── data/parsed/bundle.json       # parse çıktısı (git'te), import birimi
├── samulas/                      # ham snapshot (git'e girmez; R2'de arşivi var)
├── scripts/
│   ├── parse.js  parse-airport.js # snapshot'lar → bundle.json (havalimanı servisi ayrı dosyada)
│   ├── seed.js                   # yerel D1'e bundle yükler (panel import uç noktası üzerinden)
│   ├── seed-remote.js            # uzak D1'e bundle yükler (cf d1 raw, Access gerekmez); --only-airport, --local
│   ├── seed-content.js           # başlangıç duyuruları + SSS (data/content/) → D1, kapak görselleri → R2
│   ├── migrate.js                # D1 migrasyonları, hedef ortama göre
│   ├── seo.js                    # robots.txt + sitemap.xml üreticisi (vite.config.js build'de çağırır), testli
│   ├── redirects.js  redirect-rules.js # panel host'u yönlendirme kuralları (saf, testli) + zone'a yazan script (varsayılan --dry-run)
│   └── smoke-remote.js  smoke-lib.js  # yayın sonrası smoke (CI), saf MCP ayrıştırıcısı testli
├── worker/
│   ├── index.js                  # Hono app: /api, /api/admin, /mcp, /pdf/:file, /img/…
│   ├── db.js                     # katalog + versiyonlu bellek önbelleği
│   ├── services.js  timetable.js # REST ve MCP'nin ortak iş mantığı (timetable: seferler, /api/next, /api/timetable, tramvay)
│   ├── etag.js  ratelimit.js     # sürüm anahtarlı ETag (304), IP başına istek sınırı
│   ├── content-services.js       # duyurular ve SSS (REST + MCP ortak)
│   ├── time.js  fare.js  search.js  content.js  airport.js   # saf fonksiyonlar, birim testli
│   ├── airport-services.js  airport-import.js    # havalimanı servisi: REST+MCP ortak mantık, bundle/yedek ifadeleri
│   ├── importer.js  backup.js    # bundle ↔ D1 ↔ R2
│   ├── access.js  analytics.js
│   ├── files.js  security.js     # R2 anahtar öneki (fileKey), güvenlik başlıkları
│   └── routes/ api.js  mcp.js  mcp-shared.js  mcp-announcements.js  mcp-airport.js  admin.js  admin-stops.js  admin-tariffs.js  admin-airport.js  admin-content.js  admin-shared.js
├── src/                          # React
│   ├── App.jsx  api.js  lib.js (hook'lar)  lines.js  tram.js  cablecar.js  airport.js  home.js (saf, testli)
│   ├── styles/tokens.css         # renk/tip/radius/gölge token'ları, yalnızca açık tema, @theme inline
│   ├── pages/ Home  Browse (liste+detay)  LineList  LineDetail  TramDetail  CableCar  Airport  Favorites  FareCalc
│   │          Announcements  AnnouncementDetail  Documents  Faq  About
│   ├── components/ui/            # Header Footer TabBar PageHeader LineBadge LineRow Card Tabs EmptyState Skeleton Logo icons
│   ├── components/line/          # NextDeparture TimeGrid RouteStrip LineNotices
│   ├── components/home/ content/ airport/ # HomeHero, AnnouncementCard, ShuttleNext, ShuttleLine
│   ├── components/LineMap.jsx    # lazy (Leaflet)
│   └── admin/                    # lazy chunk; halka açık bundle'a ve SW önbelleğine girmez
│       ├── AdminApp.jsx  api.js  util.js  ui.jsx
│       ├── pages/ Overview  Lines  LineEdit  Stops  Tariffs  TramStations  Airport  Announcements  Faq  Analytics
│       └── parts/ LineForm  CableCarForm  TripForm  StopsEditor  StopSearch  StopForm  StopMap  AnnouncementForm  DeparturesEditor  TariffTable  RulesForm  DailyChart  daily.js
├── public/                       # ikonlar (pnpm icons), .well-known/security.txt (robots.txt ve sitemap.xml build'de üretilir)
└── test/                         # Vitest; e2e/offline-smoke.js (playwright-cli)
```

### Tasarım ilkeleri

Bu bir demo. İlkeler kodu okunur kılmak için var, soyutlama yığmak için değil. Bir arayüzün tek implementasyonu varsa ve ikincisi gerçekçi değilse, arayüzü yazma.

- **Tekrar yok:** REST ve MCP aynı `services.js` fonksiyonlarını çağırır. MCP araçları ince bir sarmalayıcıdır.
- **Saf mantık ayrı:** `time.js`, `fare.js`, `search.js` D1'den bağımsızdır ve test edilir. Arayüzde `src/lines.js` (başlık biçimi, yön birleştirme, filtre), `src/tram.js`, `src/admin/util.js` ve `parts/daily.js` de öyle.
- **Bileşen ya görüntüler ya veri bağlar.** Saf fonksiyonlar `.js` dosyalarında, bileşenler `.jsx`'te (Fast Refresh karışık export'ları sevmez).
- **Önbellek:** her yazma `settings.data_version`'ı artırır. Worker katalogu bu sürümle anahtarlar ve sürümü en fazla 10 sn'de bir kontrol eder. Aynı sürüm ETag'dir (`"v<sürüm>"`, `worker/etag.js`): sürüme bağlı uç noktalar (`versioned` middleware'i) eşleşince 304 döner, D1'e gitmez.
- **Kota:** ücretsiz plan sınırları için tasarlandı (README "Kaynak kullanımı"). Arayüz dakikalık istek atmaz: veriyi bir kez alır, "şu an"ı `useClock` ile tarayıcıda hesaplar (`src/now.js` sunucudaki saf fonksiyonları kullanır). Yeni bir "şu an" ekranı yazarken bu kalıbı izle, `setInterval` içinde API çağırma. Tüm hatların sefer tablosu (`getAllSchedules`) isolate belleğinde.
- Dosya 200 satırı geçiyorsa bölünmesi gerekiyor demektir.

## D1 şeması

`lines` (id PK = sitenin sayısal ID'si; code benzersiz değil, iki yön ayrı satır), `stops` (5 haneli kod), `line_stops` (sıralı), `line_shapes` (GeoJSON'dan [lat,lng], 5 hane), `departures` (line_id, day_type, time, has_footnote), `tariffs` (mode, tier, label, full, reduced), `transfer_rules` (key/value), `tram_headways`, `tram_stations` (panelden girilir), `settings` (`data_version`, `last_import`, `data_date` = bundle'ın `generatedAt`'i; footer'daki "Veri tarihi"; `cable_car_open`/`cable_car_close` teleferik çalışma saatleri, katalogda `cableCar`).

Panel içeriği (`0002_content.sql`): `announcements` (title, summary, body düz metin, `image_key` R2'de, `line_code` koda bağlı (yeniden import'ta bağ kopmasın diye FK değil), `published`, `published_at` ISO/UTC; gelecek tarih = zamanlanmış), `faq` (seq, question, answer). Bu tablolar katalog önbelleğine girmez, yazmaları `data_version`'ı artırmaz; bundle import'u onlara dokunmaz, yedek/geri yükleme kapsar. SSS cevaplarına ücret tutarı yazılmaz.

D1 sınırları: ifade başına 100 bağlı parametre ve 100 KB SQL; `batch()` tek sorgu sayılır ve transaction'dır. Importer bunlara göre parçalar.

## Veri hakkında verilmiş kararlar

- **Kaynak:** 80 hat, 1.481 durak, 4.417 sefer. Hat detay sayfalarında gömülü GeoJSON ve sıralı durak işaretleri var; harita bunlardan.
- **Hat ücreti genel tarifeyi ezer.** 0,00 TL olan ücret "yayımlanmamış" sayılır, genel tarifeye düşülür.
- **Aktarma kuralı:** kaynak sitedeki iki metin çelişiyordu, birleştirildi. İlk binişten sonraki 60 dk içinde ilk aktarma ücretsiz, daha pahalı hatta geçilirse fark alınır. Diğer aktarmalar 9,00 TL. Parametreler panelden değişir.
- **Tramvay:** sitede istasyon listesi ve sefer saati yok, yalnızca saat aralığına göre sefer sıklığı var. "Sıradaki" sıklıktan hesaplanır. Ücret kademeyle (1-24, 1-42, kampüs) seçilir. İstasyonlar (43, Yurtlar → Stadyum, bölgeleriyle) `data/content/tram-stations.sql`'den `node scripts/run-sql.js` ile yüklendi; koordinatlar boş, düzeltmeler panelden. Sıra numarası ücret kademesi değildir.
- **Sefer saati olmayan gün** boş liste olarak tutulur. Arayüz: "Bu gün için sefer bilgisi yayımlanmamış."
- **Teleferik** (Batıpark – Amisos Tepesi, 323 m): sefer listesi ve sıklık yok, yalnızca çalışma saatleri (10:30–22:00) var; açık/kapalı İstanbul saatine göre hesaplanır (`cableCarStatusAt`). Ücret `tariffs`'te `mode = teleferik`: `tek-yon` (tam 50, eğitim 30) ve `ucretsiz-kart` (30). Aktarma kuralına ve ücret hesaplayıcıya girmez. Saatler bundle'da `cableCar`, panelde Tarife sayfasından değişir.
- **Deniz ulaşımı** (`/deniz`, `worker/ferry.js`): Altınkaya 55 feribotu (Kayıkbaşı ↔ Kuruçay) her gün aynı saatlerde; kalkışlar `ferry_departures` (pier: `kayikbasi` | `kurucay`), gece tarifesi çarpanı `settings.ferry_night_multiplier` (1,5; tarife dışı geçişler). Ücretler `tariffs`'te: `feribot` (yolcu, tam 20 / öğrenci 10), `feribot-arac` (araç başına, tam = indirimli), `gemi` (Samsunum-1/2/3, 250 / 200). Samsunum gemilerinin kalkış yeri ve tur süresi `src/ferry.js`'te (sezonluk, saat yayımlanmaz; 2026 sezonu bitti). Aktarma kuralına girmez. Saatler ve çarpan panelde Tarife sayfasından (`PUT /api/admin/ferry`).
- **Havalimanı servisi (Samair):** 4 hat (H1 Üniversite, H2 Otogar/TTTM, H3 Yakakent–Bafra, H4 Terme–Çarşamba), 69 durak, durak bazlı ücret (100–330 TL, araçta ödenir; indirim yok). Tablolar ayrı (`airport_lines`, `airport_stops`, `airport_trips`), çünkü durak kodları otobüs duraklarıyla kısmen çakışıyor (aynı kod başka yer). **Seferler tarih bazlıdır** (uçuşlara göre, her gün farklı); snapshot'ta 17–20 Aralık 2026 var. Sonraki günler panelden elle girilir (Havalimanı sayfası); veri olmayan günde arayüz ve MCP kaynak siteye (samair.samsun.bel.tr/seferler) yönlendirir. Kalkış hattın ilk durağındandır, ara durak geçiş saati yayımlanmıyor. Rezervasyon bu sitede yok (kişisel veri), dış bağlantı. Aktarma kuralına girmez. Mevcut veritabanına yalnızca bu bölüm: `node scripts/seed-remote.js --only-airport [--mode staging | --local]`.
- Bilinen veri hatası: 32582 kodlu durak iki farklı adla geçiyor. Panelden düzeltilebilir.

## MCP araçları

| Araç | Ne yapar |
|---|---|
| `search_lines` | Hat kodu, adı, durak veya önemli lokasyona göre arar. |
| `get_line` | Hat detayı: güzergâh başı/sonu, duraklar, önemli lokasyonlar, ücret. |
| `get_next_departures` | İstanbul saatine göre sıradaki seferler (`line: "tramvay"` sıklık, `line: "teleferik"` açık/kapalı, `line: "feribot"` iki yönün kalkışlarını verir). Opsiyonel `at`, `day`. |
| `calculate_fare` | Yolculuk planı için toplam ücret, adım adım ve hangi kuralın uygulandığıyla. |
| `get_fare_tariff` | Genel tarife (otobüs, tramvay, teleferik, feribot yolcu/araç, gezi gemileri) ve aktarma kuralı. |
| `get_airport_shuttle` | Havalimanı servisi: semt/durak adına göre hat ve ücret, sıradaki servisler uçuş bilgisiyle (`from`, `line`, `date`, `at`). |
| `get_announcements` | Yayındaki duyurular, opsiyonel `line` filtresiyle; her biri tam URL'siyle. |

Açıklamalar Türkçedir ve modelin hangi aracı ne zaman çağıracağını anlatır. Hatalar: girdi hatası/bulunamadı → anlamlı mesaj, diğerleri → genel mesaj.

## REST API

- `GET /api/lines?q=` · `GET /api/lines/:id` · `GET /api/lines/:id/departures?day=&at=&limit=`
- `GET /api/timetable`: tüm hatların sefer tablosu (hat ID'si → gün tipi → saatler), `no-cache` + ETag. Arayüzün liste, favori ve hat ekranları bunu kullanır.
- `GET /api/next`: tüm hatların sıradaki seferi (bugün, yoksa yarının ilki), bellekteki sefer tablosundan, `no-store`. API kullanıcıları için.
- ETag (sürüm) alan uç noktalar: `/lines`, `/lines/:id`, `/timetable`, `/tram`, `/ferry`, `/airport`, `/stops`, `/fares`.
- İstek sınırı (`worker/ratelimit.js`, Workers Rate Limiting): `/api/*` IP başına dakikada 120, `/mcp` 60; aşılırsa 429 + `Retry-After`. `/api/admin`, `/pdf`, `/img` sınırsız. `/mcp` gövdesi ≤ 64 KB.
- `GET /api/tram/departures` · `GET /api/tram` (gün bazlı sıklık, istasyonlar, kademe ücretleri) · `GET /api/cable-car` (teleferik durumu + ücret, `no-store`) · `GET /api/airport` (hatlar, duraklar, güzergâh) · `GET /api/airport/next?line=&from=` (`no-store`) · `GET /api/airport/trips?date=&days=` (`days=2`: bugün + yarın, `lastDate` ile) · `GET /api/ferry` (feribot saatleri, yolcu/araç/gemi ücretleri, gece çarpanı; ETag) · `GET /api/stops?q=` · `GET /api/fares` · `POST /api/fare/calculate`
- `GET /api/announcements?line=&limit=` · `GET /api/announcements/:id` · `GET /api/faq` (`no-cache`: panel değişikliği hemen görünür)
- `GET /api/health`: `dataVersion`, `dataDate`
- `GET /pdf/:file` (R2'den, uzun süreli önbellek) · `GET /img/images/announcements/:file` (kapak görseli, immutable; anahtar her yüklemede yenilenir)
- `/api/admin/*` (Access): hat, durak sırası, sefer, tarife, aktarma kuralı, teleferik saatleri (`PUT /cable-car`), havalimanı servisi seferleri (`GET/POST /airport/trips`, `DELETE /airport/trips/:id`), tramvay istasyonları, import, yedek/geri yükleme, analitik.
- `/api/admin/stops` (Access): `GET ?q=&page=` (50'şer, hat sayısıyla), `GET /:code` (kullanan hatlarla), `POST` (5 haneli benzersiz kod, 409), `PUT /:code`, `DELETE /:code` (hatta ya da başlangıç/bitiş durağı olarak kullanılıyorsa 409 + hatlar).
- `/api/admin/content` (Access): duyurular `GET/POST /announcements`, `GET/PUT/DELETE /announcements/:id`, `PUT/DELETE /announcements/:id/image` (multipart, JPEG/PNG/WebP, ≤ 1 MB; silmede R2 görseli de gider); SSS `GET /faq`, `PUT /faq` (tüm liste sırasıyla, tek batch).

## Alan adı ve indeksleme

- Asıl adres `TARGETS.production.url` (`https://samsunulasim.com`). Build bunu `VITE_SITE_URL` olarak gömer; her sayfa `<link rel="canonical">` ve `og:url`'ü bu adrese çevirir (`setCanonical`), workers.dev kopyası indekslenmez.
- `robots.txt` ve `sitemap.xml` build'de üretilir (`scripts/seo.js`): production'da `/admin`, `/api/`, `/mcp` kapalı, sitemap halka açık sayfalar + her hat (`/hat/:id`); staging'de `Disallow: /` ve sitemap yok.
- İletişim: `bilgi@samsunulasim.com` (`nav.js` `CONTACT_EMAIL`, footer, Hakkında, `/.well-known/security.txt`). Gelen posta Cloudflare Email Routing ile yönlendirilir; hedef adres koda yazılmaz.
- **Yönetim paneli ayrı host'ta** (`adminUrl`): aynı Worker, aynı `/admin` yolu. Sitedeki `/admin` panel host'una, panel host'unun kökü `/admin`'e 302 ile yönlenir. Kurallar kenarda (Single Redirects, Worker'a istek düşmez), `scripts/redirects.js`'ten üretilir: `node scripts/redirect-rules.js` önizler, `--check` Cloudflare'e doğrulatır, `--apply` yazar. `/api/admin` yönlendirilmez (Access + JWT korur).
- Access uygulamaları panel host'unu da kapsamalı (`admin.samsunulasim.com/admin`, `/api/admin`; staging'de `staging-admin…`); yoksa smoke'taki panel kontrolü düşer. Smoke paneli `adminUrl`'de, yönlendirmeyi site host'unda denetler.

## PWA ve çevrimdışı

- Uygulama kabuğu ve fontlar önceden önbellekte. Sefer yanıtları (`/api/timetable`, `/…/departures`, `/api/next`, `/api/cable-car`, `/api/airport/…`), duyurular ve SSS NetworkFirst (3 sn), diğer halka açık API StaleWhileRevalidate, `/img/` CacheFirst.
- `/admin`, `/api/admin`, `/mcp`, `/pdf`, `/img`, `/robots.txt`, `/sitemap.xml`, `/.well-known/` navigasyonu service worker dışında. Panel chunk'ları (`AdminApp-*`, `StopMap-*`) önbelleğe alınmaz; panele yeni lazy chunk eklenirse `globIgnores`'a da ekle.
- Workbox `urlPattern` fonksiyonları `toString` ile sw.js'e kopyalanır: dışarıdaki yardımcılara başvuramaz, kendi içinde tam olmalı.
- Çevrimdışıyken de "sıradaki sefer" doğrudur: önbellekteki sefer tablosundan cihazın saatine (İstanbul saatine çevrilerek) göre hesaplanır. Veri, önbelleğe son yazıldığı andaki sürümdür.

## UI/UX standartları

Tasarım işine başlamadan `frontend-design` skill'ini yükle. Grafik için `dataviz` (paleti `validate_palette.js` ile doğrula). Bitirdiğinde `web-design-guidelines` ile denetle, playwright-cli ile 375×812, 768×1024, 1280×800 ve 1920×1080 ekran görüntüsü al (yalnızca açık tema).

**Tasarım sistemi:** renkler yalnızca `tokens.css`'teki değişkenlerden gelir (Tailwind'in varsayılan paleti kapalı: `--color-*: initial`). Tek tema: açık (`color-scheme: light`); koyu tema bilerek yok. Sarı vurgu (`accent`) yalnızca dolgu, üstündeki yazı `--on-accent` (koyu); metin rengi olarak yeşil `link`/`accent-ink` kullanılır. Rozetler: otobüs `bus`, tramvay `tram`, gece `night`, hepsinde beyaz yazı. Ortak sınıflar `@layer components`'ta (`btn`, `field`, `data-table`, `segmented`, `tool-btn`, `form-compact`), `input` ise `@utility` (başka kuralda `@apply` edilebilsin). `components/ui/` hiçbir sayfayı bilmez.

**Düzen:** `/` arama odaklı ana sayfa (büyük arama + ilk 5 eşleşme, sık aranan hatlar, tramvayın şu anki sıklığı, ulaşım seçenekleri fotoğraf kartları, favoriler, son 3 duyuru; menüde zaten olan sayfalar için ayrı "hızlı erişim" bölümü bilerek yok). < 640px sade header + alt sekme çubuğu (Ana sayfa / Hatlar / Ücret / Favoriler); 640–1024 yatay menü (Ana sayfa, Hatlar, Tramvay, Ücret hesapla, Duyurular; ≥ 1024'te Teleferik de), liste iki sütun; ≥ 1024 sticky header, içerik en fazla 1200px, `/hatlar`, `/hat/:id` ve `/tramvay` solda liste, sağda detay. Diğer sayfalar: `/teleferik`, `/havalimani`, `/deniz`, `/duyurular`, `/duyurular/:id`, `/sefer-bilgilendirme`, `/sss`, `/hakkinda` (footer'da Ulaşım/Bilgi sütunları). Gidiş/dönüş aynı kodda tek satır (`groupDirections`), yön detayda sekmeyle seçilir. URL durumu: `?tur=` (filtre), `?q=` (ana sayfadan gelen arama), `?gun=` (gün), yön yolun kendisi.

**Dil:** kurumsal, kısa, "siz" dili ("Hat veya durak arayın…", "Kaydedin").

- Önce 360px. Dokunma hedefleri ≥ 44×44px. Güvenli alanlar dikkate alınır.
- WCAG 2.2 AA: metin kontrastı ≥ 4.5:1 (beyaz/#11845B 4.69, vurgu üstü metin `--on-accent` 8.87), görünür focus, semantik HTML önce.
- `prefers-reduced-motion` desteklenir.
- Her veri ekranının yükleniyor (skeleton), boş ve hata durumu var.
- Metinler Türkçe, kısa. Saat, tarih, para `Intl` ile `tr-TR`. Karşılaştırmalarda `toLocaleLowerCase("tr-TR")`.
- Lighthouse mobil hedefi ≥ 90 (son ölçüm, yeşil tema + ana sayfadan sonra: `/` 100/100/100/100, `/hatlar` 99/100/100/100, `/duyurular` 98/100/100/100).

## Komutlar

| Ne | Komut |
|---|---|
| Geliştirme | `pnpm dev` (React + Worker + yerel D1/R2) |
| Test | `pnpm test` |
| Snapshot'ı yeniden parse et | `pnpm parse` |
| Yerel D1 kurulumu | `pnpm db:migrate:local`, sonra dev açıkken `pnpm seed` |
| Uzak D1 kurulumu | `pnpm db:migrate:remote`, sonra `pnpm seed:remote` (staging: `db:migrate:staging`, `seed:staging`) |
| Başlangıç duyuruları + SSS | `node scripts/seed-content.js --local` (yerel) ya da `pnpm seed:content` (uzak, staging: `seed:content:staging`); içeriği sıfırlar |
| İkonları üret | `pnpm icons` (`public/icon.svg` → PNG'ler) |
| Çevrimdışı smoke | `pnpm build && pnpm preview --port 4173`, sonra `pnpm smoke` |
| Yayın | **PR akışıyla** (aşağıda). Elle gerekirse: `pnpm run deploy` / `pnpm run deploy:staging` (`pnpm deploy` pnpm'in kendi komutudur, `run` şart) |
| Yayın sonrası smoke | `pnpm smoke:remote` (production) ya da `node scripts/smoke-remote.js --mode staging` |

Yerelde Access secret'ları yokken panel yalnızca localhost'tan açılır (`dev@localhost`). Başka her yerde fail-closed (503).

## Ortamlar ve CI/CD

| Ortam | Nerede | Ne zaman |
|---|---|---|
| Development | yerel (`pnpm dev`, yerel D1/R2) | her zaman |
| Staging | `samsun-ulasim-staging` | `staging` dalına merge |
| Production | `samsun-ulasim` | `staging` → `production` PR'ı merge edilip "production" ortamında onaylanınca |

```text
özellik dalı ──PR──> staging ──(test, migrasyon, deploy, smoke, ZAP)──PR──> production ──(onay)──> canlı
```

- **Doğrudan push kapalı.** `staging` (varsayılan dal) ve `production` ruleset'le korunur: PR zorunlu, 8 kontrol geçmeli, force push ve silme yok, bypass yok. Yalnızca merge commit (squash dalların geçmişini ayırır); "head dalını otomatik sil" kapalı.
- `production`'a yalnızca `staging`'den PR: `ci.yml`'deki "PR kaynağı" işi denetler. `production` için "dal güncel olmalı" kapalı, çünkü her yayın `production`'a staging'de olmayan bir merge commit'i ekler.
- Workflow'lar (`.github/workflows/`): `ci.yml` (PR kaynağı, test + build, `cf deploy --dry-run`), `security.yml` (Gitleaks, dependency-review, `pnpm audit`, CycloneDX SBOM; production'da imzalı attestation), `codeql.yml`, `deploy-staging.yml` (+ OWASP ZAP baseline, kurallar `.zap/rules.tsv`), `deploy-production.yml`. Dependabot PR'ları staging'e açılır.
- Action'lar commit SHA'sıyla sabit; varsayılan izin `contents: read`. Cloudflare token'ı yalnızca `staging` ve `production` ortamlarının secret'larında (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`); PR işleri görmez.
- Zorunlu kontrol adları ruleset'te geçer: bir işin `name`'ini değiştirirsen ruleset'i de güncelle (`gh api repos/{owner}/{repo}/rulesets`).
- Güvenlik başlıkları iki yerde: statik dosyalar `public/_headers`, Worker yanıtları `worker/security.js`. Test ikisinin aynı kaldığını denetler. Yeni bir dış kaynak (CDN, tile sunucusu) eklersen CSP'ye de ekle.
- Ortak R2: Worker R2'ye her erişimde `fileKey(env, key)` kullanır; D1'deki `image_key` öneksizdir.

Ayrıntılı akış ve kurulum: `docs/ci-cd.md`. Ayrı Cloudflare hesabına taşıma planı (28 Aralık 2026 sonrası): `docs/hesap-tasima.md`.

## Çalışma akışı ve skill'ler

| Ne zaman | Ne kullanılır |
|---|---|
| Yeni bir özelliğe başlarken | Superpowers: `brainstorming` → `writing-plans`. Plan onaylanmadan kod yazılmaz. |
| Saf mantık | Superpowers `test-driven-development`. Önce test. |
| Kütüphane kullanırken | Context7 CLI. |
| Cloudflare / `cf` / Workers | Cloudflare plugin skill'leri, `cf cli search`, `cf docs search`. |
| Arayüz | `frontend-design`, `dataviz`, sonra `web-design-guidelines` + playwright-cli. |
| MCP araçları | `mcp-builder`. |
| Hata ayıklarken | Superpowers `systematic-debugging`. |
| "Bitti" demeden önce | Superpowers `verification-before-completion`: testler geçiyor, build temiz, demo akışı çalışıyor. |

## Demo akışı (2-3 dakika)

1. Claude Desktop'ta MCP bağlı: "R4 sıradaki sefer ne zaman?" → doğru saat, İstanbul saatine göre.
2. "Atakent'ten bir otobüse binip 40 dakika sonra tramvaya aktarma yaparsam öğrenci olarak kaç lira öderim?" → `calculate_fare` adım adım açıklar (R4 + tramvay 1-42: 18,50 + 4,50 fark = 23,00 TL).
3. Telefonda PWA: aynı hat, aynı veri, uçak modunda bile açılıyor (`pnpm smoke`).
4. (İsteğe bağlı) Panelde bir sefer saatini değiştir ya da R4'e bağlı bir duyuru ekle → halka açık sayfada (ana sayfa, hat sayfası) ve MCP'de (`get_announcements`) anında görünür.

Her değişiklikten sonra bu adımlar hâlâ çalışıyor olmalı.

## Kod kuralları

- Kod, değişken ve fonksiyon adları İngilizce. Kullanıcıya görünen her metin Türkçe.
- Dış veri (API gövdesi, MCP girdisi) sınırda zod ile doğrulanır.
- Bileşenler fonksiyon bileşeni.
- Saf mantık için birim testi zorunlu: gece yarısını geçen seferler, gün tipi sınırları, aktarma senaryoları, panel ayrıştırıcıları.
- Kod görüşmede gösterilebilir. Okunurluk, zekice kısalıktan önce gelir.
