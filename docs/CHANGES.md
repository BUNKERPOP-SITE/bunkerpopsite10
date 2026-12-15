# Arquivos da implementação do MVP

Modificados: `prompt.md` (decisões de escopo aprovadas) e `README.md` (execução e funcionalidades). Os demais arquivos abaixo foram criados nesta implementação. A pasta inicial não tinha `.git`, portanto esta relação é um inventário local, não um diff Git.

## Fundação e automação

- `.env.example`, `.gitignore`, `.prettierignore`, `.prettierrc.json`
- `AGENTS.md`
- `package.json`, `package-lock.json`, `tsconfig.json`, `next-env.d.ts`
- `next.config.ts`, `eslint.config.mjs`
- `vitest.config.ts`, `vitest.integration.config.ts`
- `playwright.config.ts`, `playwright.admin.config.ts`
- `vercel.json`, `.github/workflows/ci.yml`

## Aplicação

- `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`
- `src/app/error.tsx`, `src/app/not-found.tsx`
- `src/app/catalogo/page.tsx`, `src/app/catalogo/loading.tsx`
- `src/app/camisetas/[slug]/page.tsx`, `src/app/camisetas/[slug]/loading.tsx`
- `src/app/produto/[slug]/page.tsx`, `src/app/[page]/page.tsx`
- `src/app/admin/page.tsx`, `src/app/admin/actions.ts`, `src/app/admin/login/page.tsx`
- `src/app/api/mercadolivre/callback/route.ts`, `src/app/api/cron/sync/route.ts`
- `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/icon.svg`, `src/app/opengraph-image.tsx`

## Componentes e domínio

- `src/components/brand.tsx`, `src/components/shell.tsx`
- `src/components/catalog-view.tsx`, `src/components/product-card.tsx`
- `src/components/gallery.tsx`, `src/components/share-button.tsx`, `src/components/loading-state.tsx`
- `src/lib/site.ts`, `src/lib/admin-messages.ts`
- `src/lib/catalog/model.ts`, `src/lib/catalog/demo.ts`, `src/lib/catalog/service.ts`
- `src/lib/mercadolivre/adapter.ts`, `src/lib/mercadolivre/client.ts`, `src/lib/mercadolivre/service.ts`
- `src/lib/db/client.ts`, `src/lib/db/catalog.repository.ts`, `src/lib/db/integration.repository.ts`, `src/lib/db/lease.repository.ts`
- `src/lib/security/auth.ts`, `src/lib/security/crypto.ts`

## Dados e ilustrações

- `migrations/001_initial.sql`
- `scripts/migrate.mjs`, `scripts/generate-assets.mjs`
- `public/products/01.svg`, `public/products/02.svg`, `public/products/03.svg`, `public/products/04.svg`
- `public/products/05.svg`, `public/products/06.svg`, `public/products/07.svg`, `public/products/08.svg`, `public/products/hero.svg`

## Testes

- `tests/server-only.ts`, `tests/fixtures/item.ts`
- `tests/unit/catalog.test.ts`, `tests/unit/adapter.test.ts`, `tests/unit/crypto.test.ts`, `tests/unit/client.test.ts`, `tests/unit/sync.test.ts`
- `tests/integration/repositories.test.ts`
- `tests/e2e/storefront.spec.ts`, `tests/admin/session.spec.ts`

## Documentação

- `docs/ARCHITECTURE.md`, `docs/MERCADO_LIVRE.md`, `docs/DEPLOY.md`
- `docs/DESIGN_SYSTEM.md`, `docs/SECURITY.md`, `docs/TESTING.md`, `docs/ROADMAP.md`, `docs/CHANGES.md`

Mensagem de commit sugerida: `feat: implementa MVP da vitrine BunkerPOP e integração Mercado Livre`
