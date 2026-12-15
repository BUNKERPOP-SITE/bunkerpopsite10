# Testes

`npm test` executa as regras da coleção manual (valor, variações, fotos, formulário e actions do cadastro com banco e Blob simulados), filtros, combinações de variações, compra condicionada, validação de URLs, adapter, criptografia, sessões, transporte e sincronização com API simulada. O refresh de uso único nunca é reenviado automaticamente. Falha parcial não substitui snapshot.

`npm run test:e2e` usa build de produção, inicia servidor próprio e executa cenários desktop e mobile no Chromium. Cobre home, filtros por URL, limpeza da busca, categoria, produto, indisponibilidade de compra fictícia, 404, proteção administrativa, cron e noindex. Inclui axe na home e produto. Screenshots ficam em test-results, ignorados pelo Git.

## PostgreSQL real em banco descartável

Não usar banco compartilhado ou de produção: a suíte trunca as tabelas do banco de teste. Exige host 127.0.0.1 e nome bunkerpop_test.

```powershell
docker run --detach --rm --name bunkerpop-test -e POSTGRES_DB=bunkerpop_test -e POSTGRES_PASSWORD=local-test-only -p 127.0.0.1:55432:5432 postgres:17-alpine
$env:DATABASE_TEST_URL='postgres://postgres:local-test-only@127.0.0.1:55432/bunkerpop_test'
npm run test:integration
docker stop bunkerpop-test
```

Aguardar o PostgreSQL aceitar conexões antes de rodar. A suíte aplica todas as migrações, testa o cadastro de produtos e a peça inicial da migração, armazenamento JSONB, curadoria, restrição do vendedor, marcador de refresh, rate limit, concorrência e rejeição de escritas por lease substituído.

Com o mesmo banco descartável configurado e as migrações aplicadas (a suíte de repositórios faz isso), executar `npm run test:admin`. Ela sobe dois servidores: demo (porta 3002) para login inválido/válido, cookies protegidos, sync bloqueado e logout; manual (porta 3003) para proteção do cadastro, erros do formulário, envio de foto sem Blob configurado e valor publicado sem compra. Roda em desktop/mobile. A suíte de repositórios esgota o limite de tentativas de login; antes do `test:admin`, zerar o contador com `docker exec bunkerpop-test psql -U postgres -d bunkerpop_test -c "TRUNCATE login_rate_limit"`. O envio real ao Vercel Blob é validado manualmente em Preview, com token próprio do ambiente. As credenciais desta suíte são fictícias e não devem ser usadas em implantação.

## Aceitação adicional

Testar com vendedor real, credenciais próprias, imagens e variações reais antes de declarar a integração aprovada. Não há credenciais no repositório. Validar HTTPS e cookies no domínio definitivo; teste local HTTP deve usar `npm run dev` para sessão administrativa, pois cookies de produção são Secure.

As metas do prompt para Lighthouse e Core Web Vitals continuam metas. Medir home, catálogo e produto com dados reais no deploy, em configuração mobile e sem extensões, repetindo três vezes. Lighthouse é avaliação de laboratório; INP em campo depende de tráfego e instrumentação futura. Não presumir metas atingidas a partir de build, axe ou testes funcionais. Testar teclado, leitor de tela e Safari/Firefox manualmente; o MVP automatiza Chromium.
