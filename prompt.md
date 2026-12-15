# Projeto BunkerPOP — Plataforma de camisetas Geek e Militares

## 1. Contexto e objetivo

Neste repositório, vamos desenvolver a **BunkerPOP**, uma plataforma comercial especializada na divulgação e venda de camisetas dos segmentos geek e militar.

Inicialmente, o site funcionará como uma vitrine digital integrada ao Mercado Livre. Não teremos vendas diretas, carrinho de compras, checkout ou processamento de pagamentos nesta primeira fase.

O cliente deverá navegar pelo catálogo, conhecer os produtos e ser direcionado ao anúncio correspondente no Mercado Livre para finalizar a compra.

A hospedagem e o deploy da aplicação serão realizados na **Vercel**.

## 2. Planejamento e definição da stack tecnológica

Atue como arquiteto de software sênior, desenvolvedor full-stack, especialista em UI/UX, SEO, segurança e e-commerce.

Antes de iniciar qualquer implementação:

- Analise completamente o repositório existente.
- Consulte a documentação oficial e atualizada das tecnologias consideradas.
- Estude quais linguagens, frameworks e bibliotecas são mais adequados ao projeto.
- Avalie desempenho, escalabilidade, segurança, manutenção e custos operacionais.
- Priorize tecnologias com suporte nativo ou excelente compatibilidade com a Vercel.
- Evite dependências desnecessárias e arquiteturas excessivamente complexas.
- Priorize soluções gratuitas ou de baixo custo na fase inicial, verificando se os planos permitem utilização comercial.

Considere, mas não adote automaticamente, as seguintes tecnologias:

- Next.js com App Router;
- TypeScript em modo strict;
- React;
- Tailwind CSS;
- Shadcn/UI;
- Zod;
- PostgreSQL;
- Supabase;
- Vercel Functions;
- Vitest;
- Playwright.

Justifique tecnicamente as escolhas e avalie se realmente existe necessidade de banco de dados nesta primeira fase.

Utilize versões estáveis, compatíveis e atualizadas.

## 3. Skills e capacitação técnica

Verifique as skills disponíveis no ambiente do Claude Code.

Caso necessário, pesquise e instale skills confiáveis relacionadas a:

- Next.js;
- React;
- TypeScript;
- Front-end e UI/UX Design;
- Tailwind CSS;
- Node.js;
- Integração com APIs REST;
- Mercado Livre API;
- Vercel;
- SEO técnico;
- Segurança de aplicações web;
- Testes automatizados;
- Acessibilidade;
- Performance web.

Priorize fontes oficiais e reconhecidas. Inspecione o conteúdo e as permissões das skills antes de instalá-las.

Utilize essas skills durante todo o desenvolvimento.

## 4. Identidade visual da BunkerPOP

Crie uma identidade visual própria, profissional, marcante e comercialmente atrativa.

**Nome da marca:** BunkerPOP

**Segmentos principais:**
- Geek;
- Militar;
- Cultura pop;
- Games;
- Estilo tático;
- Estampas autorais.

A identidade deverá combinar elementos da cultura geek com a estética militar contemporânea, sem tornar o site visualmente pesado.

A identidade visual da BunkerPOP é **preto e roxo**. Use preto como fundo principal e roxo no logotipo, nos destaques e nas ações. Branco, cinza e lilás dão contraste aos textos e detalhes.

Desenvolva uma interface premium, moderna e com personalidade.

Evite interfaces genéricas com aparência de templates ou sites produzidos automaticamente por inteligência artificial.

Priorize:

- Tipografia marcante;
- Hierarquia visual consistente;
- Fotografias de produtos em destaque;
- Microinterações discretas;
- Animações suaves;
- Excelente experiência mobile;
- Identidade visual consistente;
- Alta legibilidade;
- Conversão de visitantes em compradores.

Crie um Design System reutilizável, com tokens de cores, tipografia, espaçamentos, componentes e estados de interação.

## 5. Estrutura do site

### Página inicial

Desenvolva uma página inicial comercialmente atrativa, contendo:

- Cabeçalho com logotipo BunkerPOP;
- Menu de navegação;
- Campo de pesquisa;
- Banner principal;
- Destaque para coleção militar;
- Destaque para coleção geek;
- Novidades;
- Produtos em destaque;
- Produtos mais vendidos, quando houver dados confiáveis;
- Apresentação da marca;
- Informações sobre a compra pelo Mercado Livre;
- Redes sociais;
- Rodapé institucional.

### Catálogo de produtos

Implemente um catálogo moderno com:

- Pesquisa por nome;
- Filtro por categoria;
- Filtro por preço;
- Filtro por tamanho, quando disponível;
- Filtro por cor, quando disponível;
- Ordenação por preço;
- Ordenação por novidades;
- Paginação ou carregamento progressivo;
- Estados de carregamento;
- Estados vazios;
- Tratamento de erros;
- Layout responsivo.

