# samsun-ulasim-mcp

Samsun toplu taşıma verisini (otobüs, tramvay, ücretler) bir **MCP sunucusu**, bir **REST API** ve **React ile yazılmış mobil öncelikli bir PWA** üzerinden sunan demo proje. Tek bir Cloudflare Worker olarak çalışır.

## Bu proje ne için var

- Bir **iş görüşmesinde gösterilecek demo**. Ticari değil, canlı bir ürün değil.
- Her karar şu soruya göre verilir: **görüşmede güvenilir çalışıyor, iyi görünüyor ve kodu gösterilebilir mi?**
- Kapsam bilerek dar tutulur: otobüs, tramvay ve ücret/aktarma hesaplama. Teleferik, deniz araçları ve otoparklar kapsam dışıdır.
- Demonun yıldızı MCP'dir: Claude'a "Atakent'ten Üniversite'ye nasıl giderim, kaça mal olur?" diye sorulur, cevap bu sunucudan gelir. PWA aynı verinin vatandaş arayüzüdür.
- Kaynak sitenin tasarımı **referans alınmaz**. Arayüz sıfırdan, modern mobil uygulama standartlarına göre tasarlanır.

## Kesin kurallar

- **SAMULAŞ adı, logosu ve görsel kimliği arayüzde kullanılmaz.** Kendi adımız ve renklerimiz var. Footer'da tek satır: "Resmi uygulama değildir. Kamuya açık sefer ve ücret bilgilerinden derlenmiştir."
- **Çalışma anında kaynak siteye hiçbir istek atılmaz.** Worker sadece `data/parsed/` altındaki hazır veriyi sunar.
- **Veri tek seferliktir.** Cron, scraper, otomatik güncelleme yok.
- **Kişisel veri yok.** Kullanıcı hesabı, konum geçmişi, Samkart bilgisi tutulmaz. Favoriler sadece cihazda (`localStorage`) durur.
- **Zaman dilimi her zaman `Europe/Istanbul`.** Workers UTC'de çalışır. "Sıradaki sefer" ve gün tipi hesapları mutlaka İstanbul saatine çevrilerek yapılır.
- **Ücret değerleri koda gömülmez.** Rakamlar veride, kural mantığı kodda.
- **Kütüphane API'lerini hafızadan yazma.** React, Vite, Hono, MCP SDK, vite-plugin-pwa ve Cloudflare için güncel dokümanı Context7 veya Cloudflare docs MCP ile kontrol et.

## Teknoloji

