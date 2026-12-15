# Design System

As cores da BunkerPOP são **preto e roxo**. Logotipo tipográfico próprio com monograma B e estrela geométrica. O conceito aproxima cultura geek e visual militar sem usar marcas licenciadas.

Em `src/app/globals.css`, o preto (`--base`, #09090c) é a base da vitrine e do painel. O roxo (`--purple`, #7625e6) destaca ações com texto branco. O roxo claro (`--accent`, #b585ff) destaca a marca, os títulos e o foco do teclado. Os painéis usam #19171f e os textos usam #faf9ff ou #c1bbcf. Tipografia usa fontes locais do sistema, títulos grandes e compactos, e monoespaçada para legendas de coleção. Sem dependência de fontes externas.

Container máximo de 1376 px; margens fluidas; catálogo de duas colunas no celular; navegação por links e filtros GET sem dependência de JavaScript. Componentes: Brand, ProductCard, CatalogView, Gallery, ShareButton, Header e Footer. Estados: foco visível, hover discreto, indisponível, vazio, erro, skeleton e aviso de demonstração.

Ilustrações SVG autorais são geradas por `node scripts/generate-assets.mjs` e identificadas como conceitos. Não são imagens oficiais de camisetas à venda. Ao conectar a conta real, imagens vêm do domínio permitido do Mercado Livre. Textos, cores e estampas devem ser aprovados pelo responsável da marca antes de lançamento comercial.

Respeita preferência de movimento reduzido, contraste dos textos, landmarks, rótulos e navegação por teclado. Testes axe são automatizados; não substituem avaliação humana com tecnologias assistivas.