### Categorias

Estruture inicialmente as seguintes categorias:

- Militar;
- Tático;
- Geek;
- Games;
- Cultura Pop;
- Caveiras;
- Estampas autorais;
- Lançamentos.

Permita a inclusão de novas categorias sem necessidade de alterações estruturais na aplicação.

### Página individual do produto

Cada produto deverá possuir uma página própria contendo:

- Nome;
- Galeria de imagens;
- Descrição;
- Preço atualizado;
- Cores disponíveis;
- Tamanhos disponíveis;
- Tabela de medidas, quando disponível;
- Informações sobre o tecido, quando disponíveis;
- Informações sobre a estampa;
- Produtos relacionados;
- Botão de compartilhamento;
- Botão destacado “Comprar no Mercado Livre”.

O botão deverá direcionar o usuário ao anúncio oficial correspondente.

Não invente informações sobre estoque, avaliações, vendas, frete ou características dos produtos.

### Páginas institucionais

Crie também:

- Sobre a BunkerPOP;
- Contato;
- Perguntas frequentes;
- Política de privacidade;
- Termos de uso;
- Política de cookies, quando aplicável;
- Página 404 personalizada.

## 6. Integração com o Mercado Livre

A integração com o Mercado Livre será uma das principais funcionalidades do projeto.

Estude a documentação oficial da API do Mercado Livre:

https://developers.mercadolivre.com.br/

Implemente uma integração segura utilizando os recursos oficialmente disponibilizados pela plataforma.

A integração deverá, conforme disponibilidade e permissões da API, permitir:

- Autenticação via OAuth 2.0;
- Renovação automática do access token;
- Identificação da conta do vendedor;
- Importação dos anúncios ativos da conta;
- Sincronização de produtos;
- Sincronização de títulos;
- Sincronização de preços;
- Sincronização de imagens;
- Sincronização de descrições;
- Sincronização de variações;
- Sincronização de estoque;
- Identificação de anúncios pausados ou encerrados;
- Recuperação do permalink oficial de cada anúncio.

Implemente uma camada de integração independente da interface visual.

Não acople diretamente os componentes do front-end às respostas da API do Mercado Livre.

Utilize adapters, services, interfaces e modelos internos devidamente tipados.

A aplicação deverá estar preparada para lidar com:

- Expiração de tokens;
- Limites de requisições;
- Indisponibilidade temporária da API;
- Falhas de autenticação;
- Respostas incompletas;
- Retentativas controladas;
- Cache;
- Atualizações concorrentes;
- Falhas de sincronização.

Avalie a utilização de webhooks e sincronizações periódicas, considerando as limitações da Vercel e da API do Mercado Livre.

Nesta primeira fase, a integração deverá ser exclusivamente de leitura dos dados comerciais, exceto pelas operações necessárias de autenticação.

**Não altere anúncios, preços, estoques ou configurações da conta do Mercado Livre.**

Não utilize scraping ou mecanismos que contornem as restrições oficiais da plataforma.

Caso as credenciais ainda não estejam disponíveis, implemente um ambiente de demonstração com dados mockados, claramente separados dos dados reais.

## 7. Painel administrativo

Avalie a necessidade de um painel administrativo simples e protegido.

Caso seja tecnicamente justificável, implemente funcionalidades para:

- Conectar a conta do Mercado Livre;
- Consultar o status da integração;
- Consultar a última sincronização;
- Executar sincronização manual;
- Selecionar produtos em destaque;
- Organizar categorias;
- Definir a visibilidade dos produtos no site;
- Gerenciar banners;
- Consultar erros de integração;
- Configurar informações institucionais;
- Configurar redes sociais.

As configurações internas da BunkerPOP não deverão alterar os anúncios no Mercado Livre.

Evite desenvolver funcionalidades administrativas desnecessárias para o MVP.

## 8. SEO e posicionamento no Google

O site deverá ser desenvolvido com foco em tráfego orgânico e descoberta de produtos.

Implemente:

- Server-Side Rendering ou Static Generation, conforme necessidade;
- Estratégias de revalidação de conteúdo;
- URLs amigáveis;
- Metadados dinâmicos;
- Títulos e descrições individuais;
- Open Graph;
- Sitemap XML;
- Robots.txt;
- Canonical URLs;
- Dados estruturados Schema.org;
- Breadcrumbs;
- Otimização de imagens;
- Compartilhamento em redes sociais;
- Indexação adequada das páginas.

Exemplos de URLs:

- /camisetas/militares
- /camisetas/geek
- /camisetas/games
- /produto/camiseta-caveira-militar