| Katman | Seçim |
|---|---|
| Runtime | Cloudflare Workers + Static Assets |
| Dil | TypeScript, `strict: true` |
| Backend router | Hono |
| MCP | Streamable HTTP, `/mcp`, stateless |
| Frontend | React + Vite |
| Routing | React Router (her hattın paylaşılabilir bir URL'i olur: `/hat/:id`) |
| Veri çekme | TanStack Query |
| Stil | Tailwind CSS + tasarım token'ları (CSS değişkenleri) |
| Erişilebilir primitifler | Radix UI (dialog, tabs, select vb. sıfırdan yazılmaz) |
| PWA | vite-plugin-pwa (Workbox) |
| Test | Vitest, React Testing Library, Playwright CLI |
| Parse | `scripts/parse.ts`, Node + cheerio, yerelde bir kez çalışır |

Veritabanı yok. Parse edilmiş JSON, Worker'a import edilir.

## Cloudflare CLI: `cf`

Bu projede Wrangler yerine yeni **`cf`** CLI'si ve **`cloudflare.config.ts`** kullanılır.

- `cf` yeni bir araç. **Komutları tahmin etme.** `cf cli search <ne yapmak istediğin>` ile bul, `--help` ile doğrula. Cloudflare skill'i (`workers-development`) yüklüyse ona da bak.
- Wrangler komutlarını `cf`'ye birebir çevirmeye çalışma.
- **Vite entegrasyonu:** Cloudflare Vite plugin'inin `cloudflare.config.ts` ile çalışıp çalışmadığını kurulumdan önce doğrula. Çalışmıyorsa plugin'i kullanma; Vite frontend'i `dist/client`'a build etsin, Worker bu klasörü static assets olarak sunsun. İki yol da kabul, ama kararı kullanıcıya bildir.
- `cf` ile yapılamayan bir adım çıkarsa dur ve kullanıcıya sor. Kendiliğinden Wrangler'a geçme.

## Mimari

Üç katman, tek yönlü bağımlılık: **`web` → `shared` ← `worker`**. `shared` hiçbir şeye bağımlı değildir.

```text
samsun-ulasim-mcp/
├── CLAUDE.md
├── cloudflare.config.ts
├── vite.config.ts
├── package.json
├── data/
│   ├── snapshot/                 # wget çıktısı (git'e girmez)
│   └── parsed/                   # lines.json, stops.json, departures.json, fares.json
├── scripts/
│   └── parse.ts
└── src/
    ├── shared/                   # Saf domain mantığı. React'ten ve Workers'tan bağımsız.
    │   ├── types.ts
    │   ├── time.ts               # İstanbul saati, gün tipi
    │   ├── search.ts             # Türkçe duyarlı arama
    │   └── fare/
    │       ├── calculate.ts      # Kuralları sırayla uygulayan motor
    │       └── rules/            # Her kural ayrı dosya (aktarma, fark ücreti, hat özel ücret)
    ├── worker/
    │   ├── index.ts              # Hono app
    │   ├── repository.ts         # TransitRepository arayüzü + JSON implementasyonu
    │   └── routes/
    │       ├── api.ts
    │       └── mcp.ts
    └── web/
        ├── main.tsx
        ├── app/                  # Router, provider'lar, layout
        ├── features/             # Her özellik kendi klasöründe, dışarıya index.ts ile açılır
        │   ├── line-search/
        │   ├── line-detail/
        │   ├── departures/
        │   ├── fare-calculator/
        │   └── favorites/
        ├── components/ui/        # Tasarım sistemi: Button, Card, Tabs, Sheet, Skeleton...
        ├── lib/
        │   └── api-client.ts     # Tek fetch noktası
        └── styles/
            └── tokens.css        # Renk, boşluk, tipografi, radius token'ları
```

### SOLID'in bu projede anlamı

Bu bir demo. İlkeler kodu okunur kılmak için var, soyutlama yığmak için değil. Bir arayüzün tek implementasyonu varsa ve ikincisi gerçekçi değilse, arayüzü yazma.

- **Tek sorumluluk:** Bileşen ya görüntüler ya da veri bağlar, ikisini birden yapmaz. Mantık hook'lara (`useNextDepartures`), hesaplama `shared`'e gider.
- **Açık/kapalı:** Ücret hesabı kural nesnelerinden oluşur. Yeni bir kural (örneğin abonman) mevcut kodu değiştirmeden `fare/rules/` altına eklenir.
- **Liskov ve arayüz ayrımı:** `TransitRepository` küçük ve odaklıdır (`findLines`, `getLine`, `getDepartures`, `getFareTable`). JSON implementasyonu ileride D1 ile değiştirilebilir.
- **Bağımlılığın tersine çevrilmesi:** REST ve MCP route'ları `TransitRepository` arayüzüne bağlıdır, JSON dosyasına değil. React bileşenleri hook'lara bağlıdır, `fetch`'e değil.
- **Tekrar yok:** REST ve MCP aynı repository ve `shared` fonksiyonlarını çağırır. Ücret hesaplama hem Worker'da hem tarayıcıda aynı `shared/fare` koduyla çalışır (çevrimdışı hesaplama için).

### Modül kuralları

- Bir `feature` başka bir feature'ın iç dosyasını import edemez, sadece `index.ts`'inden import eder.
- `components/ui/` hiçbir feature'ı bilmez.
- Dosya 200 satırı geçiyorsa bölünmesi gerekiyor demektir.

## UI/UX standartları

Tasarım işine başlamadan `frontend-design` skill'ini yükle. Bitirdiğinde `web-design-guidelines` ile denetle.

**Mobil öncelik**
- Önce 360px genişlikte tasarla, sonra büyüt.
- Dokunma hedefleri en az 44×44px.
- Ana gezinme ekranın altında, başparmakla erişilebilir (alt tab bar: Ara, Favoriler, Ücret).
- Güvenli alanlar (`env(safe-area-inset-*)`) dikkate alınır.

**Erişilebilirlik (WCAG 2.2 AA)**
- Metin kontrastı en az 4.5:1.
- Görünür focus halkası, tam klavye erişimi.
- Semantik HTML önce, ARIA sadece gerektiğinde.
- `prefers-reduced-motion` ve `prefers-color-scheme` (koyu tema) desteklenir.

**Durumlar**
- Veri gösteren her ekranın yükleniyor (skeleton), boş ve hata durumu tasarlanır. Boş bir ekran asla açıklamasız kalmaz.
- Sefer saati olmayan günler için: "Bu gün için sefer bilgisi yayımlanmamış."

**Dil ve biçim**
- Arayüz metinleri Türkçe, kısa ve doğrudan.
- Saat, tarih ve para birimi `Intl` ile `tr-TR` biçiminde (`₺34,50`).
- Türkçe karşılaştırmalarda `toLocaleLowerCase("tr-TR")` (İ/ı sorunu).

**Hedef**
- Lighthouse mobil: Performance, Accessibility, Best Practices ve PWA ≥ 90.

## Kaynak veri hakkında bilinenler

**Parse script'ini yazmadan önce ham HTML ile doğrula.**

- **Hat listesi:** `/otobusler` (sayfalı), gece hatları `?tip=gece`. Detay `/otobus-detay/{sayısal_id}`.
- **Hat kodu benzersiz değil** ("R7 UZUN" ve "R7 KISA"). Birincil anahtar sitenin sayısal ID'sidir.
- **Duraklar 5 haneli kodlarla geçiyor**, son hane muhtemelen yönü gösteriyor.
- **Hat detayında görünür bir tam durak listesi yok**, sadece başlangıç, bitiş ve önemli lokasyonlar. Detay sayfaları 100-240 KB, bu yüzden `<script>` bloklarında gömülü durak/koordinat verisi aranmalı.
- **Sefer saatleri** hafta içi / cumartesi / pazar sekmelerinde. `*` dipnotları PDF'te (PDF'ler indirilmedi, kapsam dışı). "Sefer saatleri henüz eklenmemiştir" boş liste olarak temsil edilir.
- **Hatların kendi ücreti olabilir** (R11B gibi). Hat ücreti genel tarifeyi ezer.
- **Genel ücret tarifesi:** tramvay istasyon sayısına göre, otobüs hat tipine göre (normal, ekspres, ring), tam ve eğitim olarak.
- **Aktarma kuralı:** 1 saat içinde ücretsiz, daha pahalı hatta geçince fark alınır, 1 saatten sonra sabit aktarma ücreti. Rakamları snapshot'tan doğrula.

