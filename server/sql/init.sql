CREATE TABLE IF NOT EXISTS links (
  id UUID PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  original_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS links_created_at_idx
  ON links (created_at DESC);
