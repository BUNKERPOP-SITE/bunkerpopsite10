BEGIN;
CREATE TABLE IF NOT EXISTS integration (
  id integer PRIMARY KEY CHECK (id = 1),
  seller_id text NOT NULL,
  encrypted_tokens text NOT NULL,
  expires_at timestamptz NOT NULL,
  requires_reauth boolean NOT NULL DEFAULT false,
  last_error text
);
CREATE TABLE IF NOT EXISTS catalog_snapshot (
  id integer PRIMARY KEY CHECK (id = 1),
  payload jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS product_overrides (
  product_id text PRIMARY KEY,
  featured boolean NOT NULL DEFAULT false,
  hidden boolean NOT NULL DEFAULT false,
  category text NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS operation_lease (
  id integer PRIMARY KEY CHECK (id = 1),
  owner text NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS login_rate_limit (
  id integer PRIMARY KEY CHECK (id = 1),
  attempts integer NOT NULL,
  window_started timestamptz NOT NULL
);
COMMIT;