## Veri modeli (snapshot'a göre kesinleşecek)

```ts
interface Line {
  id: number;
  code: string;
  name: string;
  mode: "otobus" | "tramvay";
  category: "normal" | "ekspres" | "ring" | "gece" | "tramvay";
  startStop?: StopRef;
  endStop?: StopRef;
  landmarks: string[];
  fareOverride?: { tam: number; indirimli: number };
}

interface StopRef { code: string; name: string }

interface Departure {
  lineId: number;
  dayType: "hafta_ici" | "cumartesi" | "pazar";
  time: string;          // "HH:MM"
  hasFootnote: boolean;
}
```

## MCP araçları

Araç açıklamaları Türkçe yazılır ve modelin hangi aracı ne zaman çağıracağını açıkça anlatır. Tasarlarken `mcp-builder` skill'ini kullan.

| Araç | Ne yapar |
|---|---|
| `search_lines` | Hat kodu, adı, durak veya önemli lokasyona göre arar. |
| `get_line` | Hat detayı: güzergâh başı/sonu, önemli lokasyonlar, ücret. |
| `get_next_departures` | İstanbul saatine göre sıradaki seferler. Opsiyonel `at`. |
| `calculate_fare` | Yolculuk planı için toplam ücret, adım adım açıklamayla. |
| `get_fare_tariff` | Genel ücret tarifesi. |

