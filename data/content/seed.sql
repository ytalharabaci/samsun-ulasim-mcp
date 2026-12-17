-- Başlangıç içeriği: projeyi tanıtan duyurular ve sık sorulan sorular. D1'e bir kez uygulanır (pnpm seed:content).
-- Duyurular bu projenin kendisini anlatır; kaynak sitenin haberlerinden alınmamıştır.
-- Bağlanma adımları resmî belgelerden doğrulandı (Aralık 2026); istemcilerin menüleri değişirse panelden güncelleyin.
-- SSS cevaplarında ücret tutarı yoktur: tutarlar D1'deki tarifeden gelir ve /ucret sayfasında gösterilir.
-- Kapak görselleri data/content/images/ altında; R2'ye images/announcements/ önekiyle yüklenir.

DELETE FROM announcements;
DELETE FROM faq;

INSERT INTO announcements (id, title, summary, body, image_key, line_code, published, published_at) VALUES
(1,
 'MCP sunucumuz yayında',
 'Samsun Ulaşım’ın sefer ve ücret bilgilerini artık yapay zekâ asistanınıza doğrudan sorabilirsiniz.',
 'Samsun Ulaşım yalnızca bir web uygulaması değil, aynı zamanda bir MCP (Model Context Protocol) sunucusu. MCP, yapay zekâ asistanlarının dış kaynaklara standart bir yolla bağlanmasını sağlar.

Sunucu adresi: https://samsun-ulasim.ytalharabaci.workers.dev/mcp

Asistanınızı bu adrese bağladığınızda şu soruları bu sitedeki verilerle cevaplar:
• Hat ve durak arama: “Üniversite’ye hangi hatlar gidiyor?”
• Hat bilgisi: güzergâh, duraklar, önemli noktalar ve ücret
• Sıradaki seferler, İstanbul saatine göre: “R4 sıradaki sefer ne zaman?”
• Aktarmalı ücret hesabı, adım adım: “Atakent’ten otobüse binip 40 dakika sonra tramvaya aktarma yaparsam öğrenci olarak kaç lira öderim?”
• Genel tarife, aktarma kuralı ve yayındaki duyurular

Bağlanmak için hesap ya da anahtar gerekmez. Claude, ChatGPT ve Gemini için adım adım anlatımı duyurularımızda bulabilirsiniz.',
 'images/announcements/mcp-sunucusu.webp', NULL, 1, '2026-12-16T08:00:00.000Z'),
(2,
 'Claude ile bağlanın',
 'Samsun Ulaşım’ı Claude’a özel bağlayıcı olarak ekleyin, sefer ve ücret sorularınızı sohbette sorun.',
 'Claude’da özel bağlayıcı (custom connector) eklemek birkaç adım sürer:

1. claude.ai’de Ayarlar › Bağlayıcılar (Settings › Connectors) sayfasını açın.
2. Ekle › Özel bağlayıcı ekle (Add custom connector) seçin.
3. Sunucu adresi olarak https://samsun-ulasim.ytalharabaci.workers.dev/mcp yazın, ad olarak “Samsun Ulaşım” girin ve devam edin.
4. Oturum açma seçeneğini değiştirmeyin: sunucu kimlik doğrulama istemez. Ekle’ye basın.
5. Yeni bir sohbette sorun: “R4 sıradaki sefer ne zaman?”

Ücretsiz planda bir özel bağlayıcı eklenebilir. Team ve Enterprise planlarında bağlayıcıyı kuruluş sahibi ekler.',
 'images/announcements/claude-ile-baglanin.webp', NULL, 1, '2026-12-15T08:00:00.000Z'),
