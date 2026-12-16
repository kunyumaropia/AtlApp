CREATE TABLE IF NOT EXISTS owner_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  apartment_name TEXT NOT NULL DEFAULT 'ATL Heights',
  location TEXT NOT NULL DEFAULT 'Nairobi, Kenya',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO owner_profile (id, name, email, phone, apartment_name, location)
VALUES (1, '', '', '', 'ATL Heights', 'Nairobi, Kenya')
ON CONFLICT (id) DO NOTHING;
