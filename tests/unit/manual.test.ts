import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  buildVariants,
  defaultMeasurements,
  measurementsSchema,
  parseMeasurement,
  isAllowedPhotoUrl,
  isManual,
  manualProductInput,
  parsePrice,
  toManualProduct,
  type ManualProductRecord,
} from '@/lib/catalog/manual';
import {
  filterProducts,
  isPurchasable,
  type CatalogProduct,
} from '@/lib/catalog/model';

const shirt: ManualProductRecord = {
  slug: 'camiseta-teste',
  name: 'Camiseta de teste',
  description: '',
  price: null,
  categories: [],
  variants: [],
  sections: [],
  measurements: [],
  photos: [
    { url: '/colecao/camiseta-teste/frente.webp', alt: 'Frente' },
    { url: '/colecao/camiseta-teste/costas.jpg', alt: 'Costas' },
  ],
  featured: false,
  hidden: false,
  reference: null,
  createdAt: '2026-12-15',
};
const record = (change: Partial<ManualProductRecord>) => ({
  ...shirt,
  ...change,
});

async function renderPages(products: CatalogProduct[], slug = shirt.slug) {
  vi.resetModules();
  vi.doMock('@/lib/catalog/service', () => ({
    getCatalog: async () => ({
      mode: 'manual',
      products,
      stale: false,
      syncedAt: null,
      unavailable: false,
    }),
  }));
  try {
    const { default: ProductPage } = await import('@/app/produto/[slug]/page');
    const { default: Home } = await import('@/app/page');
    return {
      home: renderToStaticMarkup(await Home()),
      product: renderToStaticMarkup(
        await ProductPage({ params: Promise.resolve({ slug }) }),
      ),
    };
  } finally {
    vi.doUnmock('@/lib/catalog/service');
  }
}

describe('Coleção manual na vitrine', () => {
  it('usa a foto escolhida no topo e a primeira foto no card', async () => {
    const selected = toManualProduct(record({ heroUrl: shirt.photos[1].url }));
    const other = toManualProduct(record({ slug: 'outra', featured: true }));
    const { home } = await renderPages([other, selected]);
    expect(home.match(/<div class="hero-art">.*?<img[^>]+>/s)?.[0]).toContain(
      'alt="Costas"',
    );
    expect(
      home.match(
        /<a[^>]*href="\/produto\/camiseta-teste"[^>]*><img[^>]+>/,
      )?.[0],
    ).toContain('alt="Frente"');
  });
  it('ignora a peça oculta e usa a capa do primeiro destaque ou a arte original', async () => {
    const hidden = toManualProduct(
      record({ slug: 'oculta', hidden: true, heroUrl: shirt.photos[1].url }),
    );
    for (const featured of [true, false]) {
      const { home } = await renderPages([
        hidden,
        toManualProduct(record({ featured })),
      ]);
      const hero = home.match(/<div class="hero-art">.*?<img[^>]+>/s)?.[0];
      expect(hero).toContain(featured ? 'alt="Frente"' : '/products/hero.svg');
    }
  });
  it('mostra a ficha sem anúncio, oferta, preço fictício ou compra', async () => {
    const pages = await renderPages([toManualProduct(shirt)]);
    for (const html of [pages.home, pages.product]) {
      expect(html).toContain(shirt.name);
      expect(html).not.toMatch(
        /Mercado Livre|R\$|Comprar|application\/ld\+json|demonstrativo|no anúncio/i,
      );
    }
  });
  it('mostra o valor informado, ainda sem compra, link ou dados estruturados de oferta', async () => {
    const pages = await renderPages([toManualProduct(record({ price: 89.9 }))]);
    for (const html of [pages.home, pages.product]) {
      expect(html).toMatch(/R\$\s89,90/);
      expect(html).not.toMatch(
        /Mercado Livre|Comprar|application\/ld\+json|no anúncio/i,
      );
    }
  });
  it('mostra as seções, as descrições das fotos e o botão para o anúncio, sem compra no site', async () => {
    const { product: html } = await renderPages([
      toManualProduct(
        record({
          photos: [
            {
              url: '/colecao/camiseta-teste/frente.webp',
              alt: 'Frente da camiseta preta',
            },
            { url: '/colecao/camiseta-teste/costas.jpg', alt: 'Costas lisas' },
          ],
          sections: [
            {
              title: 'Cuidados',
              items: [
                'Lave pelo avesso.',
                'Seque à sombra.',
                'Seque à sombra.',
              ],
            },
            { title: 'Garantia do vendedor', items: ['90 dias.'] },
            { title: 'Cuidados', items: ['Não use alvejante.'] },
          ],
          reference:
            'https://www.mercadolivre.com.br/camiseta-teste/up/MLBU1234567890',
        }),
      ),
    ]);
    expect(html).toContain('Frente da camiseta preta');
    // Títulos e itens repetidos continuam aparecendo todas as vezes.
    expect(html.match(/<summary>Cuidados<\/summary>/g)).toHaveLength(2);
    expect(html.match(/<li>Seque à sombra.<\/li>/g)).toHaveLength(2);
    expect(html).toContain('<p>Não use alvejante.</p>');
    expect(html).toContain('<p>90 dias.</p>');
    const button = html.match(/<a[^>]*>Ver no Mercado Livre/)?.[0] ?? '';
    expect(button).toContain(
      'href="https://www.mercadolivre.com.br/camiseta-teste/up/MLBU1234567890"',
    );
    expect(button).toContain('target="_blank"');
    expect(button).toContain('rel="noopener noreferrer"');
    expect(html).toContain('Este site não recebe pedidos.');
    expect(html).not.toMatch(/Comprar|application\/ld\+json/i);
  });
});

