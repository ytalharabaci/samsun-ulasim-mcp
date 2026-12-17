# Teleferik (Batıpark – Amisos Tepesi)

**Neden:** Teleferik de bir ulaşım aracı. Kapsam dışı bırakılmıştı, eklenmesi istendi.

**Kaynak (snapshot, tek seferlik):**
- `teleferik.html`: hat 323 m, açılış 2005; çalışma saatleri 10:30–22:00.
- `ucret-tarifeleri.html`: tek yön ücreti tam 50 TL, eğitim 30 TL, ücretsiz kart 30 TL.
- Kaynakta sefer listesi, sefer sıklığı ve aktarma kuralı yok.

**Yaklaşımlar:**
1. **Seçilen:** mevcut tabloları kullanmak. Ücretler `tariffs` tablosuna `mode = teleferik` olarak, saatler `settings` tablosuna yazılır. Yeni tablo gerekmez, panelin Tarife sayfası ücretleri zaten düzenleyebilir.
2. Ayrı bir `cable_car` tablosu. Tek satırlık veri için fazla.
3. Değerleri koda yazmak. "Ücret değerleri koda gömülmez" kuralına aykırı.

**Kararlar:**
- **Veri akışı:** veri bundle'a (`tariffs`, `cableCar`) parse ile girer. Mevcut veritabanlarına `0003_cable_car.sql` ile eklenir (`INSERT OR IGNORE`). Import, yedek ve geri yükleme saatleri de taşır.
- **Durum hesabı:** açık/kapalı durumunu `cableCarStatusAt` İstanbul saatine göre hesaplar. Açılış saati dahildir, kapanış saati hariçtir.
- **Ücret hesabı:** teleferik aktarma kuralına ve ücret hesaplayıcıya girmez. Kaynakta kural yok, kural uydurulmadı.
- **MCP:** `get_next_departures` aracına `line: "teleferik"` verilince durum döner. `get_fare_tariff` teleferik ücretlerini de listeler.
- **Arayüz:**
  - `/teleferik` sayfası: durum, güzergâh, fotoğraf ve ücret.
  - Ana sayfada hızlı erişim kartı ve fotoğraflı kart. Hızlı erişimde "Sefer belgeleri"nin yerini alır; o bağlantı footer'da duruyor.
  - Footer'da bağlantı.
  - Üst menüde yalnızca 1024px ve üstünde görünür, çünkü 640–1024 arasında altı öğe sığmıyor.
- **Panel:** Tarife sayfasında araç seçimine "Teleferik" eklendi, çalışma saatleri için ayrı bir form var (`PUT /api/admin/cable-car`).
- **Harita:** eklenmedi, istasyon koordinatları kaynakta yok.
