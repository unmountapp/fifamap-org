CREATE TABLE IF NOT EXISTS usage (
  k TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (k, day)
);
CREATE TABLE IF NOT EXISTS partners (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  logo_url TEXT,
  color TEXT NOT NULL DEFAULT '#c8102e',
  contact_email TEXT,
  daily_limit INTEGER NOT NULL DEFAULT 200,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS tours (
  id TEXT PRIMARY KEY,
  partner_slug TEXT NOT NULL REFERENCES partners(slug),
  name TEXT NOT NULL,
  -- JSON array, one entry per calendar day:
  -- {"date":"2027-07-04","city":"São Paulo","locked":true,"title":"Match day","items":[{"time":"16:00","text":"..."}]}
  -- {"date":"2027-07-03","city":"São Paulo","locked":false}
  days TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS trips (
  id TEXT PRIMARY KEY,
  partner_slug TEXT,
  plan TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
