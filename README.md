# BunkerPOP

Vitrine de camisetas geek e militares, com compra nos anúncios oficiais do Mercado Livre. Next.js App Router, React, TypeScript strict e CSS próprio. Não há carrinho ou pagamento neste site.

## Executar localmente

Requisitos: Node.js 22 ou 24 e npm. A demonstração funciona sem credenciais e sem banco.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Abra <http://localhost:3000>. Os oito produtos e suas ilustrações são fictícios, identificados como demonstração e sem compra habilitada. Não são fotografias de produtos reais.

## Funcionalidades

- Home, coleções, catálogo com busca, filtros combinados, ordenação e paginação por URL.
- Produto com galeria, compartilhamento, informações disponíveis e link oficial validado.
- Páginas institucionais, 404, estados de carregamento, erro e indisponibilidade.
- Metadados, Open Graph, sitemap, robots, canonical e dados estruturados apenas para produtos reais com sincronização recente.
- Painel `/admin` com senha, conexão OAuth com PKCE, sincronização manual, categorias, destaque e visibilidade.
- Integração de leitura com tokens criptografados, renovação protegida por bloqueio distribuído e snapshots completos no PostgreSQL.
- A Vercel agenda a sincronização a cada 30 minutos apenas em produção com catálogo real e plano compatível. Após duas horas sem atualização, a vitrine oculta o preço e desativa a compra direta.

## Verificar

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run format:check
```

O Playwright inicia e encerra seu próprio servidor de produção na porta 3000. Feche outro servidor nessa porta antes de executar. Integração PostgreSQL: consulte [TESTING](docs/TESTING.md).

## Exibir a coleção sem vendas

Use `CATALOG_MODE=manual` para mostrar apenas os produtos de `src/lib/catalog/collection.json`. Sem a variável, a primeira peça cadastrada substitui a demonstração. O valor explícito `demo` continua exibindo os conceitos. No modo manual, o site não exige banco, não sincroniza, não exibe links de compra e mantém a indexação desativada.

Cada peça recebe `name`, um `slug` estável e único, a data de cadastro `createdAt` (AAAA-MM-DD) e uma lista `photos` com os nomes dos arquivos de `public/colecao/<slug>/`. A primeira foto é a capa. Use apenas fotos autorizadas para publicação. O repositório e os arquivos dessa pasta são públicos.

Os campos opcionais são `description`, `price` em reais, `featured`, `categories` com os identificadores de categoria e `variants` com objetos contendo `size` e/ou `color`. Registre apenas combinações confirmadas. A vitrine omite dados ausentes.

Também são opcionais:

- `photoAlts`: uma descrição para cada foto, na mesma ordem de `photos`, usada como texto alternativo. Se informada, precisa ter a mesma quantidade de itens de `photos`.
- `sections`: blocos da ficha na página do produto, cada um com `title` e uma lista `items` não vazia. O primeiro bloco aparece aberto. Um bloco com um único item é exibido como parágrafo.
- `reference`: link HTTPS do anúncio original no Mercado Livre (`mercadolivre.com.br`), apenas para controle interno. Ele é validado, mas nunca aparece no site.

Execute `npm test` para conferir os registros e as fotos antes da publicação.

## Ativar a sincronização do Mercado Livre

Configure as variáveis de `.env.example`, aplique `npm run db:migrate`, use `CATALOG_MODE=live` e conecte a conta em `/admin`. Depois execute a sincronização. O modo live exibe somente os anúncios sincronizados. Os arquivos da coleção manual permanecem no repositório, sem envio para o Mercado Livre. Não envie senhas ou tokens por chat.

Sem credenciais do vendedor, o fluxo OAuth e as chamadas reais ainda precisam de validação com a conta. O MVP suporta uma conta e até 200 anúncios por sincronização completa, com orçamento de execução de 110 segundos. Catálogos maiores precisam de sincronização incremental antes de ampliar o limite.

Banners e textos são mantidos em arquivos; não há CMS. Analytics e pixels não estão ativos. As páginas de privacidade/termos precisam receber identificação e contato comerciais e passar pela revisão do responsável pela marca antes do lançamento.

## Documentação

- [Arquitetura e decisões do MVP](docs/ARCHITECTURE.md)
- [Mercado Livre](docs/MERCADO_LIVRE.md)
- [Deploy e custos](docs/DEPLOY.md)
- [Design System](docs/DESIGN_SYSTEM.md)
- [Segurança](docs/SECURITY.md)
- [Testes](docs/TESTING.md)
- [Roadmap](docs/ROADMAP.md)
- [Arquivos criados e alterados](docs/CHANGES.md)

Não foi realizado deploy nem criada conexão com conta externa durante a implementação local.
