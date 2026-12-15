import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  buildVariants,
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
