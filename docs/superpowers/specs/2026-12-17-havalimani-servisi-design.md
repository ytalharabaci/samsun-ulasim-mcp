# Havalimanı servisi (Samair)

**Neden:** Samsun'da havalimanına toplu taşımayla ulaşım bu servislerle sağlanıyor. "Atakent'ten havalimanına nasıl giderim, ne kadar tutar?" iyi bir MCP demo sorusu.

**Kaynak:** `samair.samsun.bel.tr`. Ana sayfa, SSS, sefer listesi ve 4 hat sayfası 17.12.2026'da bir kez indirildi (`samulas/samair-snapshot/`, git'te değil). Hat sayfalarında duraklar, koordinatlar, ücretler ve güzergâh `window.HAT_HARITA` içinde JSON olarak duruyor. Sefer listesi tarih bazlı ve 17–20 Aralık'ı kapsıyor.

**Yaklaşımlar** (seferler için):
- **A, seçildi:** tarihli seferleri almak ve sonraki günleri panelden elle girmek. Elimizde olmayan günlerde kaynak siteye yönlendirilir.
- B: sefer saatlerini almamak. Daha basit, ama "sıradaki servis ne zaman?" sorusu cevapsız kalır.
- Haftalık kalıp çıkarmak elendi: her gün farklı, saatler uçuşa bağlı.

**Kararlar:**
- **Tablolar ayrı** (`airport_lines`, `airport_stops`, `airport_trips`). 69 durak kodunun 47'si otobüs duraklarıyla örtüşüyor, ama bazı kodlar başka yerleri gösteriyor (74011: bizde Vezirköprü Otogar, Samair'de Kozköy).
- **Ücret** durağa göre ve veritabanında. Son durak havalimanıdır, ücreti `NULL`'dur. Aktarma kuralına girmez.
- **Kalkış saati** hattın ilk durağındandır. Ara duraklardan geçiş saati yayımlanmıyor; arayüz ve MCP bunu açıkça söyler.
- **Rezervasyon** alınmaz, çünkü ad, TC kimlik ve telefon istiyor. Dış bağlantı verilir.
- **Logo** kullanılmaz. Adı yalnızca hizmeti tanımlamak için geçer. Fotoğraftaki araç üstü yazı sorun değil (kullanıcı kararı).
- **Veri akışı:**
  - Bundle'ın `airport` bölümü import, yedek ve geri yüklemede taşınır.
  - Mevcut veritabanına yalnızca bu bölüm `seed-remote --only-airport` ile yüklenir. Bu yol panel düzenlemelerine dokunmaz.
- **Arayüz:** `/havalimani` sayfası (sıradaki servisler, hat sekmeleri, duraklar ve ücretler, bugünkü seferler, harita, kullanım bilgisi). Ana sayfada fotoğraflı kart, footer'da bağlantı.
- **MCP:** `get_airport_shuttle` aracı (`from`, `line`, `date`, `at`).
- **Panel:** Havalimanı sayfasında tarih seçilir, o günün seferleri listelenir, sefer eklenir ve silinir.