## REST API

- `GET /api/lines?q=`
- `GET /api/lines/:id`
- `GET /api/lines/:id/departures?day=&at=`
- `GET /api/fares`
- `POST /api/fare/calculate`

## PWA ekranları

- **Ara:** Büyük arama kutusu, son bakılanlar, kategori filtreleri (otobüs / tramvay / gece).
- **Hat detayı:** Güzergâh özeti, gün sekmeleri, sefer listesi (geçmiş saatler soluk, sıradaki vurgulu ve "12 dk sonra" gibi göreli süreyle), favoriye ekle.
- **Ücret hesaplayıcı:** Hat ekle, aktarma süresini seç, yolcu tipini seç, toplamı ve adım adım açıklamasını gör. Demoda öne çıkarılacak özellik bu.
- **Favoriler:** Cihazda saklanan hatlar ve her birinin sıradaki seferi.
- Çevrimdışı çalışır. Harita ilk sürümde yok.

## Çalışma akışı ve skill'ler

| Ne zaman | Ne kullanılır |
|---|---|
| Yeni bir özelliğe başlarken | Superpowers: `brainstorming` → `writing-plans`. Plan onaylanmadan kod yazılmaz. |
| Domain mantığı (`shared/`) | Superpowers `test-driven-development`. Önce test. |
| Kütüphane kullanırken | Context7 (React, Vite, Hono, MCP SDK, TanStack Query, vite-plugin-pwa). |
| Cloudflare / `cf` / Workers | Cloudflare plugin skill'leri ve docs MCP'si. |
| Arayüz tasarlarken | `frontend-design`. |
| Arayüz bitince | `web-design-guidelines` denetimi, sonra Playwright CLI ile 390×844 viewport'ta ekran görüntüsü. |
| MCP araçları | `mcp-builder`. |
| Hata ayıklarken | Superpowers `systematic-debugging`. |
| "Bitti" demeden önce | Superpowers `verification-before-completion`: testler geçiyor, build temiz, demo akışı çalışıyor. |

## Demo akışı (2-3 dakika)

1. Claude Desktop'ta MCP bağlı: "R4 sıradaki sefer ne zaman?" → doğru saat, İstanbul saatine göre.
2. "Atakent'ten bir otobüse binip 40 dakika sonra tramvaya aktarma yaparsam öğrenci olarak kaç lira öderim?" → `calculate_fare` adım adım açıklar.
3. Telefonda PWA: aynı hat, aynı veri, uçak modunda bile açılıyor.

Her değişiklikten sonra bu üç adım hâlâ çalışıyor olmalı. Playwright CLI ile 3. adımın mobil smoke testi tutulur.

## Kod kuralları

- Kod, değişken ve fonksiyon adları İngilizce. Kullanıcıya görünen her metin Türkçe.
- `any` yok. Dış veri (API cevabı, MCP girdisi) sınırda doğrulanır (zod).
- Bileşenler fonksiyon bileşeni, props tipleri açık.
- `shared/` için birim testleri zorunlu: gece yarısını geçen seferler, gün tipi sınırları, aktarma senaryoları.
- Kod görüşmede gösterilebilir. Okunurluk, zekice kısalıktan önce gelir.

## Açık sorular

- Durak listesi ve koordinatlar ham HTML'de var mı?
- Tramvay sefer saatleri ve durakları hangi formatta?
- Projenin arayüzde görünecek adı ve renkleri.
