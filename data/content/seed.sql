-- Örnek içerik: 3 duyuru ve sık sorulan sorular. Yerel ve uzak D1'e bir kez uygulanır (pnpm seed:content).
-- Duyurular demo amaçlıdır ve bunu açıkça söyler; kaynak sitenin haberlerinden alınmamıştır.
-- SSS cevaplarında ücret tutarı yoktur: tutarlar D1'deki tarifeden gelir ve /ucret sayfasında gösterilir.
-- Kapak görselleri data/content/images/ altında; R2'ye images/announcements/ önekiyle yüklenir.

DELETE FROM announcements;
DELETE FROM faq;

INSERT INTO announcements (id, title, summary, body, image_key, line_code, published, published_at) VALUES
(1,
 'Örnek duyuru: R4 hattında hafta içi sefer saatleri',
 'R4 hattının hafta içi sefer saatleri güncellendi. Güncel saatleri hat sayfasında görebilirsiniz.',
 'Bu bir örnek duyurudur; uygulamanın duyuru özelliğini göstermek için yazılmıştır ve gerçek bir değişikliği bildirmez.

R4 hattının hafta içi sefer saatleri yönetim panelinden güncellendi. Hat sayfasındaki saat listesi ve “sıradaki sefer” bilgisi yeni saatlere göre hesaplanır.

Bir hatla ilgili duyuru, o hattın sayfasında da üstte gösterilir. Claude''a “R4 hattında bir değişiklik var mı?” diye sorduğunuzda da bu duyuru gelir.',
 'images/announcements/ornek-r4.webp', 'R4', 1, '2026-12-15T07:00:00.000Z'),
(2,
 'Örnek duyuru: Yılbaşında tramvay sefer sıklığı',
 'Yılbaşı gecesi tramvay seferleri için sıklık bilgisini tramvay sayfasından takip edebilirsiniz.',
 'Bu bir örnek duyurudur; gerçek bir sefer planını bildirmez.

Tramvay için saat listesi yayımlanmıyor; seferler saat aralığına göre belirli sıklıkla yapılıyor. Tramvay sayfasında o anki sıklığı ve gün bazında sıklık tablosunu görebilirsiniz.

Özel günlerde sıklık değişirse bu tür bir duyuruyla bildirilir ve tablo yönetim panelinden güncellenir.',
 'images/announcements/ornek-tramvay.webp', NULL, 1, '2026-12-08T09:00:00.000Z'),
(3,
 'Örnek duyuru: Uygulama internet olmadan da açılıyor',
 'Daha önce baktığınız hatların sefer saatleri, bağlantınız olmadığında da görüntülenebilir.',
 'Bu bir örnek duyurudur.

Samsun Ulaşım bir web uygulamasıdır ve telefonunuzun ana ekranına eklenebilir. Uygulamanın kendisi ve daha önce açtığınız hatların bilgileri cihazınızda saklanır; bağlantı koptuğunda son görülen bilgiler gösterilir.

Çevrimdışıyken “sıradaki sefer” bilgisi, verinin son alındığı saate göredir. Ekranda hangi saate göre hesaplandığı yazar.',
 'images/announcements/ornek-cevrimdisi.webp', NULL, 1, '2026-12-01T08:00:00.000Z');

INSERT INTO faq (seq, question, answer) VALUES
(1, 'Bu uygulama resmi mi?',
 'Hayır. Samsun Ulaşım resmi bir uygulama değildir; kamuya açık sefer ve ücret bilgilerinden derlenmiş bir demo projedir. Kesin bilgi için ilgili kurumun duyurularını takip edin.'),
(2, 'Aktarmada ne öderim?',
 'İlk binişinizden sonraki 60 dakika içinde yaptığınız ilk aktarma ücretsizdir. Daha pahalı bir hatta geçerseniz yalnızca aradaki fark alınır. Sonraki aktarmalar ve 60 dakikadan sonraki aktarmalar sabit aktarma ücretine tabidir. Güncel tutarları Ücret hesapla sayfasında görebilir, yolculuğunuzu adım adım hesaplayabilirsiniz.'),
(3, 'İndirimli ücretten kimler yararlanır?',
 'Hesaplamada iki yolcu tipi vardır: tam ve indirimli (öğrenci ve eğitim kartı). Hangi kartın hangi tarifeye girdiğini kartınızı veren kurumdan doğrulayın.'),
(4, 'Tramvay ücreti neden farklı?',
 'Tramvay ücreti gideceğiniz istasyon kademesine göre değişir: 1-24, 1-42 ve kampüs. Kademeleri ve tutarları Tramvay sayfasının Ücret bölümünde bulabilirsiniz.'),
(5, 'Tramvayın saat listesi neden yok?',
 'Tramvay için saat listesi yayımlanmıyor; seferler saat aralığına göre belirli sıklıkla yapılıyor. Tramvay sayfası o anki sıklığı ve gün bazında sıklık tablosunu gösterir.'),
(6, 'İnternet yokken kullanabilir miyim?',
 'Evet. Uygulamayı ana ekrana ekleyebilirsiniz. Daha önce açtığınız hatların bilgileri cihazda saklanır ve bağlantı yokken de görüntülenir. Bu durumda sıradaki sefer, verinin alındığı saate göre hesaplanır ve ekranda bu saat yazar.'),
(7, 'Favorilerim nerede saklanıyor?',
 'Yalnızca bu cihazda, tarayıcınızın yerel depolamasında. Hesap yoktur; favorileriniz bir sunucuya gönderilmez. Başka bir cihazda favorileriniz görünmez.'),
(8, 'Veriler ne kadar güncel?',
 'Sefer ve ücret bilgileri bir kez derlendi ve düzeltmeler yönetim panelinden elle yapılıyor. Verinin derlendiği tarih sayfanın altında yazar.'),
(9, 'Claude ile nasıl sorabilirim?',
 'Bu site bir MCP sunucusu da sunar. Claude''a bağladığınızda “R4 sıradaki sefer ne zaman?” ya da “Atakent''ten tramvaya aktarmalı öğrenci olarak kaç lira öderim?” gibi sorular sorabilirsiniz. Ayrıntılar Hakkında sayfasında.');