Evite conteúdo duplicado e informações estruturadas que não correspondam aos dados reais dos produtos.

## 9. Performance e experiência do usuário

Priorize a experiência mobile-first.

O site deverá funcionar corretamente em computadores, tablets e smartphones.

Estabeleça como metas:

- Lighthouse Performance acima de 90;
- Lighthouse SEO acima de 95;
- Lighthouse Accessibility acima de 95;
- Lighthouse Best Practices acima de 95;
- LCP inferior a 2,5 segundos;
- CLS inferior a 0,1;
- INP inferior a 200 ms.

Utilize essas métricas como metas de qualidade, validando os resultados em condições representativas.

Implemente otimização de imagens, lazy loading, cache, skeleton loading e redução de JavaScript desnecessário.

## 10. Analytics e conversão

Prepare a plataforma para acompanhar indicadores comerciais.

Avalie a integração com:

- Google Analytics 4;
- Google Search Console;
- Vercel Analytics;
- Vercel Speed Insights;
- Meta Pixel, futuramente.

Estruture eventos para acompanhar:

- Visualizações de produtos;
- Produtos mais acessados;
- Categorias mais acessadas;
- Pesquisas realizadas;
- Cliques no botão de compra;
- Origem dos visitantes;
- Redirecionamentos para o Mercado Livre.

Não considere um clique no Mercado Livre como uma venda efetivamente realizada.

Respeite a LGPD e os requisitos de consentimento aplicáveis.

## 11. Segurança

Implemente boas práticas de segurança desde o início.

- Nunca exponha tokens ou credenciais no front-end.
- Utilize variáveis de ambiente.
- Valide entradas e respostas externas.
- Proteja rotas administrativas.
- Implemente rate limiting quando necessário.
- Configure headers de segurança.
- Proteja a integração OAuth.
- Evite exposição de informações sensíveis em logs.
- Revise vulnerabilidades das dependências.
- Utilize o princípio do menor privilégio.
- Proteja endpoints de sincronização e webhooks.
- Não armazene dados pessoais desnecessários.

Crie um arquivo `.env.example` contendo apenas exemplos e nomes das variáveis necessárias.

Nunca versione credenciais reais.

## 12. Hospedagem e deploy na Vercel

Toda a arquitetura deverá ser compatível com a Vercel.

Considere:

- Ambientes Development, Preview e Production;
- Variáveis de ambiente;
- Deploy automático pelo Git;
- Funções serverless;
- Estratégias de cache;
- Limites de execução;
- Consumo de recursos;
- Tarefas agendadas;
- Domínio personalizado;
- HTTPS;
- Monitoramento;
- Custos operacionais.

Verifique os planos da Vercel que permitem a utilização comercial da plataforma.

Não dependa de processos persistentes em memória ou servidores que precisem permanecer continuamente em execução.

Documente o procedimento completo de publicação.

## 13. Preparação para um e-commerce próprio

Embora inicialmente não exista venda direta, a arquitetura deverá permitir a evolução futura para um e-commerce completo.

Prepare a separação de responsabilidades para futuramente suportar:

- Cadastro de clientes;
- Login;
- Carrinho de compras;
- Checkout;
- Cupons de desconto;
- PIX;
- Cartão de crédito;
- Integração com gateways de pagamento;
- Cálculo de frete;
- Gestão de estoque;
- Gestão de pedidos;
- Avaliações;
- Lista de favoritos;
- Integração com outros marketplaces.

Não implemente essas funcionalidades nesta primeira fase.

Evite overengineering. Prepare a arquitetura para evolução sem desenvolver antecipadamente funcionalidades que ainda não serão utilizadas.

## 14. Qualidade de código

Adote os seguintes princípios:

- Clean Code;
- SOLID, quando aplicável;
- Separação de responsabilidades;
- Componentização;
- Reutilização;
- Tipagem forte;
- Tratamento centralizado de erros;
- Padronização de código;
- ESLint;
- Prettier;
- Testes unitários;
- Testes de integração;
- Testes end-to-end.

Evite:

- Código duplicado;
- Componentes excessivamente grandes;
- Uso indiscriminado de `any`;
- Valores sensíveis hardcoded;
- Dependências sem justificativa;
- Abstrações prematuras;
- Complexidade desnecessária.

## 15. Documentação

Mantenha a documentação atualizada durante todo o desenvolvimento.

Crie, conforme necessidade:

- `README.md`;
- `CLAUDE.md`;
- `docs/ARCHITECTURE.md`;
- `docs/MERCADO_LIVRE.md`;
- `docs/DEPLOY.md`;
- `docs/DESIGN_SYSTEM.md`;
- `docs/SECURITY.md`;
- `docs/ROADMAP.md`;
- `docs/TESTING.md`;
- `.env.example`.

