# Publicação na Vercel

## Custos e pré-requisitos

Os [termos do plano Hobby](https://vercel.com/legal/terms) restringem o uso a fins pessoais ou não comerciais. Para a vitrine comercial, escolher hospedagem que permita esse uso e a frequência de sincronização necessária. Conferir [preços da Vercel](https://vercel.com/pricing), domínio e PostgreSQL antes de contratar.

## Demonstração e Preview

Definir `CATALOG_MODE=demo`, ou omitir a variável, para exibir a demonstração. Ela funciona sem banco, credenciais do vendedor ou agendamento. Em Preview, usar `SITE_INDEXABLE=false` e manter os segredos de produção fora desse ambiente.

## Coleção manual em produção

A [coleção manual](../README.md#exibir-a-coleção-sem-vendas) precisa de `CATALOG_MODE=manual` explícito. Sem a variável, o site volta para a demonstração. Antes eram suficientes peças no antigo `collection.json`; esse arquivo foi substituído pelo cadastro no banco.

1. Criar o banco PostgreSQL com TLS e, no projeto da Vercel, um armazenamento Blob com acesso público. A Vercel cria `BLOB_READ_WRITE_TOKEN` ao conectar o Blob ao projeto.
2. Cadastrar `CATALOG_MODE=manual`, `SITE_URL` com a origem HTTPS, `DATABASE_URL`, `ADMIN_PASSWORD` (ao menos 20 caracteres), `SESSION_SECRET` (ao menos 32) e `BLOB_READ_WRITE_TOKEN`, separadamente por ambiente.
3. Aplicar as migrações no banco do ambiente com `node scripts/migrate.mjs` e `DATABASE_URL` definida. O script aplica todos os arquivos de `migrations/` em ordem e pode ser repetido. Rodar de novo sempre que uma versão trouxer migração nova, antes ou logo depois do deploy; a `003` cria a coluna da tabela de medidas, e sem ela a coleção fica indisponível.
4. Publicar, acessar `/admin/produtos` por HTTPS e conferir a primeira peça. Cadastrar uma peça de teste com foto em Preview antes de usar em produção.

O arquivo `vercel.ts` só registra a sincronização quando o build recebe `VERCEL_ENV=production` e `CATALOG_MODE=live`. Após mudar o modo, gerar um novo deploy. O [limite de uma execução diária no Hobby](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing) impede o agendamento de 30 minutos. Uma atualização diária deixaria os preços ocultos durante a maior parte do dia.

## Catálogo real em produção

Usar Node.js 22 ou 24, PostgreSQL com TLS, credenciais do aplicativo Mercado Livre e domínio real. Criar ambientes com bancos, aplicativos e segredos independentes.

1. Conferir a branch de produção no projeto da Vercel. O desenvolvimento ocorre em `develop`. Um deploy de Preview não atualiza o domínio de produção automaticamente.
2. Importar na Vercel com preset Next.js, raiz nesta pasta, instalação `npm ci` e build `npm run build`.
3. Cadastrar variáveis em Development, Preview e Production separadamente conforme `.env.example`.
4. Criar banco e aplicar as migrações de `migrations/`. Localmente, `npm run db:migrate` usa `.env.local`; no CI com variáveis já injetadas, `node scripts/migrate.mjs`.
5. Configurar SITE_URL com a origem HTTPS canônica, CATALOG_MODE=live, SITE_INDEXABLE=false e as credenciais de produção. Não usar localhost em produção.
6. Configurar ML_REDIRECT_URI idêntico ao cadastro na aplicação, habilitar PKCE e informar ML_SELLER_ID.
7. Configurar senha administrativa aleatória de ao menos 20 caracteres, SESSION_SECRET de ao menos 32, CRON_SECRET de ao menos 32 e TOKEN_ENCRYPTION_KEY com 32 bytes aleatórios em base64. Gerar/armazenar diretamente em gerenciador de segredos e nas variáveis protegidas.
8. Publicar, acessar `/admin` por HTTPS, conectar a conta e sincronizar. Verificar anúncios, preço, variações, imagens e permalink reais.
9. Confirmar a execução de `/api/cron/sync` a cada 30 minutos, com limite de função de 180 segundos e autenticação Bearer CRON_SECRET. A Vercel [injeta esse cabeçalho no cron](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs).
10. Preencher contato, rede social e identificação do responsável; revisar textos institucionais e direitos das imagens/estampas. Conferir as páginas com dados reais.
11. Executar os testes e medições em ambiente publicado, configurar domínio/HTTPS e só então ativar SITE_INDEXABLE=true e redeploy para atualizar robots. Enviar sitemap ao Search Console.

O projeto usa cron HTTP, compatível com a configuração atual da Vercel. A documentação já indica futura migração do recurso para Schedules; reavaliar no deploy. Não depende de processo persistente em memória.

## Variáveis

| Variável              | Finalidade              | Produção              |
| --------------------- | ----------------------- | --------------------- |
| CATALOG_MODE          | demo, manual ou live    | manual ou live        |
| SITE_URL              | origem canônica         | por ambiente          |
| SITE_INDEXABLE        | libera indexação        | true após validação   |
| CONTACT_EMAIL         | canal confirmado        | opcional, público     |
| INSTAGRAM_URL         | perfil confirmado       | opcional, público     |
| DATABASE_URL          | PostgreSQL              | segredo, por ambiente |
| ADMIN_PASSWORD        | operador único          | segredo, por ambiente |
| SESSION_SECRET        | assinatura de sessão    | segredo, por ambiente |
| TOKEN_ENCRYPTION_KEY  | criptografia de tokens  | segredo, por ambiente |
| BLOB_READ_WRITE_TOKEN | fotos da coleção manual | segredo, por ambiente |
| ML_CLIENT_ID          | aplicativo              | por ambiente          |
| ML_CLIENT_SECRET      | segredo OAuth           | segredo, por ambiente |
| ML_REDIRECT_URI       | callback exato          | por ambiente          |
| ML_SELLER_ID          | vendedor esperado       | ID confirmado         |
| CRON_SECRET           | proteção do agendamento | segredo, por ambiente |

## Operação e recuperação

Monitorar horário do último sync e código de erro no painel. Fazer backups PostgreSQL conforme o provedor e preservar a chave de criptografia em armazenamento seguro. Para chave perdida ou troca de credenciais OAuth, reconectar a conta e gerar nova sincronização. Alterar ADMIN_PASSWORD ou SESSION_SECRET revoga sessões existentes. Rollback da aplicação deve manter compatibilidade com a migração e não restaurar refresh tokens antigos de backups: em recuperação, reautorizar.
