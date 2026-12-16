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

Use `CATALOG_MODE=manual` para mostrar as peças cadastradas no painel. Sem a variável, ou com `demo`, o site exibe os conceitos de demonstração. No modo manual, o site não sincroniza, não recebe pedidos e mantém a indexação desativada. Ele exige PostgreSQL e, para enviar fotos, um armazenamento Vercel Blob público.

Aplique `npm run db:migrate`, configure `ADMIN_PASSWORD`, `SESSION_SECRET`, `DATABASE_URL` e `BLOB_READ_WRITE_TOKEN` e acesse `/admin/produtos`. A migração inclui a primeira peça, cujas fotos ficam em `public/colecao/`. Se o banco estiver fora do ar, a vitrine informa indisponibilidade e não exibe a demonstração no lugar.

Cada peça tem nome, endereço (`/produto/<slug>`, gerado pelo nome e fixo depois de criado), descrição, valor opcional, até 8 fotos com descrição de cada uma, categorias, tamanhos e cores, blocos da ficha (como modelo, cuidados e garantia), tabela de medidas, destaque e opção de ocultar. Cada tamanho marcado vale para todas as cores informadas. O link do anúncio no Mercado Livre é opcional. Quando preenchido, a página da peça mostra o botão “Ver no Mercado Livre”, que abre o anúncio em outra aba; sem ele, a peça fica só em exposição. Apenas links HTTPS de `mercadolivre.com.br` são aceitos.

A tabela de medidas traz largura do peito, altura da peça, largura dos ombros e comprimento da manga, em centímetros, por tamanho. Peças novas começam com a tabela publicada nos anúncios do Mercado Livre (P a GG), que pode ser ajustada ou removida; peças cadastradas antes dela ganham a tabela pelo botão “Usar tabela padrão”.

As fotos são reduzidas para no máximo 1600 px e convertidas para WebP no navegador antes do envio, o que também remove metadados como a localização. Navegadores que não geram WebP enviam JPEG. Use apenas fotos autorizadas para publicação: as fotos enviadas ficam em URLs públicas.

## Ativar a sincronização do Mercado Livre

Configure as variáveis de `.env.example`, aplique `npm run db:migrate`, use `CATALOG_MODE=live` e conecte a conta em `/admin`. Depois execute a sincronização. O modo live exibe somente os anúncios sincronizados. As peças da coleção manual permanecem no banco, sem envio para o Mercado Livre. Não envie senhas ou tokens por chat.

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
