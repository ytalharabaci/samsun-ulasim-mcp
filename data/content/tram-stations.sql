-- Tramvay istasyonları: Yurtlar'dan Stadyum'a sıralı 43 istasyon, bölgeleriyle.
-- Kaynak sitede istasyon listesi yok; liste kamuya açık bir durak sıralamasından derlendi. Koordinatlar boş
-- (yalnızca birkaç otobüs durağı eşleşiyor, tahminle doldurulmadı); panelden eklenebilir.
-- Eski kaynaklarda Eczaneler "Üniversite" ya da "OMÜ Rektörlük" adıyla geçer. Cumhuriyet Meydanı ile
-- Tekkeköy yönündeki Cumhuriyet farklı istasyonlardır.
-- Uygulama: node scripts/run-sql.js data/content/tram-stations.sql [--local] [--mode staging]

DELETE FROM tram_stations;

INSERT INTO tram_stations (seq, name, lat, lng, zone) VALUES
(1, 'Yurtlar', NULL, NULL, 'OMÜ Kampüsü'),
(2, 'Eğitim Fakültesi', NULL, NULL, 'OMÜ Kampüsü'),
(3, 'Yaşam Merkezi', NULL, NULL, 'OMÜ Kampüsü'),
(4, 'Sağlık Bilimleri', NULL, NULL, 'OMÜ Kampüsü'),
(5, 'Diş Hekimliği', NULL, NULL, 'OMÜ Kampüsü'),
(6, 'Tıp Fakültesi', NULL, NULL, 'OMÜ Kampüsü'),
(7, 'Lojmanlar', NULL, NULL, 'OMÜ Kampüsü'),
(8, 'Eczaneler', NULL, NULL, 'OMÜ Kampüsü'),
(9, 'Körfez', NULL, NULL, 'Atakum'),
(10, 'Pelitköy', NULL, NULL, 'Atakum'),
(11, 'Kurupelit', NULL, NULL, 'Atakum'),
(12, 'Yeni Mahalle', NULL, NULL, 'Atakum'),
(13, 'Atakent', NULL, NULL, 'Atakum'),
(14, 'Çobanlı', NULL, NULL, 'Atakum'),
(15, 'Ömürevleri', NULL, NULL, 'Atakum'),
(16, 'Türkiş', NULL, NULL, 'Atakum'),
(17, 'Mimar Sinan', NULL, NULL, 'Atakum'),
(18, 'Atakum Belediyesi', NULL, NULL, 'Atakum'),
(19, 'Denizevleri', NULL, NULL, 'Atakum'),
(20, 'Karayolları', NULL, NULL, 'Atakum'),
(21, 'Güzel Sanatlar', NULL, NULL, 'Atakum'),
(22, 'Baruthane', NULL, NULL, 'Şehir merkezi ve Belediyeevleri'),
(23, 'Fener', NULL, NULL, 'Şehir merkezi ve Belediyeevleri'),
(24, 'Gençlik Parkı', NULL, NULL, 'Şehir merkezi ve Belediyeevleri'),
(25, 'Liman', NULL, NULL, 'Şehir merkezi ve Belediyeevleri'),
(26, 'Büyük Cami', NULL, NULL, 'Şehir merkezi ve Belediyeevleri'),
(27, 'Cumhuriyet Meydanı', NULL, NULL, 'Şehir merkezi ve Belediyeevleri'),
(28, 'Gar', NULL, NULL, 'Şehir merkezi ve Belediyeevleri'),
(29, 'Kılıçdede', NULL, NULL, 'Şehir merkezi ve Belediyeevleri'),
(30, 'Samsunspor', NULL, NULL, 'Şehir merkezi ve Belediyeevleri'),
(31, 'Belediyeevleri', NULL, NULL, 'Şehir merkezi ve Belediyeevleri'),
(32, 'Mavi Işıklar', NULL, NULL, 'Tekkeköy ve Stadyum'),
(33, 'Balıkçı Barınağı', NULL, NULL, 'Tekkeköy ve Stadyum'),
(34, 'Asarağaç', NULL, NULL, 'Tekkeköy ve Stadyum'),
(35, 'Kirazlık', NULL, NULL, 'Tekkeköy ve Stadyum'),
(36, 'Örnek Sanayi', NULL, NULL, 'Tekkeköy ve Stadyum'),
(37, 'İlkadım Sanayi', NULL, NULL, 'Tekkeköy ve Stadyum'),
(38, '19 Mayıs Sanayi', NULL, NULL, 'Tekkeköy ve Stadyum'),
(39, 'Organize Sanayi', NULL, NULL, 'Tekkeköy ve Stadyum'),
(40, 'Kerimbey', NULL, NULL, 'Tekkeköy ve Stadyum'),
(41, 'Cumhuriyet', NULL, NULL, 'Tekkeköy ve Stadyum'),
(42, 'Tekkeköy', NULL, NULL, 'Tekkeköy ve Stadyum'),
(43, 'Stadyum', NULL, NULL, 'Tekkeköy ve Stadyum');

-- Katalog önbelleği data_version'a göre tutulur: yeni liste hemen görünsün.
UPDATE settings SET value = CAST(value AS INTEGER) + 1 WHERE key = 'data_version';
