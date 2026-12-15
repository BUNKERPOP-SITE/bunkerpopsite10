# Publicação na Vercel

## Custos e pré-requisitos

Consulta inicial: 15/12/2026. [Vercel Pro](https://vercel.com/pricing) anuncia US$ 20/mês antes de impostos, com uso adicional conforme consumo. O [Hobby](https://vercel.com/docs/limits/fair-use-guidelines) é restrito a uso pessoal não comercial. A vitrine comercial deve usar plano compatível. Somar domínio e PostgreSQL ao orçamento: confirmar preços e permissão comercial do fornecedor escolhido. Não há fornecedor de banco contratado nem custo total fechado; configurar alertas de gastos.

Node.js 22 ou 24, PostgreSQL com TLS em produção, credenciais do aplicativo Mercado Livre e domínio real. Criar ambientes com bancos, aplicativos/tokens e segredos independentes. Preview não deve receber credenciais nem banco de produção; usar demo e SITE_INDEXABLE=false.

## Procedimento

1. Criar repositório Git para esta pasta e enviar os arquivos revisados. A implementação local não executou `git init`, commit ou push.
2. Importar na Vercel com preset Next.js, raiz nesta pasta, instalação `npm ci` e build `npm run build`.
3. Cadastrar variáveis em Development, Preview e Production separadamente conforme `.env.example`.
4. Criar banco e aplicar `migrations/001_initial.sql`. Localmente, `npm run db:migrate` usa `.env.local`; no CI com variáveis já injetadas, `node scripts/migrate.mjs`.
5. Configurar SITE_URL com a origem HTTPS canônica, CATALOG_MODE=live, SITE_INDEXABLE=false e as credenciais de produção. Não usar localhost em produção.
6. Configurar ML_REDIRECT_URI idêntico ao cadastro na aplicação, habilitar PKCE e informar ML_SELLER_ID.
7. Configurar senha administrativa aleatória de ao menos 20 caracteres, SESSION_SECRET de ao menos 32, CRON_SECRET de ao menos 32 e TOKEN_ENCRYPTION_KEY com 32 bytes aleatórios em base64. Gerar/armazenar diretamente em gerenciador de segredos e nas variáveis protegidas.
8. Publicar, acessar `/admin` por HTTPS, conectar a conta e sincronizar. Verificar anúncios, preço, variações, imagens e permalink reais.
9. Confirmar execução do cron de `vercel.json`, a cada 30 minutos, com limite de função de 180 segundos e autenticação Bearer CRON_SECRET. A Vercel injeta esse cabeçalho no cron. [Documentação](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs).
10. Preencher contato, rede social e identificação do responsável; revisar textos institucionais e direitos das imagens/estampas. Conferir as páginas com dados reais.
11. Executar os testes e medições em ambiente publicado, configurar domínio/HTTPS e só então ativar SITE_INDEXABLE=true e redeploy para atualizar robots. Enviar sitemap ao Search Console.

O projeto usa cron HTTP, compatível com a configuração atual da Vercel. A documentação já indica futura migração do recurso para Schedules; reavaliar no deploy. Não depende de processo persistente em memória.

## Variáveis

| Variável             | Finalidade              | Produção              |
| -------------------- | ----------------------- | --------------------- |
| CATALOG_MODE         | demo ou live            | live                  |
| SITE_URL             | origem canônica         | por ambiente          |
| SITE_INDEXABLE       | libera indexação        | true após validação   |
| CONTACT_EMAIL        | canal confirmado        | opcional, público     |
| INSTAGRAM_URL        | perfil confirmado       | opcional, público     |
| DATABASE_URL         | PostgreSQL              | segredo, por ambiente |
| ADMIN_PASSWORD       | operador único          | segredo, por ambiente |
| SESSION_SECRET       | assinatura de sessão    | segredo, por ambiente |
| TOKEN_ENCRYPTION_KEY | criptografia de tokens  | segredo, por ambiente |
| ML_CLIENT_ID         | aplicativo              | por ambiente          |
| ML_CLIENT_SECRET     | segredo OAuth           | segredo, por ambiente |
| ML_REDIRECT_URI      | callback exato          | por ambiente          |
| ML_SELLER_ID         | vendedor esperado       | ID confirmado         |
| CRON_SECRET          | proteção do agendamento | segredo, por ambiente |

## Operação e recuperação

Monitorar horário do último sync e código de erro no painel. Fazer backups PostgreSQL conforme o provedor e preservar a chave de criptografia em armazenamento seguro. Para chave perdida ou troca de credenciais OAuth, reconectar a conta e gerar nova sincronização. Alterar ADMIN_PASSWORD ou SESSION_SECRET revoga sessões existentes. Rollback da aplicação deve manter compatibilidade com a migração e não restaurar refresh tokens antigos de backups: em recuperação, reautorizar.
