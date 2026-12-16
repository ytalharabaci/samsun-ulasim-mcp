-- Samsun Ulaşım: ilk şema
-- Hat birincil anahtarı kaynak sitenin sayısal ID'sidir; hat kodu benzersiz değildir.

CREATE TABLE lines (
	id              INTEGER PRIMARY KEY,
	code            TEXT    NOT NULL,
	name            TEXT    NOT NULL,
	name_norm       TEXT    NOT NULL,              -- arama için tr-TR normalize
	mode            TEXT    NOT NULL CHECK (mode IN ('otobus', 'tramvay')),
	category        TEXT    NOT NULL,              -- normal | ekspres | ring | gece | ozel | tramvay
	is_night        INTEGER NOT NULL DEFAULT 0,
	fare_full       REAL,                          -- NULL: ücret bilgisi yok
	fare_reduced    REAL,
	start_stop_code TEXT,
	end_stop_code   TEXT,
	landmarks       TEXT    NOT NULL DEFAULT '[]', -- JSON dizi
	landmarks_norm  TEXT    NOT NULL DEFAULT '',
	pdf_key         TEXT,                          -- R2 anahtarı (pdfs/...)
	updated_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX lines_code ON lines (code);

CREATE TABLE stops (
	code      TEXT PRIMARY KEY,                    -- 5 haneli durak kodu
	name      TEXT NOT NULL,
	name_norm TEXT NOT NULL,
	lat       REAL,
	lng       REAL
);

CREATE TABLE line_stops (
	line_id   INTEGER NOT NULL REFERENCES lines (id) ON DELETE CASCADE,
	seq       INTEGER NOT NULL,
	stop_code TEXT    NOT NULL REFERENCES stops (code),
	PRIMARY KEY (line_id, seq)
) WITHOUT ROWID;
CREATE INDEX line_stops_stop ON line_stops (stop_code);

CREATE TABLE line_shapes (
	line_id INTEGER PRIMARY KEY REFERENCES lines (id) ON DELETE CASCADE,
	coords  TEXT NOT NULL                          -- JSON: [[[lat,lng],...], ...]
);

CREATE TABLE departures (
	line_id      INTEGER NOT NULL REFERENCES lines (id) ON DELETE CASCADE,
	day_type     TEXT    NOT NULL CHECK (day_type IN ('hafta_ici', 'cumartesi', 'pazar')),
	time         TEXT    NOT NULL,                 -- "HH:MM"
	has_footnote INTEGER NOT NULL DEFAULT 0,
	PRIMARY KEY (line_id, day_type, time)
) WITHOUT ROWID;

CREATE TABLE tariffs (
	mode    TEXT NOT NULL,
	tier    TEXT NOT NULL,                         -- tramvay: 1-24 | 1-42 | kampus; otobus: normal | ekspres | ring
	label   TEXT NOT NULL,
	full    REAL NOT NULL,
	reduced REAL NOT NULL,
	PRIMARY KEY (mode, tier)
) WITHOUT ROWID;

CREATE TABLE transfer_rules (
	key   TEXT PRIMARY KEY,
	value REAL NOT NULL
);

CREATE TABLE tram_headways (
	day_type  TEXT    NOT NULL,
	from_time TEXT    NOT NULL,
	to_time   TEXT    NOT NULL,
	direction TEXT    NOT NULL,
	segment   TEXT    NOT NULL,
	minutes   INTEGER NOT NULL
);
CREATE INDEX tram_headways_day ON tram_headways (day_type, from_time);

-- Kaynakta yok; yönetim panelinden girilir.
CREATE TABLE tram_stations (
	seq  INTEGER PRIMARY KEY,
	name TEXT NOT NULL,
	lat  REAL,
	lng  REAL,
	zone TEXT                                      -- örn. 'kampus'
);

CREATE TABLE settings (
	key   TEXT PRIMARY KEY,
	value TEXT NOT NULL
);
INSERT INTO settings (key, value) VALUES ('data_version', '1');
