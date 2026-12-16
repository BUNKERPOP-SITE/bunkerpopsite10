BEGIN;
ALTER TABLE manual_products ADD COLUMN IF NOT EXISTS hero_url text
  CHECK (hero_url IS NULL OR photos @> jsonb_build_array(jsonb_build_object('url', hero_url)));
CREATE UNIQUE INDEX IF NOT EXISTS manual_products_single_hero
  ON manual_products ((true)) WHERE hero_url IS NOT NULL;
COMMIT;
