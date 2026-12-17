# Samsun Ulaşım

Samsun'daki otobüs, tramvay, teleferik, havalimanı servisi ve feribot hatlarının sefer saatlerini, güzergâhlarını ve aktarmalı ücretlerini üç yoldan sunan bir demo proje:

- **MCP sunucusu:** Claude, ChatGPT ya da Gemini CLI'a bağlanır; "Atakent'ten Üniversite'ye nasıl giderim, kaça mal olur?" sorusunun cevabı bu sunucudan gelir.
- **REST API:** aynı iş mantığı, JSON olarak.
- **PWA:** mobil öncelikli, internet olmadan da açılan vatandaş arayüzü.

Hepsi tek bir Cloudflare Worker'da çalışır.

| | Adres |
|---|---|
| Uygulama | https://samsun-ulasim.ytalharabaci.workers.dev |
| MCP sunucusu | `https://samsun-ulasim.ytalharabaci.workers.dev/mcp` |
| Staging | https://samsun-ulasim-staging.ytalharabaci.workers.dev |

> Resmi uygulama değildir. Kamuya açık sefer ve ücret bilgilerinden derlenmiştir.

## MCP sunucusu kullanımda

ChatGPT'ye bağlı sunucuya doğal dille sorulan iki soru. İlkinde model aktarmasız hatları buluyor, ikincisinde aktarma noktasını seçip adım adım bir yolculuk planı çıkarıyor. Hat, durak ve ücret bilgileri bu sunucudan geliyor. Yer fotoğrafları ve harita ise ChatGPT'nin kendi eklemeleri.

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/mcp-chatgpt-aktarmasiz.webp" alt="ChatGPT'de Samsun Ulaşım'a 'Meydandan Ömürevlerine nasıl giderim' sorusu: aktarmasız E1 ve E5 hatları, inilecek durak ve tam/öğrenci ücreti"></td>
    <td width="50%" valign="top"><img src="docs/images/mcp-chatgpt-aktarmali.webp" alt="ChatGPT'de 'Tekkeköyden Ballıcaya nasıl giderim' sorusu: T4 ile Belediye Evleri Aktarma durağına, oradan E2 ile Ballıca'ya adım adım güzergâh"></td>
  </tr>
  <tr>
    <td align="center">Meydan → Ömürevleri: aktarmasız hatlar ve ücret</td>
    <td align="center">Tekkeköy → Ballıca: aktarmalı güzergâh</td>
  </tr>
</table>

### Araçlar

| Araç | Ne yapar |
|---|---|
| `search_lines` | Hat kodu, adı, durak ya da önemli bir yer adıyla hat arar. |
| `get_line` | Hat ayrıntısı: güzergâhın başı ve sonu, duraklar, önemli yerler, ücret. |
| `get_next_departures` | İstanbul saatine göre sıradaki seferler; tramvay için sefer sıklığı, teleferik için açık/kapalı durumu, feribot için iki yönün kalkışları. |
| `calculate_fare` | Aktarmalı bir yolculuğun toplam ücreti, adım adım ve uygulanan kuralla. |
| `get_fare_tariff` | Genel tarife (otobüs, tramvay, teleferik, feribot, gezi gemileri) ve aktarma kuralı. |
| `get_airport_shuttle` | Havalimanı servisi: binilecek durak, ücret ve uçuşlara göre sıradaki servisler. |
| `get_announcements` | Yayındaki duyurular, istenirse bir hatla sınırlı. |

### Bağlanma

Sunucu kimlik doğrulama istemez (Streamable HTTP, stateless).

- **Claude:** Ayarlar › Bağlayıcılar › Özel bağlayıcı ekle, adres olarak `…/mcp`.
- **ChatGPT:** chatgpt.com/plugins › Add custom MCP server, kimlik doğrulama "No authentication".
- **Gemini CLI:** `gemini mcp add --transport http samsun-ulasim https://samsun-ulasim.ytalharabaci.workers.dev/mcp`

