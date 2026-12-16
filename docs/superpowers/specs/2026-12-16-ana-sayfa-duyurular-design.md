# Ana sayfa, yeşil açık tema, duyurular ve eksik sayfalar

## Context
Kurumsal yeniden tasarım yayında (8465af6), ama kullanıcı ekran görüntüsüne bakınca memnun kalmadı. İtirazları üç tane:
- Ana sayfa doğrudan hat listesi.
- Renkler, özellikle koyu tema, kötü görünüyor.
- Kaynak sitede olan bazı sayfalar (haberler vb.) yok.

Kullanıcının kararları:
- **Ana sayfa: arama odaklı.** Hat listesi `/hatlar`'a taşınır.
- **Renkler: "Yeşil ulaşım" paleti, yalnızca açık tema.** Koyu tema kaldırılır.
- **Yeni sayfalar:** Duyurular (panelden yönetilir, kapak görseli olur, 3 örnek), Sefer bilgilendirme belgeleri, SSS (panelden düzenlenir), Hakkında.
- **MCP'ye `get_announcements` aracı eklenir** (6. araç).

Kapsam dışında kalanlar ve nedenleri (kullanıcıya açıklandı):
- SAMULAŞ kurumsal sayfaları (tarihçe, iletişim): şirketin kimliğine bürünmek olur.
- Kart başvurusu ve bakiye yükleme: sahte işlem olur ve kişisel veri ister.
- Teleferik, deniz araçları, otopark: CLAUDE.md'de zaten kapsam dışı.

İlk iş: bu tasarımı `docs/superpowers/specs/2026-12-16-ana-sayfa-duyurular-design.md` olarak kaydet.

## Sıra
A palet → B ana sayfa + `/hatlar` → C duyurular (DB, API, panel, sayfalar, MCP) → D belgeler → E SSS → F hakkında → G gezinme → H doğrulama, yayın, CLAUDE.md. Her adımdan sonra `pnpm test` ve `pnpm build`.

## A. Yeşil açık tema (`src/styles/tokens.css`)
Token adları aynı kalır, yalnızca değerleri değişir. Bileşenlerde değişiklik gerekmez.

| Token | Değer | Kontrast (ölçüldü) |
|---|---|---|
| `--bg` | #F5F8F6 | — |
| `--surface` | #FFFFFF | — |
| `--ink` | #15241D | 15.08 (zemin) |
| `--ink-2` | #45554D | 7.90 |
| `--muted` | #5B6B63 | 5.27 (zemin) |
| `--line` | #DCE5E0 | — |
| `--line-strong` | #86958D | 3.14 (UI) |
| `--brand` (buton, şerit) | #11845B | beyaz yazıyla 4.69 |
| `--link` / `--accent-ink` (metin) | #0E6E4C | 5.86; soft zeminde 5.49 |
| `--brand-soft` / `--accent-soft` | #E6F3EC | — |
| `--band` (başlık bandı) | #0B5C40 | beyaz 8.02, `--band-muted` #CFE7DC 6.15 |
| `--accent` (sarı) | #F2B705 | yalnızca dolgu, üstündeki yazı `--ink` (8.87). Metin rengi olarak kullanılmaz. |

- Rozet renkleri:
  - otobüs `--bus`: #11845B (4.69)
  - tramvay `--tram`: #C8102E (5.88)
  - gece `--night`: #2E3A8C (10.00)
- `focus` = `--link`. danger/ok tonları korunur ve yeniden ölçülür. Seri renkleri (api/mcp) dataviz validator ile yeni zemine göre yeniden doğrulanır.
- Koyu tema kaldırılır:
  - `@media (prefers-color-scheme: dark)` bloğu silinir, `color-scheme: light` olur.
  - `index.html`'de tek `theme-color` kalır: #11845B.
  - `vite.config.js`: `theme_color` #11845B, `background_color` #F5F8F6.
- Logo ve ikon:
  - `Logo.jsx`: işaretin zemini #11845B, nokta #F2B705.
  - `public/icon.svg` ve `pwa-assets.config.js` aynı renklere geçer, sonra `pnpm icons`.
