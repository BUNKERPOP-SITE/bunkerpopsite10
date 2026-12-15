BEGIN;
CREATE TABLE IF NOT EXISTS manual_products (
  slug text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  price numeric(10, 2) NULL CHECK (price > 0),
  categories jsonb NOT NULL DEFAULT '[]',
  variants jsonb NOT NULL DEFAULT '[]',
  sections jsonb NOT NULL DEFAULT '[]',
  photos jsonb NOT NULL,
  featured boolean NOT NULL DEFAULT false,
  hidden boolean NOT NULL DEFAULT false,
  reference text NULL,
  created_at date NOT NULL DEFAULT current_date,
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- Primeira peça da coleção, antes cadastrada em src/lib/catalog/collection.json.
-- As fotos continuam em public/colecao/. Reaplicar a migração não a duplica
-- nem desfaz edições feitas pelo painel.
INSERT INTO manual_products (
  slug, name, description, categories, variants, sections, photos,
  featured, reference, created_at
) VALUES (
  'camiseta-fab-embraer-emb-312-tucano',
  'Camiseta FAB Embraer EMB-312 Tucano – Força Aérea Brasileira',
  $$O EMB-312 Tucano (T-27), desenvolvido pela Embraer e utilizado pela Força Aérea Brasileira, é o destaque desta camiseta unissex. A arte vintage combina as cores da aviação militar brasileira com letras claras que contrastam com o fundo preto.$$,
  '["militares"]',
  '[{"color": "Preto"}]',
  $$[
    {"title": "Modelo e estampa", "items": [
      "Camiseta preta unissex com estampa centralizada na frente, na altura do peito.",
      "Impressão DTF de aproximadamente 35 cm de largura por 30 cm de altura.",
      "As proporções da estampa podem variar conforme o tamanho da camiseta. As cores podem aparecer diferentes conforme a configuração da tela."
    ]},
    {"title": "Cuidados com a camiseta", "items": [
      "Lave de preferência pelo avesso.",
      "Não use alvejante.",
      "Evite lavar com água muito quente.",
      "Não passe o ferro diretamente sobre a estampa.",
      "Seque de preferência à sombra."
    ]},
    {"title": "Garantia do vendedor", "items": ["90 dias."]}
  ]$$,
  $$[
    {"url": "/colecao/camiseta-fab-embraer-emb-312-tucano/tucano-frente-e-costas.webp",
     "alt": "Camiseta preta da FAB com o Tucano estampado no peito, vista de frente e de costas. Estampa de aproximadamente 35 × 30 cm."},
    {"url": "/colecao/camiseta-fab-embraer-emb-312-tucano/tucano-modelo-feminino.webp",
     "alt": "Mulher com a camiseta unissex do Tucano. A montagem mostra a estampa frontal e as costas lisas."},
    {"url": "/colecao/camiseta-fab-embraer-emb-312-tucano/tucano-modelo-masculino.webp",
     "alt": "Homem com a camiseta preta e a estampa vintage do EMB-312 Tucano em verde, amarelo e branco."}
  ]$$,
  true,
  'https://www.mercadolivre.com.br/camiseta-fab-embraer-emb312-tucano-forca-aerea-brasileira/up/MLBU4794113379',
  '2026-12-15'
) ON CONFLICT (slug) DO NOTHING;
COMMIT;
