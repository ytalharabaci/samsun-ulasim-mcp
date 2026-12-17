-- Havalimanı servisi (Samair): hatlar, sıralı duraklar (ücret durağa göre) ve tarih bazlı seferler.
-- Veri bundle'ın airport bölümünden gelir; seferler panelden de eklenir/silinir.
-- Durak kodları otobüs duraklarıyla kısmen çakışıyor (aynı kod başka yer), bu yüzden ayrı tablo.
CREATE TABLE airport_lines (
	code  TEXT PRIMARY KEY,                        -- H1 … H4
	name  TEXT NOT NULL,
	color TEXT NOT NULL,
	shape TEXT NOT NULL                            -- JSON [[lat, lng], …]
);

CREATE TABLE airport_stops (
	line_code TEXT    NOT NULL REFERENCES airport_lines (code),
	seq       INTEGER NOT NULL,
	code      TEXT    NOT NULL,
	name      TEXT    NOT NULL,
	lat       REAL,
	lng       REAL,
	fare      REAL,                                -- NULL: havalimanının kendisi (binilmez)
	PRIMARY KEY (line_code, seq)
) WITHOUT ROWID;

-- Kalkış hattın ilk durağından, varış havalimanına. Saatler İstanbul saati, tarih YYYY-MM-DD.
CREATE TABLE airport_trips (
	id        INTEGER PRIMARY KEY,
	line_code TEXT NOT NULL REFERENCES airport_lines (code),
	date      TEXT NOT NULL,
	depart    TEXT NOT NULL,
	arrive    TEXT,
	airlines  TEXT,
	flights   TEXT
);
CREATE INDEX airport_trips_date ON airport_trips (date, depart);
