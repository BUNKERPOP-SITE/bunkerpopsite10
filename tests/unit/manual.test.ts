import { existsSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { isManual, manualProducts, readCollection } from '@/lib/catalog/manual';
import { filterProducts, isPurchasable } from '@/lib/catalog/model';

const shirt = {
  slug: 'camiseta-teste',
  name: 'Camiseta de teste',
  createdAt: '2026-12-15',
  photos: ['frente.webp', 'costas.jpg'],
};

describe('Coleção manual', () => {
  it('mostra a ficha na vitrine sem anúncio, oferta, preço fictício ou compra', async () => {
    const products = readCollection([shirt]);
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
      const { default: ProductPage } =
        await import('@/app/produto/[slug]/page');
      const { default: Home } = await import('@/app/page');
      for (const page of [
        await Home(),
        await ProductPage({ params: Promise.resolve({ slug: shirt.slug }) }),
      ]) {
        const html = renderToStaticMarkup(page);
        expect(html).toContain(shirt.name);
        expect(html).not.toMatch(
          /Mercado Livre|R\$|Comprar|application\/ld\+json|demonstrativo|no anúncio/i,
        );
      }
    } finally {
      vi.doUnmock('@/lib/catalog/service');
    }
  });
  it('respeita o modo configurado e só passa da demo para o catálogo padrão quando há peças', () => {
    expect(isManual('', 0)).toBe(false);
    expect(isManual('', 1)).toBe(true);
    expect(isManual('manual', 0)).toBe(true);
    expect(isManual('demo', 1)).toBe(false);
    expect(isManual('live', 1)).toBe(false);
  });
  it('preserva a ordem das fotos e não cria preço, estoque, variações ou link', () => {
    const [product] = readCollection([shirt]);
    expect(product).toMatchObject({
      price: null,
      available: false,
      permalink: null,
      sizes: [],
      colors: [],
      images: [
        '/colecao/camiseta-teste/frente.webp',
        '/colecao/camiseta-teste/costas.jpg',
      ],
    });
    expect(isPurchasable(product, false)).toBe(false);
  });
  it('filtra pelas combinações informadas e mantém peças sem preço no fim das ordenações', () => {
    const items = readCollection([
      shirt,
      {
        ...shirt,
        slug: 'outra',
        price: 89.9,
        categories: ['geek'],
        variants: [
          { size: 'P', color: 'Preto' },
          { size: 'G', color: 'Roxo' },
        ],
      },
    ]);
    expect(filterProducts(items, { size: 'G', color: 'Preto' }).total).toBe(0);
    expect(
      filterProducts(items, { category: 'geek', size: 'G', color: 'Roxo' })
        .total,
    ).toBe(1);
    expect(filterProducts(items, { max: '90' }).total).toBe(1);
    expect(filterProducts(items, { min: '0' }).total).toBe(1);
    for (const sort of ['price-asc', 'price-desc'])
      expect(filterProducts(items, { sort }).items.map((p) => p.price)).toEqual(
        [89.9, null],
      );
  });
  it('rejeita slugs repetidos, links de compra e fotos fora da coleção', () => {
    expect(() => readCollection([shirt, shirt])).toThrow();
    for (const bad of [
      { permalink: 'https://mercadolivre.com.br' },
      { photos: ['../outro.png'] },
      { photos: [] },
      { price: -1 },
      { categories: ['inexistente'] },
    ])
      expect(() => readCollection([{ ...shirt, ...bad }])).toThrow();
  });
  it('verifica se cada foto cadastrada existe no site', () => {
    for (const product of manualProducts)
      for (const image of product.images)
        expect(existsSync(`public${image}`), image).toBe(true);
  });
});