(3,
 'ChatGPT ile bağlanın',
 'ChatGPT’de özel MCP sunucusu olarak ekleyin; hat, sefer ve ücret sorularınızı sohbette sorun.',
 'ChatGPT özel MCP sunucularını web sürümünde, eklenti (plugin) olarak destekler:

1. chatgpt.com/plugins sayfasını açın.
2. Artı düğmesine basıp “Add custom MCP server” seçin.
3. Ad olarak “Samsun Ulaşım” girin. Bağlantı (Connection) bölümüne sunucu adresini yazın: https://samsun-ulasim.ytalharabaci.workers.dev/mcp
4. Kimlik doğrulamada “No authentication” seçin.
5. Uyarıyı okuyup onaylayın, ardından “Create as a plugin” ile oluşturun ve eklentiyi yükleyin.
6. Sohbette @ yazıp Samsun Ulaşım’ı seçin ve sorun: “R4 sıradaki sefer ne zaman?”

Bu özellik planınıza ve çalışma alanınızın ayarlarına göre açık ya da kapalı olabilir.',
 'images/announcements/chatgpt-ile-baglanin.webp', NULL, 1, '2026-12-14T08:00:00.000Z'),
(4,
 'Gemini ile bağlanın',
 'Gemini CLI kullanıyorsanız Samsun Ulaşım’ı tek komutla ekleyebilirsiniz.',
 'Gemini’yi terminalde kullanan Gemini CLI, uzak MCP sunucularını destekler. Sunucuyu eklemek için:

gemini mcp add --transport http samsun-ulasim https://samsun-ulasim.ytalharabaci.workers.dev/mcp

Komut sunucuyu ayarlar dosyanıza (settings.json) ekler. Ardından Gemini CLI’ı açıp sorun: “R4 sıradaki sefer ne zaman?” Sunucunun araçlarını /mcp komutuyla görebilirsiniz.

Sunucu kimlik doğrulama istemez; ek bir ayar gerekmez.',
 'images/announcements/gemini-ile-baglanin.webp', NULL, 1, '2026-12-13T08:00:00.000Z'),
(5,
 'Güvenliğimiz Cloudflare altyapısıyla sağlanıyor',
 'Uygulama Cloudflare üzerinde çalışıyor; yönetim paneli Cloudflare Access ile korunuyor ve her sürüm yayına çıkmadan önce güvenlik taramasından geçiyor.',
 'Samsun Ulaşım’ın tamamı Cloudflare altyapısında çalışır: uygulama ve MCP sunucusu Cloudflare Workers’ta, veriler Cloudflare D1 ve R2’de durur.

• Yönetim paneli Cloudflare Access ile korunur. Sunucu, Access’in verdiği kimliği ayrıca doğrular; ayar eksikse panel kapalı kalır.
• Tüm sayfalar güvenlik başlıklarıyla sunulur: içerik güvenlik politikası (CSP), HSTS ve başka sitelerin sayfayı çerçeve içinde açmasına karşı koruma.
• Her değişiklik önce test ortamına çıkar. Yayından önce birim testleri, CodeQL kod analizi, Gitleaks gizli bilgi taraması, bağımlılık açığı denetimi ve OWASP ZAP taraması çalışır.
• Kişisel veri tutulmaz: hesap yoktur, favoriler yalnızca cihazınızda saklanır, ziyaret istatistikleri çerezsizdir.',
 'images/announcements/guvenlik.webp', NULL, 1, '2026-12-11T08:00:00.000Z'),
(6,
 'Uygulama internet olmadan da açılıyor',
 'Daha önce baktığınız hatların sefer saatleri, bağlantınız olmadığında da görüntülenebilir.',
 'Samsun Ulaşım bir web uygulamasıdır ve telefonunuzun ana ekranına eklenebilir. Uygulamanın kendisi ve daha önce açtığınız hatların bilgileri cihazınızda saklanır; bağlantı koptuğunda son görülen bilgiler gösterilir.

Çevrimdışıyken “sıradaki sefer” bilgisi, verinin son alındığı saate göredir. Ekranda hangi saate göre hesaplandığı yazar.',
 'images/announcements/cevrimdisi.webp', NULL, 1, '2026-12-09T08:00:00.000Z');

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
(9, 'Yapay zekâ asistanıma nasıl sorabilirim?',
 'Bu site bir MCP sunucusu da sunar. Claude, ChatGPT ya da Gemini CLI''a bağladığınızda “R4 sıradaki sefer ne zaman?” ya da “Atakent''ten tramvaya aktarmalı öğrenci olarak kaç lira öderim?” gibi sorular sorabilirsiniz. Bağlanma adımları Duyurular sayfasında.');
