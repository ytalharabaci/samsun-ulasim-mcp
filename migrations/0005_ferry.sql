-- Deniz ulaşımı: Altınkaya 55 feribotu (Kayıkbaşı ↔ Kuruçay) ve Samsunum gezi gemileri.
-- Değerler kaynak sitenin deniz araçları ve tarife sayfalarından (parse.js ile aynı). Panelden değiştirilebilir.
-- OR IGNORE: bundle import'u bu satırları zaten yazmışsa dokunmaz.

-- Feribot kalkışları; her gün aynı. pier: kayikbasi | kurucay
CREATE TABLE IF NOT EXISTS ferry_departures (
	pier TEXT NOT NULL,
	time TEXT NOT NULL,
	PRIMARY KEY (pier, time)
) WITHOUT ROWID;

INSERT OR IGNORE INTO ferry_departures (pier, time) VALUES
	('kayikbasi', '06:30'), ('kayikbasi', '08:00'), ('kayikbasi', '09:30'), ('kayikbasi', '14:00'), ('kayikbasi', '17:30'), ('kayikbasi', '19:30'),
	('kurucay', '07:30'), ('kurucay', '08:30'), ('kurucay', '11:00'), ('kurucay', '15:30'), ('kurucay', '18:30'), ('kurucay', '20:30');

-- feribot: yolcu (tam / öğrenci). feribot-arac: araç başına, tam = indirimli. gemi: Samsunum gezi gemileri.
INSERT OR IGNORE INTO tariffs (mode, tier, label, full, reduced) VALUES
	('feribot', 'yolcu', 'Yolcu', 20, 10),
	('feribot-arac', 'otomobil-minibus-romorksuz-traktor', 'Otomobil, Minibüs, Römorksuz Traktör', 100, 100),
	('feribot-arac', 'romorklu-traktor', 'Römorklu Traktör', 120, 120),
	('feribot-arac', 'kamyonet', 'Kamyonet', 120, 120),
	('feribot-arac', 'kamyon-bos', 'Kamyon (Boş)', 350, 350),
	('feribot-arac', 'kamyon-dolu', 'Kamyon (Dolu)', 750, 750),
	('feribot-arac', 'is-makinasi', 'İş Makinası', 950, 950),
	('feribot-arac', 'otobus-10-m-ye-kadar', 'Otobüs (10 m''ye kadar)', 350, 350),
	('feribot-arac', 'otobus-10m-ustu', 'Otobüs (10m üstü)', 500, 500),
	('gemi', 'samsunum-1', 'Samsunum-1 (Merkez)', 250, 200),
	('gemi', 'samsunum-2', 'Samsunum-2 (Ayvacık)', 250, 200),
	('gemi', 'samsunum-3', 'Samsunum-3 (Vezirköprü)', 250, 200);

-- Sefer saatleri dışındaki geçişler: gündüz ücretinin bu katı
INSERT OR IGNORE INTO settings (key, value) VALUES ('ferry_night_multiplier', '1.5');

UPDATE settings SET value = CAST(value AS INTEGER) + 1 WHERE key = 'data_version';
