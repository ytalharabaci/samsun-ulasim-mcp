# Duraklar sayfası + kurumsal yeniden tasarım (Tailwind)

## Context
Demo yayında (workers.dev). Kullanıcı iki şey istiyor:
1. **Panelde duraklar ayrı sayfadan yönetilsin.** Durak tablosu D1'de zaten ayrı (`stops`: code, name, lat, lng; 1.481 kayıt) ve hat düzenleyici durağı zaten yalnızca bu tablodan seçiyor (`src/admin/parts/StopSearch.jsx`). Eksik olan: durak listeleme / konumla ekleme / düzenleme / kullanılmıyorsa silme sayfası.
2. **Halka açık arayüz kurumsal ve responsive olsun.** Mevcut tasarım beğenilmedi ("kurumsal görünmüyor, responsive değil"). Hedef: belediye ulaşım hizmeti ciddiyeti, güven veren, sade.

Kararlar (kullanıcıyla):
- Referans samulas.com.tr: **yalnızca yapısı** alınır (sayfa başlığı bandı + breadcrumb, net header/menü, düzenli footer, ölçülü yoğunluk). Logo, renk, ad bizim; CLAUDE.md kuralı korunur. (Snapshot'ta CSS yok, sadece HTML yapısı incelendi: Bootstrap kurumsal şablon.)
- Stil: **Tailwind'e geçiş** (halka açık + panel). CLAUDE.md'deki "Tailwind yok" kararı güncellenir.
- Brief'teki metin örneği resmi hitap kullanıyor ("Hat veya durak arayın"): **tüm arayüz "siz" diline geçer** (benim çıkarımım).

## Sıra
0. Tailwind kurulumu + tasarım sistemi → 1. Duraklar (API + panel sayfası) → 2. Halka açık yeniden tasarım → 3. Panelin Tailwind'e taşınması → 4. Denetim + ekran görüntüleri → 5. Yayın + CLAUDE.md.
İlk iş: bu tasarımı `docs/superpowers/specs/2026-12-16-duraklar-ve-kurumsal-tasarim-design.md` olarak kaydet.

## 0. Tailwind + tasarım sistemi
- Tailwind v4 + `@tailwindcss/vite` (kurulum ve `@theme` sözdizimi Context7 ile doğrulanır; pnpm). `vite.config.js`'e eklenir.
- `src/styles/tokens.css`: `@theme` içinde renk (birincil, vurgu, yüzey, metin, kenar, durum), tipografi ölçeği, boşluk, radius, gölge; koyu tema `prefers-color-scheme` ile ayrı seçilmiş değerler. Kırılma noktaları Tailwind varsayılanı: `sm` 640, `md` 768, `lg` 1024; içerik `max-w-[1200px]`.
- Palet frontend-design skill'iyle seçilir; kurumsal: koyu lacivert birincil + tek vurgu. Rozet renkleri: **otobüs / tramvay / gece** ayrı (normal, ring, ekspres, özel = otobüs rengi). Her metin/zemin çifti ≥ 4.5:1, koyu temada da (tramvay rozeti bugün koyu temada okunmuyor: `--ink` zemin + beyaz yazı).
- Logo işareti: `src/components/ui/Logo.jsx` (SVG). PWA ikonundaki güzergâh şeridi motifinden; `public/icon.svg` yeni renklerle güncellenir, `pnpm icons` ile PNG'ler yeniden üretilir.
- Bileşenler `src/components/ui/`: `Header`, `Footer`, `TabBar`, `PageHeader` (başlık bandı + breadcrumb), `LineBadge`, `LineRow`, `Card`, `Tabs` (ARIA tablist, ok tuşları), `EmptyState`, `Skeleton`. `components/ui/` hiçbir sayfayı bilmez.
- Eski `src/styles.css` ve `src/admin/admin.css` kaldırılır (Leaflet CSS'i haritada kalır).

## 1. Duraklar
**API** (`worker/routes/admin.js`, mevcut `body()`, `write()`, `HttpError` yeniden kullanılır):
- `GET /api/admin/stops?q=&page=` → `{ results: [{code,name,lat,lng,line_count}], total }` (arama `trNormalize` ile `name_norm`/kod; sayfa başı 50).
- `POST /api/admin/stops` → yeni durak (kod: 5 hane, benzersiz → 409; ad zorunlu; konum Samsun sınırları içinde, mevcut PUT şemasındaki 40–43 / 34–38 aralığı).
- `PUT /api/admin/stops/:code` mevcut (ad + konum).
- `DELETE /api/admin/stops/:code` → hatta kullanılıyorsa 409 ve hangi hatlar olduğu; değilse sil.
- Her yazma `data_version`'ı artırır (mevcut `write()`).

**Panel** (`src/admin/pages/Stops.jsx` + `src/admin/parts/StopForm.jsx`, `StopMap.jsx` lazy Leaflet):
- Arama + sayfalı tablo (kod, ad, konum var/yok, kaç hatta), "Yeni durak".
- Form: kod, ad, enlem/boylam alanları + haritada tıklayarak / işaretçiyi sürükleyerek konum. Silme onaylı; kullanılıyorsa hatlar listelenir.
- Menüye "Duraklar" eklenir. Hat düzenleyicideki durak arama aynı tabloyu kullanmaya devam eder; "Yeni durak ekle" linki duraklar sayfasına götürür.
- Saf yardımcılar (`isValidStopCode`, koordinat ayrıştırma) `src/admin/util.js` + test.

## 2. Halka açık yeniden tasarım
**Düzen**
- Mobil (<640): sade header (logo + ad), altta tab bar **Hatlar / Favoriler / Ücret** (44px hedef, safe-area).
- Tablet (640–1024): header'da yatay menü, tab bar gizli, hat listesi 2 sütun.
- Masaüstü (≥1024): tam genişlik **sticky** header, içerik max 1200px; `/` ve `/hat/:id` **liste + detay bölünmüş görünüm** (solda liste, sağda seçili hat; `/`'de sağda boş durum "Bir hat seçin"). Mobilde `/hat/:id` yalnızca detay. URL'ler değişmez.
- Header: logo + ad solda, menü sağda, aktif sayfa alt çizgi/zeminle belirgin, alt kenarla sayfadan ayrılır.
- Tablet/masaüstünde sayfa başlığı bandı + breadcrumb (Ana sayfa › Hatlar › 12); mobilde kompakt başlık.

**Hat listesi**
- Aynı koda sahip gidiş/dönüş **tek satır** (kodsuz hatlar tek başına). Satır: rozet, Türkçe başlık biçiminde ad, hat tipi, sıradaki sefer ("12 dk sonra" / "Bugün sefer yok"), sağda ok.
- Filtreler: **Tümü / Otobüs / Tramvay / Gece** (ARIA, URL'de `?tur=`). Tramvay listede tek satır → yeni `/tramvay` detay sayfası (şu anki sıklık, gün bazlı sıklık tablosu, panelden girilmişse istasyonlar).
- Arama: "Hat veya durak arayın"; durak eşleşmesi alt satırda.
- Hat detayında yön seçimi `Tabs` ile (gidiş/dönüş), gün seçimi `Tabs` ile (`?gun=` korunur); mevcut sıradaki sefer, saat ızgarası, durak şeridi, lazy harita, ücret, PDF korunur.
- `/favoriler`: cihazdaki favoriler + sıradaki seferleri; boş durumda açıklama ve "Hatlara göz atın".
- Ücret hesaplayıcı yeni bileşenlerle; mantık aynı.

**Sunucu eklemeleri** (`worker/services.js`, `worker/routes/api.js`)
- `GET /api/next` → tüm hatların bugünkü sıradaki seferi, **tek D1 sorgusu** (`SELECT line_id, MIN(time) … WHERE day_type=? AND time>=? GROUP BY line_id`) + mevcut `istanbulClock`/`dayTypeOf` (`worker/time.js`). `no-store`; SW'de mevcut NetworkFirst kuralına eklenir (`vite.config.js` eşleştiricisi `/next` için de).
- Veri tarihi: importer `settings.data_date = bundle.generatedAt` yazar (`worker/importer.js`), `/api/health` döner; footer "Veri tarihi: 16 Aralık 2026" (Intl tr-TR). Uzak D1'e tek `INSERT` ile eklenir.

**Saf yardımcılar + test** (`src/lib.js` veya `src/lib/`)
- `titleCaseTr("ŞEHİR HASTANESİ - OMÜ") → "Şehir Hastanesi - OMÜ"` (tr-TR, kısaltma listesi: OMÜ, TOKİ, SGK, AVM, TRT, PTT…; "ve/ile" küçük).
- `groupDirections(lines)` → kod bazlı birleştirme.
- `categoryFilter(line, tur)`.

**Metin**: kurumsal, kısa, "siz" dili; footer metni aynen + veri tarihi.

## 3. Panel
Mevcut panel ekranları (`src/admin/**`) Tailwind sınıflarına ve ortak `components/ui` bileşenlerine taşınır; davranış değişmez. Panel chunk'ı lazy kalır.

## 4. Denetim
- frontend-design ile palet/tipografi planı, sonra uygulama; her ekranda kendi kendine eleştiri.
- playwright-cli ile **375×812, 768×1024, 1280×800, 1920×1080** ekran görüntüleri (açık + koyu), kullanıcıya gösterilir.
- web-design-guidelines denetimi, bulgular düzeltilir.

## 5. Yayın
- `pnpm test`, `pnpm build`, `pnpm smoke`, Lighthouse (≥ 90), `cf deploy --dry-run` → `cf deploy`.
- CLAUDE.md: Tailwind kararı, tasarım sistemi, siz dili, duraklar API'si, `/api/next`, `/tramvay`, `/favoriler`.

## Doğrulama
- Vitest: `titleCaseTr`, `groupDirections`, `categoryFilter`, durak kodu/koordinat ayrıştırma; mevcut 57 test geçmeye devam eder.
- Yerel: panelde durak ekle → hat düzenleyicide aranıp hatta eklenebiliyor; kullanılan durak silinemiyor (409); konumu değişen durak halka açık haritada yeni yerinde.
- `/api/next` İstanbul saatine göre doğru (curl, gece yarısı sonrası boş günler).
- Demo akışı: MCP 1-2. adım değişmedi (curl), PWA çevrimdışı (`pnpm smoke`).
- 4 boyutta ekran görüntüsü + koyu tema; konsol hatası 0; Lighthouse mobil ≥ 90.
