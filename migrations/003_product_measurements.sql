BEGIN;
-- Tabela de medidas por peça, em centímetros: [{ size, chest, length, shoulders, sleeve }].
ALTER TABLE manual_products
  ADD COLUMN IF NOT EXISTS measurements jsonb NOT NULL DEFAULT '[]';
COMMIT;
