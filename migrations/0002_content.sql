-- Duyurular ve sık sorulan sorular: panelden yönetilir, bundle import'undan etkilenmez.

-- Hat bağlantısı koda göre (line_code): bir kod iki yönü kapsar ve hatlar yeniden import edilse de bağ kopmaz.
CREATE TABLE announcements (
	id           INTEGER PRIMARY KEY,
	title        TEXT    NOT NULL,
	summary      TEXT    NOT NULL,
	body         TEXT    NOT NULL,                 -- düz metin, paragraflar boş satırla ayrılır
	image_key    TEXT,                             -- R2 anahtarı (images/announcements/…)
	line_code    TEXT,
	published    INTEGER NOT NULL DEFAULT 0,
	published_at TEXT    NOT NULL,                 -- ISO 8601 (UTC); gelecekteki tarih = zamanlanmış
	created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
	updated_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX announcements_published ON announcements (published, published_at DESC);
CREATE INDEX announcements_line ON announcements (line_code);

CREATE TABLE faq (
	id       INTEGER PRIMARY KEY,
	seq      INTEGER NOT NULL,
	question TEXT    NOT NULL,
	answer   TEXT    NOT NULL                     -- düz metin
);
