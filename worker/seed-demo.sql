INSERT OR REPLACE INTO partners (slug, name, logo_url, color, contact_email, daily_limit)
VALUES ('demo-tours', 'Demo Tours', NULL, '#0b6e4f', 'hello@example.com', 50);
INSERT OR REPLACE INTO tours (id, partner_slug, name, days) VALUES ('demo-sp', 'demo-tours', 'São Paulo sample, July 2027',
'[{"date":"2027-07-02","city":"São Paulo","locked":true,"title":"Arrival","items":[{"time":"15:00","text":"Transfer to your hotel"}]},
  {"date":"2027-07-03","city":"São Paulo","locked":false},
  {"date":"2027-07-04","city":"São Paulo","locked":true,"title":"Match day","items":[{"time":"13:00","text":"Group transfer to the stadium"}]}]');
