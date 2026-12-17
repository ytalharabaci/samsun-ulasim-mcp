import { useEffect } from "react";
import { Link } from "wouter";
import { api } from "../api.js";
import { InstallCard } from "../components/InstallCard.jsx";
import { CONTACT_EMAIL, REPO_URL } from "../components/ui/nav.js";
import { PageHeader } from "../components/ui/PageHeader.jsx";
import { Photo } from "../components/ui/Photo.jsx";
import { longDate, useAsync } from "../lib.js";

const EXAMPLES = [
	"R4 sıradaki sefer ne zaman?",
	"Atakent'ten Üniversite'ye hangi otobüsle giderim?",
	"Otobüse binip 40 dakika sonra tramvaya aktarma yaparsam öğrenci olarak kaç lira öderim?",
	"R4 hattıyla ilgili bir duyuru var mı?",
];

function Section({ title, children }) {
	return (
		<section className="space-y-3">
			<h2 className="text-xl font-bold text-ink">{title}</h2>
			{children}
		</section>
	);
}

/** Hakkında: sitenin ne olduğu, veri kaynağı, gizlilik ve yapay zekâ asistanlarıyla (MCP) kullanım. */
export default function About() {
	const health = useAsync(() => api.health(), []);
	const dataDate = health.data?.dataDate;
	const mcpUrl = `${location.origin}/mcp`;

	useEffect(() => {
		document.title = "Hakkında · Samsun Ulaşım";
	}, []);

	return (
		<>
			<PageHeader title="Hakkında" crumbs={[{ href: "/", label: "Ana sayfa" }, { label: "Hakkında" }]} />
			<div className="mx-auto max-w-3xl space-y-10 px-4 py-6 text-ink-2 lg:py-10">
				<Section title="Bu site nedir?">
					<p>
						Samsun Ulaşım, Samsun'daki otobüs, tramvay ve teleferik hatlarının sefer saatlerini, güzergâhlarını ve ücretlerini tek yerde gösteren bir demo
						projedir. Aynı veriyi hem bu web uygulaması hem de Claude gibi yapay zekâ asistanlarının bağlanabildiği bir MCP sunucusu sunar.
					</p>
					<p className="rounded-lg border border-accent/60 bg-accent-soft px-4 py-3 font-semibold text-ink">
						Resmi uygulama değildir. Kamuya açık sefer ve ücret bilgilerinden derlenmiştir.
					</p>
				</Section>

				<Photo
					src="/images/tramvay-samsunspor.webp"
					alt="Samsunspor istasyonuna yanaşan tramvay ve peronda bekleyen yolcular"
					width={800}
					height={450}
					credit={{
					author: "Krnzysf",
					license: "CC BY-SA 4.0",
					source: "https://commons.wikimedia.org/wiki/File:Samsunspor-Tram.jpg",
					licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/deed.tr",
				}}
				/>

				<InstallCard variant="section" />

				<Section title="Veri nereden geliyor?">
					<p>
						Sefer saatleri, duraklar, güzergâhlar ve ücretler kamuya açık sayfalardan bir kez derlendi. Site çalışırken başka bir kaynağa
						bağlanmaz; düzeltmeler yönetim panelinden elle yapılır.
					</p>
					{dataDate && (
						<p>
							Verinin derlendiği tarih: <time dateTime={dataDate}>{longDate(dataDate)}</time>.
						</p>
					)}
					<p>Saatler ve “sıradaki sefer” her zaman Türkiye saatine göre hesaplanır.</p>
				</Section>

				<Section title="Gizlilik">
					<ul className="list-disc space-y-1 pl-5">
						<li>Hesap yoktur; ad, e-posta, konum ya da kart bilgisi istenmez.</li>
						<li>Favori hatlarınız yalnızca bu cihazda saklanır, sunucuya gönderilmez.</li>
						<li>Ziyaret istatistikleri çerez kullanılmadan, kişiyi tanımlamadan toplanır.</li>
					</ul>
				</Section>

				<Section title="Yapay zekâ asistanınızla kullanın">
					<p>
						Claude, ChatGPT ya da Gemini CLI'a bu sunucuyu bağlayıp ulaşım sorularınızı doğal dille sorabilirsiniz. Hesap ya da anahtar
						gerekmez. MCP sunucusunun adresi:
					</p>
					<p>
						<code translate="no" className="block overflow-x-auto rounded-md border border-line bg-surface px-3 py-2 font-mono text-sm text-ink">
							{mcpUrl}
						</code>
					</p>
					<p>Örnek sorular:</p>
					<ul className="list-disc space-y-1 pl-5">
						{EXAMPLES.map((q) => (
							<li key={q}>“{q}”</li>
						))}
					</ul>
					<p>
						Her asistan için bağlanma adımları{" "}
						<Link href="/duyurular" className="link">
							duyurularda
						</Link>
						.
					</p>
				</Section>

				<Section title="Kaynak kodu">
					<p>
						Projenin tüm kodu (MCP sunucusu, REST API, bu web uygulaması ve yönetim paneli) açık:{" "}
						<a href={REPO_URL} className="link" target="_blank" rel="noopener noreferrer">
							GitHub'da inceleyin
						</a>
						.
					</p>
				</Section>

				<Section title="İletişim">
					<p>
						Öneri ve hata bildirimleri için{" "}
						<a href={`mailto:${CONTACT_EMAIL}`} className="link">
							{CONTACT_EMAIL}
						</a>{" "}
						adresine yazabilirsiniz. Sefer ve ücretlerle ilgili resmi başvurular için ilgili kurumun kendi kanallarını kullanın.
					</p>
				</Section>

				<p>
					Sorularınız için{" "}
					<Link href="/sss" className="link">
						sık sorulan sorulara
					</Link>{" "}
					bakın.
				</p>
			</div>
		</>
	);
}