describe('Tabela de medidas', () => {
  it('mostra a tabela na página da peça, do menor ao maior tamanho', async () => {
    const { product: html } = await renderPages([
      toManualProduct(
        record({
          measurements: [
            { size: 'G', chest: 56, length: 70, shoulders: 48, sleeve: 19 },
            { size: 'P', chest: 50.5, length: 65, shoulders: 44, sleeve: 17 },
          ],
        }),
      ),
    ]);
    expect(html).toContain('<summary>Tabela de medidas</summary>');
    expect(html).toContain('podem variar conforme o');
    expect(html).toContain('<th scope="col">Largura do peito</th>');
    expect(html).toContain('<th scope="col">Comprimento da manga</th>');
    expect(html).toContain(
      '<th scope="row">P</th><td>50,5</td><td>65</td><td>44</td><td>17</td>',
    );
    expect(html.indexOf('scope="row">P<')).toBeLessThan(
      html.indexOf('scope="row">G<'),
    );
    // Sem outros blocos na ficha, a tabela já aparece aberta.
    expect(html).toContain('<details open=""><summary>Tabela de medidas');
  });
  it('não mostra tabela quando a peça não tem medidas', async () => {
    const { product: html } = await renderPages([toManualProduct(shirt)]);
    expect(html).not.toContain('Tabela de medidas');
  });
  it('usa como padrão a tabela publicada nos anúncios', () => {
    expect(measurementsSchema.parse(defaultMeasurements)).toEqual([
      { size: 'P', chest: 50, length: 65, shoulders: 44, sleeve: 17 },
      { size: 'M', chest: 52, length: 68, shoulders: 46, sleeve: 18 },
      { size: 'G', chest: 56, length: 70, shoulders: 48, sleeve: 19 },
      { size: 'GG', chest: 58, length: 72, shoulders: 50, sleeve: 20 },
    ]);
  });
  it('rejeita tamanho repetido, desconhecido e medidas fora da faixa', () => {
    const row = { size: 'P', chest: 50, length: 65, shoulders: 44, sleeve: 17 };
    for (const bad of [
      [row, row],
      [{ ...row, size: 'XXXL' }],
      [{ ...row, chest: 0 }],
      [{ ...row, sleeve: 301 }],
      [{ ...row, length: undefined }],
    ])
      expect(
        measurementsSchema.safeParse(bad).success,
        JSON.stringify(bad),
      ).toBe(false);
  });
  it('converte a medida digitada em centímetros', () => {
    expect(parseMeasurement('50')).toBe(50);
    expect(parseMeasurement('50,5')).toBe(50.5);
    expect(parseMeasurement(' 50.5 ')).toBe(50.5);
    for (const bad of ['', '0', '-1', '50,55', 'cinquenta', '1000', '301'])
      expect(parseMeasurement(bad), bad).toBeUndefined();
  });
});

