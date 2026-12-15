# Arquitetura e decisões do MVP

## Diagnóstico e stack

A pasta inicial continha apenas README e prompt, sem aplicação ou metadados Git. Optou-se por Next.js App Router para SSR, metadados e integração nativa à Vercel; React para os poucos controles interativos; TypeScript strict e Zod para contratos. CSS com tokens evita adicionar um framework de estilos e componentes para uma vitrine pequena. PostgreSQL é usado nos modos manual e real. O driver `postgres` mantém SQL em repositórios, sem ORM desnecessário. Vitest, Playwright e axe cobrem regras, navegação e acessibilidade automática.

Versões resolvidas e reproduzíveis estão em `package-lock.json`. A documentação oficial foi consultada na implementação: [Next.js](https://nextjs.org/docs/app/getting-started/installation), [Mercado Livre](https://developers.mercadolivre.com.br/pt_br/autenticacao-e-autorizacao?nocache=true) e [Vercel](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs).

## Estrutura

```text
src/app/                 páginas, metadados, actions e endpoints HTTP
src/components/          componentes de apresentação
src/lib/catalog/         modelo, filtros, demonstração e leitura do catálogo
src/lib/mercadolivre/    adapter, transporte e orquestração da integração
src/lib/db/              conexão e repositórios SQL
src/lib/security/        sessão e criptografia
src/lib/storage/         fotos da coleção manual no Vercel Blob
src/lib/images/          conversão de fotos no navegador
public/products/         ilustrações SVG locais de demonstração
migrations/              schema PostgreSQL versionado
scripts/                 migração e geração das ilustrações
tests/                   unitários, PostgreSQL e navegador
```

## Fluxo

Navegador → Server Components → serviço de catálogo → snapshot PostgreSQL → modelo interno.
OAuth/cron/admin → serviço de integração → API Mercado Livre → adapter → snapshot completo.
SQL nunca é enviado ao navegador; tokens não fazem parte do catálogo público.

Admin → actions do cadastro → validação Zod → repositório `manual_products` e Vercel Blob.

No modo manual, o serviço lê as peças do PostgreSQL. As fotos chegam reduzidas e convertidas no navegador, porque o corpo das Server Actions é limitado a 4 MB; o servidor confere a assinatura WebP ou JPEG e o tamanho antes de gravar. Fotos de peças excluídas ou removidas são apagadas do Blob. O endereço de uma peça não muda depois de criado. O link do anúncio, quando informado, vira o botão “Ver no Mercado Livre”; a compra continua no marketplace e a página não publica dados estruturados de oferta. Sem banco, a vitrine fica indisponível e não exibe a demonstração. No modo demo, o serviço lê um conjunto local separado. No modo live sem banco, a interface exibe indisponibilidade; não simula sucesso. `React.cache` deduplica leituras durante a renderização; o snapshot persistido é o cache dos dados comerciais. As páginas usam SSR dinâmico para que o limite de desatualização não dependa de revalidação eventual. Não há chamada ao Mercado Livre por visitante. CDN otimiza imagens reais permitidas e entrega assets estáticos.

O registro singleton de integração limita o MVP a um vendedor; as preferências locais são independentes do marketplace. O snapshot é substituído atomicamente apenas ao final de uma sincronização válida. Falha mantém a versão anterior. Um lease de 180 segundos serializa OAuth, refresh e sync entre instâncias. Escritas críticas verificam a propriedade e validade do lease sob bloqueio transacional da linha, impedindo escrita atrasada por um processo substituído.

Após duas horas, o site esconde preços, interrompe compra direta e oferece apenas consulta explícita ao anúncio conhecido. Anúncios ausentes do scan completo deixam a vitrine e retornam 404. Links de produto incluem o ID do anúncio para evitar colisões.

Categorias editoriais ficam na definição compartilhada e podem ser acrescentadas sem novas rotas ou schema. “Novidades” é ordenação por data de criação do anúncio, não categoria. Campos ausentes não são inventados. Tamanhos e cores são filtrados em conjunto na mesma variação disponível.

## Limites deliberados

Uma conta, 200 anúncios e 110 segundos de orçamento por sync. Painel de operador único sem recuperação de senha por e-mail. Banners, institucional e categorias novas são editados em arquivos. O painel cadastra apenas as peças da coleção manual; não há CMS geral, analytics, fila ou webhooks no MVP. Separar fornecedor, domínio e interface permite evoluir sem introduzir abstrações de pagamento agora.