- `LineMap.jsx` renkleri token'dan okuduğu için kendiliğinden uyar; gözle kontrol edilir.
- Kontrolü bitirmek için tüm çiftler node betiğiyle yeniden ölçülür.

## B. Ana sayfa `/` ve `/hatlar`
Rotalar:
- `/hatlar`, `/hat/:id`, `/tramvay` → `Browse` (bugünkü `/` davranışı).
- `/` → yeni `src/pages/Home.jsx`.
- Filtre `?tur=` ve arama `?q=` `/hatlar`'da çalışır.
- `nav.js`'te Hatlar'ın eşleşmesi `/hatlar`, `/hat/`, `/tramvay` olur.

`Home.jsx`, yukarıdan aşağı (mobilde tek sütun; ≥1024'te arama + hızlı erişim solda, duyurular sağda):
1. **Kahraman:** "Nereye gitmek istiyorsunuz?" başlığı ve büyük arama alanı. Gönderince `/hatlar?q=…` açılır. Yazarken ilk 5 eşleşme alanın altında listelenir (`api.lines(q)`, mevcut debounce kalıbı).
2. **Popüler:** R4, 12, E1 ve Tramvay çipleri. Kodlar sabit bir dizide durur; koda göre hat bulunur, bulunamayan çip gösterilmez.
3. **Hızlı erişim kutuları:** Hatlar, Tramvay, Ücret hesapla, Favoriler; ayrıca Duyurular ve Sefer belgeleri. Simge + kısa açıklama, en az 44px yükseklik.
4. **Tramvay şimdi:** "Tramvay şu an X dakikada bir" (`api.tramInfo` + `headwayTable`, mevcut `TramNow` mantığı paylaşılır).
5. **Favorileriniz:** varsa sıradaki seferleriyle birlikte (`useFavorites` + `/api/next`, `LineRow` kullanılır). Yoksa bu bölüm gösterilmez.
6. **Son duyurular:** 3 kart (kapak görseli, başlık, tarih) ve "Tüm duyurular" bağlantısı.

Her veri bölümünün kendi skeleton'ı ve hata durumu vardır. LCP öğesi kahraman başlığıdır; görseller `loading="lazy"`, boyutları belirli.

`test/e2e/offline-smoke.js` güncellenir:
- Satır sayımı `/hatlar`'a taşınır.
- Ana sayfada arama alanının çevrimdışı açıldığı kontrol edilir.

## C. Duyurular

**Şema** (`migrations/0002_content.sql`):
```sql
announcements(id INTEGER PK, title TEXT NOT NULL, summary TEXT NOT NULL, body TEXT NOT NULL,
  image_key TEXT, line_id INTEGER NULL REFERENCES lines(id) ON DELETE SET NULL,
  published INTEGER NOT NULL DEFAULT 0, published_at TEXT, created_at TEXT, updated_at TEXT)
faq(id INTEGER PK, seq INTEGER NOT NULL, question TEXT NOT NULL, answer TEXT NOT NULL)
```
- Gövde düz metindir; paragraflar boş satırla ayrılır. HTML kabul edilmez, React kaçışıyla gösterilir.
- `line_id` hat koduna değil, bir yöne (satıra) bağlanır. Detay sayfasında aynı koddaki iki yön de duyuruyu gösterir: sorgu `code` üzerinden eşleştirir.

**Saf mantık** (`worker/content.js`, birim testli):
- `formatAnnouncement(row)`: `imageUrl` = `/img/<key>`.
- Paragraf bölme.
- `isPublished`: `published=1` ve `published_at <= now`, now İstanbul saatinden hesaplanır.
- Görsel doğrulama: `image/jpeg|png|webp`, en fazla 1 MB.

**Servis** (`worker/services.js` veya yeni `worker/content.js` içinde, REST ve MCP ortak):
- `listAnnouncements(db, {line, limit})`
- `getAnnouncement(db, id)`
- `listFaq(db)`

Bunlar katalog önbelleğine girmez; doğrudan küçük D1 sorgularıdır.

**Halka açık API** (`worker/routes/api.js`):
- `GET /api/announcements?line=&limit=`
- `GET /api/announcements/:id` (404)
- `GET /api/faq`
- `GET /img/*`: R2'den gelir, `Cache-Control: public, max-age=31536000, immutable`. Anahtar her yüklemede yenilenir: `images/announcements/<uuid>.<ext>`.
- Service worker: `/img/` CacheFirst (en fazla 30 girdi); duyuru/SSS API'si mevcut StaleWhileRevalidate kuralına düşer.

**Panel API** (`worker/routes/admin-content.js`, `admin.route("/content", …)`; mevcut `body()`, `write()`, `HttpError` kullanılır):
- Duyurular: `GET /announcements`, `POST`, `PUT /:id`, `DELETE /:id`. Silmede R2'deki görsel de silinir.
- `POST /announcements/:id/image`: multipart, tek dosya. Eski görsel silinir.
- SSS: `PUT /faq`, tüm listeyi sırasıyla tek batch'te değiştirir (`DeparturesEditor` kalıbı).
- zod şemaları: title 1–120, summary 1–240, body 1–5000, line_id nullable int, published bool.

**Panel arayüzü** (`src/admin/pages/Announcements.jsx` + `parts/AnnouncementForm.jsx`, `pages/Faq.jsx`):
- Duyurular: liste ve form. Form alanları: başlık, özet, metin, ilgili hat (mevcut hat seçimi), yayında anahtarı, yayın tarihi, kapak görseli (önizleme, değiştir, kaldır).
- Mevcut `useUnsavedWarning` ve `FieldError` kalıbı kullanılır.
- Menüye "Duyurular" ve "SSS" eklenir. Yeni lazy chunk'lar olursa `globIgnores`'a eklenir.

**Halka açık sayfalar:**
- `src/pages/Announcements.jsx`: `/duyurular`, kart listesi.
- `AnnouncementDetail.jsx`: `/duyurular/:id`; görsel, tarih (`Intl` tr-TR), metin, ilgili hat bağlantısı.
- `LineDetail.jsx`: o hatla ilgili duyuru varsa üstte bilgi kutusu gösterilir.

**MCP** (`worker/routes/mcp.js`): `get_announcements`.
- Girdi: `{ line?: string, limit?: 1–10 }`.
- Hat kodu mevcut `resolveLines` ile çözülür.
- Açıklama Türkçe: "Hat değişiklikleri, güzergâh ve sefer duyuruları; kullanıcı bir hattın değişip değişmediğini veya güncel duyuruları sorduğunda kullan."
- Çıktıda başlık, tarih, özet, ilgili hat ve tam URL bulunur.

**Yedek:** `worker/backup.js` dışa aktarma ve geri yüklemeye `announcements` ve `faq` eklenir. Görseller zaten R2'de olduğundan anahtarlarıyla birlikte gelir.

**Örnek içerik** (`data/content/seed.sql`, yerel ve uzak D1'e `cf d1 raw` ile uygulanır; kapak görselleri basit SVG→PNG illüstrasyonlarla bizim üretimimiz, `cf r2 …` komutu `cf cli search` ile bulunur):
- 3 duyuru. Her biri "Örnek duyuru" etiketi taşır, SAMULAŞ haberlerinden kopyalanmaz.
  - R4 hattına bağlı bir sefer saati değişikliği.
  - Tramvay bayram sıklığı.
  - Uygulamanın çevrimdışı çalışması.
- Demo adım 4 güçlenir: panelde duyuru eklenir, ardından `get_announcements` ve hat sayfası yeni duyuruyu gösterir.

## D. Sefer bilgilendirme belgeleri (`/sefer-bilgilendirme`)
- `src/pages/Documents.jsx`: PDF'si olan hatlar kod sırasıyla listelenir (`api.lines()` yanıtındaki `pdfUrl`; yoksa summary'ye eklenir).
- Her satırda rozet, ad, "Belgeyi açın (PDF)" ve hat detayı bağlantısı bulunur.
- Liste aramalıdır. Panel gerekmez.

## E. SSS (`/sss`)
- `src/pages/Faq.jsx`: `<details>`/`<summary>` akordeon (semantik; klavye ile kendiliğinden çalışır).
- Başlangıç içeriği `seed.sql`'de, yaklaşık 8 soru: aktarma nasıl işler, indirimli kimler, tramvay kademeleri, çevrimdışı kullanım, favoriler nerede saklanır, veri ne kadar güncel, resmi mi, Claude ile nasıl sorulur.
- **Ücret rakamları cevap metnine yazılmaz** ("Ücret değerleri koda gömülmez"). Cevaplar kuralı anlatır ve `/ucret` ile tarife sayfasına bağlanır. Güncel tutar arayüzde `/api/fares`'ten gösterilir.

## F. Hakkında (`/hakkinda`)
`src/pages/About.jsx`, statik metin ve `api.health`'ten veri tarihi:
- Bu site nedir: demo, resmi değil, footer cümlesi aynen.
- Veri kaynağı ve tarihi; verinin tek seferlik olduğu, düzeltmelerin elle yapıldığı.
- Gizlilik: hesap yok, favoriler cihazda, analitik çerezsiz.
- MCP: `/mcp` adresi ve Claude'a örnek sorular.

SAMULAŞ iletişim bilgisi yer almaz.

## G. Gezinme
- `nav.js`:
  - Header: Ana sayfa, Hatlar, Tramvay, Ücret hesapla, Duyurular.
  - Mobil tab bar (4): **Ana sayfa / Hatlar / Ücret / Favoriler**.
- Footer'da üç sütun:
  - Ulaşım: Hatlar, Tramvay, Sefer belgeleri, Ücret.
  - Bilgi: Duyurular, SSS, Hakkında.
  - Disclaimer ve veri tarihi.
- Breadcrumb'lar: "Ana sayfa › Hatlar › 12"; Hatlar artık `/hatlar`'a gider.
- `NotFound` ana sayfaya ve hatlara bağlanır.

## H. Doğrulama ve yayın
- **Vitest:**
  - `worker/content.js` (yayın durumu, paragraf, görsel doğrulama)
  - `nav.js` `activeHref` yeni yollar
  - popüler çip çözümleme (saf yardımcı `src/home.js`)
  - mevcut 75 test geçmeye devam eder.
- **Yerel**, `pnpm db:migrate:local` + seed ile:
  - Panelde görselli duyuru oluştur, R4'e bağla, yayınla.
  - Ana sayfada, `/duyurular`'da ve R4 detayında göründüğünü doğrula.
  - MCP `get_announcements {line:"R4"}` (curl) duyuruyu döndürmeli.
  - Sil: R2 görseli de gitmeli.
  - SSS sırasını panelden değiştir, sayfada doğrula.
  - Yedek al ve geri yükle: duyurular korunuyor mu?
- **Demo akışı:** MCP 1–2. adım aynı (R4 sıradaki sefer; 23,00 TL); `pnpm build && pnpm preview` + `pnpm smoke`.
- **Arayüz:**
  - Tüm kontrast çiftleri yeniden ölçülür.
  - web-design-guidelines denetimi yapılır.
  - playwright-cli ile 375×812, 768×1024, 1280×800, 1920×1080 ekran görüntüleri alınır (yalnızca açık tema): ana sayfa, hatlar, hat detayı, duyuru detayı.
  - Lighthouse mobil ≥ 90: `/`, `/hatlar`, `/duyurular`.
- **Uzak:**
  - `pnpm db:migrate:remote`
  - Örnek içerik `cf d1 raw … --dry-run` ile önizlenir, sonra uygulanır.
  - Görseller R2'ye yüklenir.
  - `cf deploy --dry-run` → `pnpm deploy`; canlıda sayfalar ve MCP kontrol edilir.
- **CLAUDE.md güncellenir:**
  - Kapsam (duyurular, SSS, belgeler, hakkında; kart/ödeme ve kurumsal sayfalar bilerek yok).
  - Yalnızca açık tema, yeşil palet.
  - Yeni rotalar, API'ler, `/img`, 6 MCP aracı, `announcements`/`faq` tabloları, panel sayfaları.
- Commit atılır (Co-Authored-By satırıyla).