Adım adım anlatım uygulamanın [Duyurular](https://samsun-ulasim.ytalharabaci.workers.dev/duyurular) sayfasında.

## Mimari

```text
PWA (React) ──┐
Claude (MCP) ─┼─> Worker (Hono) ──> D1 (sürüm anahtarlı bellek önbelleği)
Panel (Access)┘        ├─> R2: PDF'ler, kapak görselleri, yedekler
                       └─> Analytics Engine (her API/MCP çağrısı)
```

- REST ve MCP aynı servis fonksiyonlarını çağırır; MCP araçları ince bir sarmalayıcıdır.
- Saat ve ücret mantığı (`worker/time.js`, `worker/fare.js`) saf fonksiyonlardır ve birim testlidir. "Sıradaki sefer" her zaman İstanbul saatine göre hesaplanır.
- Ücret tutarları koda gömülmez; D1'deki tarifeden gelir. Aktarma kuralı yönetim panelinden değiştirilebilir.
- Yönetim paneli Cloudflare Access arkasındadır; Worker, Access'in JWT'sini ayrıca doğrular.

| Katman | Seçim |
|---|---|
| Çalışma ortamı | Cloudflare Workers + Static Assets, `cf` CLI, `cloudflare.config.ts` |
| Backend | Hono, zod |
| Veri | D1, R2, Analytics Engine |
| MCP | `agents` (`createMcpHandler`) + `@modelcontextprotocol/server` |
| Arayüz | React 19, Vite, wouter, Tailwind v4, Leaflet |
| PWA | vite-plugin-pwa (Workbox) |
| Test | Vitest, playwright-cli (çevrimdışı smoke) |

## Kaynak kullanımı

Proje Cloudflare'in ücretsiz planında çalışıyor. Bu planda günlük sınırlar var: Workers için 100.000 istek, D1 için 5 milyon okunan ve 100.000 yazılan satır, Analytics Engine için 100.000 veri noktası. Hedef bu sınırların olabildiğince küçük bir kısmını kullanmak.

**Sayfalar ve görseller Worker'ı çalıştırmaz.** Worker'a yalnızca `/api`, `/mcp`, `/pdf` ve `/img` istekleri ulaşır; uygulama kabuğu doğrudan statik dosyalardan gelir.

**"Şu an" tarayıcıda hesaplanır.** Sefer tablosu, tramvay sıklığı, teleferik saatleri ve havalimanı seferleri sayfa açılırken bir kez alınır. Bundan sonra tarayıcı "sıradaki sefer"i her dakika başında kendisi hesaplar. Bunun için sunucudaki saf fonksiyonların aynısını kullanır (`worker/time.js`, `src/now.js`), dolayısıyla mantık iki yerde yazılmaz. Tüm hatların sefer tablosu sıkıştırılmış hâlde 4,7 KB tutuyor.

**Değişmeyen veri yeniden gönderilmez.** Veri yalnızca panelden yazılınca değişir ve her yazma bir sürüm numarasını artırır. Bu numara ETag olarak kullanılır. Tarayıcı elindeki sürümü sorar; sürüm değişmediyse `304` döner ve D1'e hiç gidilmez. Panelde yapılan bir değişiklik bir sonraki açılışta hemen görünür.

**Sorgular bellekten cevaplanır.** Katalog ve sefer tablosu Worker'ın belleğinde, veri sürümüne bağlı olarak tutulur. "Tüm hatların sıradaki seferi" artık D1'i taramaz.

**Kötüye kullanım sınırlanır.** Halka açık API'de ziyaretçi başına dakikada 120, MCP'de 60 istek sınırı var (Workers Rate Limiting). Sınırı aşan istek `429` alır ve D1'e ya da analitiğe ulaşmaz. MCP istek gövdesi en fazla 64 KB olabilir.

Ölçümler yerel build'de alındı. D1 satırları sorgu meta verisinden, istekler tarayıcının Performance kaydından sayıldı:

| | Önce | Sonra |
|---|---|---|
| Hat sayfası (liste + detay) açık dururken API isteği | dakikada 3, saatte 180 | açılışta bir kez, sonra 0 |
| Ana sayfa açık dururken (tramvay şeridi) | dakikada 1 | açılışta bir kez, sonra 0 |
| Tramvay, teleferik ve havalimanı sayfaları açık dururken | dakikada 1 | açılışta bir kez, sonra 0 |
| `/api/next` çağrısı başına okunan D1 satırı | 8.834 | 0 (tablo isolate başına bir kez okunur: 4.417 satır) |
| Değişmemiş veriyi yeniden doğrulama | gövde yeniden gönderilir | `304`, gövde yok, D1 okuması yok |

## CI/CD ve güvenlik

```text
özellik dalı ──PR──> staging ──(test, migrasyon, deploy, smoke, ZAP)──PR──> production ──(onay)──> canlı
```

- Doğrudan push kapalı. Her değişiklik PR'la gelir ve 8 zorunlu kontrolden geçer: PR kaynağı, test ve build, deploy önizlemesi, Gitleaks, bağımlılık incelemesi, `pnpm audit`, CodeQL (JS ve Actions).
- `staging`'e merge: staging D1'ine migrasyon, deploy, smoke testi (MCP'den gerçek bir ücret hesabı dahil) ve OWASP ZAP baseline taraması.
- `production`'a merge: production ortamı elle onay bekler, ardından migrasyon, deploy ve smoke.
- CycloneDX SBOM ve production'da imzalı attestation; Dependabot güncellemeleri staging'e açılır.
- Güvenlik başlıkları (CSP, HSTS, nosniff, Referrer-Policy, Permissions-Policy, COOP, CORP) statik dosyalara ve Worker yanıtlarına aynı biçimde eklenir; bir test ikisinin eşit kaldığını denetler.

Ayrıntılar: [docs/ci-cd.md](docs/ci-cd.md), [SECURITY.md](SECURITY.md).

## Geliştirme

Gerekenler: Node.js 26, pnpm, Cloudflare hesabı (`cf auth login`).

```sh
pnpm install
pnpm db:migrate:local   # yerel D1 şeması
pnpm dev                # React + Worker + yerel D1/R2
pnpm seed               # dev açıkken: hat verisini yerel D1'e yükler
node scripts/seed-content.js --local   # duyurular ve SSS
pnpm test
```

| Ne | Komut |
|---|---|
| Çevrimdışı smoke | `pnpm build && pnpm preview --port 4173`, sonra `pnpm smoke` |
| Yayın sonrası smoke | `pnpm smoke:remote` ya da `node scripts/smoke-remote.js --mode staging` |
| Deploy önizlemesi | `pnpm exec cf deploy --dry-run [--mode staging]` |

Yayın, PR akışıyla yapılır; elle deploy gerekmez.

## Veri

80 hat, 1.481 durak ve 4.417 sefer, kamuya açık sayfalardan bir kez derlendi (`scripts/parse.js`). Çalışma anında kaynak siteye istek atılmaz, otomatik güncelleme yoktur; düzeltmeler yönetim panelinden elle yapılır. Kişisel veri tutulmaz: hesap yoktur, favoriler yalnızca cihazda saklanır, ziyaret istatistikleri çerezsizdir.

Tramvay ve Hakkında sayfalarındaki fotoğraflar Wikimedia Commons'tandır (Krnzysf, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)).
