# BunkerPOP — regras do projeto

- Vitrine comercial; compra exclusivamente no Mercado Livre. Não implementar checkout, pedidos ou pagamentos neste MVP.
- Next.js App Router e TypeScript strict. Formatar com Prettier. Sem `any` em código próprio.
- Dados externos passam pelo adapter e validação Zod. Interface usa o modelo interno de produto.
- Acesso SQL e operações complexas de persistência ficam em `src/lib/db/*.repository.ts`; não escrever SQL em componentes, actions ou services.
- Credenciais, banco e integração apenas no servidor (`server-only`). Não usar prefixo NEXT_PUBLIC para segredos.
- OAuth é a única escrita permitida no Mercado Livre. Não editar anúncios e não usar scraping.
- Demo é identificada, sem compra e sem indexação. Modo live nunca recebe fallback fictício.
- Escrever testes para lógica nova ou alterada. Executar lint, typecheck, testes relevantes e build.
- Manter `.env.example` sem valores reais. Não alterar credenciais existentes nem fazer deploy sem autorização.
- Ao concluir alterações, listar os arquivos modificados e sugerir uma mensagem curta de commit.
- Ler `docs/ARCHITECTURE.md` antes de alterações estruturais e `docs/MERCADO_LIVRE.md` antes de alterar integração.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
