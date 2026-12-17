-- Teleferik (Batıpark – Amisos Tepesi): ücretler genel tarifeye, çalışma saatleri settings'e.
-- Değerler kaynak sitenin tarife ve teleferik sayfalarından (parse.js ile aynı). Panelden değiştirilebilir.
-- OR IGNORE: bundle import'u bu satırları zaten yazmışsa dokunmaz.
INSERT OR IGNORE INTO tariffs (mode, tier, label, full, reduced) VALUES
	('teleferik', 'tek-yon', 'Tek yön', 50, 30),
	('teleferik', 'ucretsiz-kart', 'Ücretsiz kart, tek yön', 30, 30);

INSERT OR IGNORE INTO settings (key, value) VALUES
	('cable_car_open', '10:30'),
	('cable_car_close', '22:00');

UPDATE settings SET value = CAST(value AS INTEGER) + 1 WHERE key = 'data_version';