O arquivo `CLAUDE.md` deverá conter as regras permanentes do projeto, decisões arquiteturais, padrões de desenvolvimento e restrições comerciais.

## 16. Etapas de execução

Organize o desenvolvimento nas seguintes fases:

**Fase 1 — Pesquisa e arquitetura**
- Análise do repositório;
- Pesquisa tecnológica;
- Definição da stack;
- Estimativa de custos;
- Análise da API do Mercado Livre;
- Planejamento do MVP.

**Fase 2 — Fundação do projeto**
- Configuração do ambiente;
- Estrutura de pastas;
- Design System;
- Configuração de qualidade de código;
- Configuração dos testes.

**Fase 3 — Interface comercial**
- Página inicial;
- Catálogo;
- Categorias;
- Página de produto;
- Páginas institucionais;
- Responsividade.

**Fase 4 — Integração**
- Autenticação Mercado Livre;
- Importação de produtos;
- Sincronização;
- Cache;
- Tratamento de falhas.

**Fase 5 — Administração**
- Configurações internas;
- Gestão da vitrine;
- Monitoramento da integração.

**Fase 6 — Otimização e publicação**
- SEO;
- Analytics;
- Segurança;
- Testes;
- Performance;
- Deploy na Vercel.

## 17. Critérios de aceite

O MVP será considerado concluído quando:

- O site possuir identidade visual própria da BunkerPOP.
- A interface estiver responsiva.
- O catálogo estiver funcional.
- Os produtos possuírem páginas individuais.
- A integração com o Mercado Livre estiver implementada e testada, quando houver credenciais disponíveis.
- Os botões de compra direcionarem aos anúncios corretos.
- Os preços e disponibilidades refletirem os dados sincronizados.
- Não houver exposição de credenciais.
- Os testes automatizados essenciais estiverem passando.
- O build de produção estiver funcionando.
- A aplicação estiver preparada para publicação na Vercel.
- A documentação estiver atualizada.

## 18. Instruções finais para execução

Não comece a implementar imediatamente.

Primeiramente, apresente um relatório contendo:

1. Diagnóstico do repositório.
2. Stack tecnológica recomendada e justificativas.
3. Arquitetura proposta.
4. Estrutura de pastas.
5. Estratégia de integração com o Mercado Livre.
6. Necessidade ou não de banco de dados.
7. Estimativa de custos mensais.
8. Limitações e riscos técnicos.
9. Proposta de identidade visual.
10. Roadmap de implementação.
11. Melhorias e funcionalidades que considere relevantes.

Aguarde minha aprovação antes de iniciar a implementação.

Após a aprovação, execute o desenvolvimento por etapas, valide cada funcionalidade e mantenha a documentação atualizada.

O objetivo é construir uma plataforma comercial profissional, rápida, segura, sustentável e preparada para o crescimento da marca BunkerPOP.

## 19. Decisões adotadas para o MVP após aprovação

A implementação foi autorizada pelo responsável nesta conversa após a análise do prompt. Estas decisões delimitam a primeira entrega e prevalecem sobre itens opcionais anteriores:

- Next.js App Router, React, TypeScript strict, Zod e CSS próprio; versões reproduzíveis no lockfile.
- Demonstração local sem banco e sem credenciais, identificada, sem compra e sem indexação. Dados reais nunca recebem fallback fictício.
- Produção integrada usa PostgreSQL para tokens criptografados, estado e catálogo. Uma conta e até 200 anúncios por sincronização completa, limitada por orçamento de tempo.
- Sync programado a cada 30 minutos e manual no painel. Após duas horas sem sucesso, ocultar preços e suspender compra direta; permitir consulta explícita ao anúncio oficial conhecido.
- Painel mínimo: senha de operador único, conexão OAuth, estado, sync manual, categoria, destaque e visibilidade. Banners e conteúdo institucional ficam em arquivos.
- Categorias são editoriais. Novidades é ordenação pela data do anúncio. Tamanho e cor devem corresponder à mesma variação disponível.
- Vercel comercial exige plano compatível; incluir banco, domínio e consumo no orçamento. Custos documentados com fontes e ressalvas de consumo.
- Sem analytics ou pixels ativos. Implementá-los somente com definição de privacidade, eventos e consentimento aplicáveis.
- Separar aceite de demonstração de aceite de produção: OAuth e dados reais dependem de credenciais e validação com a conta; performance depende de medição no ambiente publicado.
- Não publicar informações comerciais, contato, disponibilidade, características ou avaliações inventadas. Revisar institucional e direitos de imagens antes do lançamento.
- Regras permanentes compartilhadas em AGENTS.md; não exigir instalação de skills específicas de outro agente.