describe('Regras da coleção manual', () => {
  it('ativa o modo manual somente quando configurado', () => {
    expect(isManual('manual')).toBe(true);
    for (const mode of ['', undefined, 'demo', 'live'])
      expect(isManual(mode)).toBe(false);
  });
  it('preserva a ordem das fotos e não cria preço, estoque, variações ou link', () => {
    const product = toManualProduct(shirt);
    expect(product).toMatchObject({
      id: 'manual-camiseta-teste',
      price: null,
      available: false,
      permalink: null,
      sizes: [],
      colors: [],
      images: [
        '/colecao/camiseta-teste/frente.webp',
        '/colecao/camiseta-teste/costas.jpg',
      ],
      photoAlts: ['Frente', 'Costas'],
    });
    expect(product).not.toHaveProperty('reference');
    expect(isPurchasable(product, false)).toBe(false);
    const listing = toManualProduct(
      record({
        reference:
          'https://produto.mercadolivre.com.br/MLB-123-camiseta-teste-_JM',
      }),
    );
    expect(listing.permalink).toBe(
      'https://produto.mercadolivre.com.br/MLB-123-camiseta-teste-_JM',
    );
    // O link só leva ao anúncio: a peça continua sem compra no site.
    expect(isPurchasable(listing, false)).toBe(false);
  });
  it('filtra pelas combinações informadas e mantém peças sem preço no fim das ordenações', () => {
    const items = [
      toManualProduct(shirt),
      toManualProduct(
        record({
          slug: 'outra',
          price: 89.9,
          categories: ['geek'],
          variants: buildVariants(['P', 'G'], ['Preto']),
        }),
      ),
    ];
    expect(filterProducts(items, { size: 'G', color: 'Roxo' }).total).toBe(0);
    expect(
      filterProducts(items, { category: 'geek', size: 'G', color: 'Preto' })
        .total,
    ).toBe(1);
    expect(filterProducts(items, { max: '90' }).total).toBe(1);
    expect(filterProducts(items, { min: '0' }).total).toBe(1);
    for (const sort of ['price-asc', 'price-desc'])
      expect(filterProducts(items, { sort }).items.map((p) => p.price)).toEqual(
        [89.9, null],
      );
  });
  it('monta todas as combinações de tamanho e cor marcados', () => {
    expect(buildVariants([], [])).toEqual([]);
    expect(buildVariants(['P'], [])).toEqual([{ size: 'P' }]);
    expect(buildVariants([], ['Preto'])).toEqual([{ color: 'Preto' }]);
    expect(buildVariants(['P', 'M'], ['Preto', 'Branco'])).toEqual([
      { size: 'P', color: 'Preto' },
      { size: 'P', color: 'Branco' },
      { size: 'M', color: 'Preto' },
      { size: 'M', color: 'Branco' },
    ]);
  });
  it('converte o valor digitado no formato brasileiro', () => {
    expect(parsePrice('89,90')).toBe(89.9);
    expect(parsePrice('89,9')).toBe(89.9);
    expect(parsePrice('R$ 1.234,56')).toBe(1234.56);
    expect(parsePrice('1.234')).toBe(1234);
    expect(parsePrice('89.90')).toBe(89.9);
    expect(parsePrice('120')).toBe(120);
    expect(parsePrice('')).toBeNull();
    expect(parsePrice('  ')).toBeNull();
    for (const bad of ['0', '0,00', '-5', 'abc', '89,999', '1,234.56'])
      expect(parsePrice(bad), bad).toBeUndefined();
  });
  it('aceita fotos do repositório ou do Vercel Blob e recusa outros endereços', () => {
    expect(isAllowedPhotoUrl('/colecao/camiseta-teste/frente.webp')).toBe(true);
    expect(
      isAllowedPhotoUrl(
        'https://abc123.public.blob.vercel-storage.com/colecao/x/foto-k2j3.webp',
      ),
    ).toBe(true);
    for (const bad of [
      '/colecao/../segredo.webp',
      '/outra/pasta/foto.webp',
      'http://abc123.public.blob.vercel-storage.com/foto.webp',
      'https://evil.example.com/foto.webp',
      'https://abc.public.blob.vercel-storage.com.evil.com/foto.webp',
      'https://user:pass@abc.public.blob.vercel-storage.com/foto.webp',
      'javascript:alert(1)',
    ])
      expect(isAllowedPhotoUrl(bad), bad).toBe(false);
  });
  it('rejeita cadastros inválidos antes de gravar', () => {
    const input = manualProductInput.parse(
      Object.fromEntries(
        Object.entries(shirt).filter(([key]) => key !== 'createdAt'),
      ),
    );
    expect(manualProductInput.parse(input)).toMatchObject({ price: null });
    for (const bad of [
      { slug: 'Com Espaço' },
      { name: ' ' },
      { photos: [] },
      { photos: [{ url: '../outro.png', alt: 'x' }] },
      { photos: [{ url: '/colecao/a/b.webp', alt: '' }] },
      { price: -1 },
      { price: 0 },
      { categories: ['inexistente'] },
      { sections: [{ title: 'Vazia', items: [] }] },
      { reference: 'javascript:alert(1)' },
      { reference: 'https://example.com/anuncio' },
      { permalink: 'https://mercadolivre.com.br' },
    ])
      expect(
        manualProductInput.safeParse({ ...input, ...bad }).success,
        JSON.stringify(bad),
      ).toBe(false);
  });
  it('mantém no repositório as fotos da primeira peça cadastrada pela migração', () => {
    const seed = readFileSync('migrations/002_manual_products.sql', 'utf8');
    const photos = seed.match(/\/colecao\/[a-z0-9-]+\/[a-z0-9_-]+\.webp/g);
    expect(photos).toHaveLength(3);
    for (const photo of photos ?? [])
      expect(existsSync(`public${photo}`), photo).toBe(true);
  });
});
