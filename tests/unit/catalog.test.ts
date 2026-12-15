import { describe, expect, it } from 'vitest';
import { demoProducts } from '@/lib/catalog/demo';
import {
  filterProducts,
  isPurchasable,
  safePermalink,
  slugify,
} from '@/lib/catalog/model';
describe('catalog', () => {
  it('searches without accents and respects categories', () => {
    expect(
      filterProducts(demoProducts, { q: 'operacao' }).items.map((p) => p.id),
    ).toEqual(['demo-01']);
    expect(filterProducts(demoProducts, { category: 'militares' }).total).toBe(
      2,
    );
  });
  it('combines price, size, color and ordering', () => {
    const result = filterProducts(demoProducts, {
      min: '80',
      max: '90',
      size: 'G',
      color: 'Preto',
      sort: 'price-asc',
    });
    expect(result.items.map((p) => p.price)).toEqual([84.9, 89.9, 89.9]);
    expect(filterProducts(demoProducts, { size: 'XGG' }).total).toBe(0);
  });
  it('matches size and color on the same available variation', () => {
    const product = {
      ...demoProducts[0],
      variants: [
        { size: 'P', color: 'Preto' },
        { size: 'G', color: 'Oliva' },
      ],
    };
    expect(filterProducts([product], { size: 'G', color: 'Preto' }).total).toBe(
      0,
    );
    expect(filterProducts([product], { size: 'G', color: 'Oliva' }).total).toBe(
      1,
    );
  });
  it('ignores invalid prices, excludes hidden and paused entries, clamps pages', () => {
    expect(
      filterProducts(demoProducts, { min: 'oops', max: '', page: '-2' }, 3)
        .items,
    ).toHaveLength(3);
    expect(filterProducts(demoProducts, { page: '999' }, 3).page).toBe(3);
    expect(
      filterProducts(
        [
          { ...demoProducts[0], hidden: true },
          { ...demoProducts[1], status: 'paused' },
        ],
        {},
      ).total,
    ).toBe(0);
  });
  it('does not mutate the catalog when sorting', () => {
    const ids = demoProducts.map((p) => p.id);
    filterProducts(demoProducts, { sort: 'price-desc' });
    expect(demoProducts.map((p) => p.id)).toEqual(ids);
  });
  it('only enables real, fresh and available official purchases', () => {
    const real = {
      ...demoProducts[0],
      source: 'mercadolivre' as const,
      available: true,
      permalink: 'https://produto.mercadolivre.com.br/MLB-123',
    };
    expect(isPurchasable(real, false)).toBe(true);
    expect(isPurchasable(real, true)).toBe(false);
    expect(isPurchasable(demoProducts[0], false)).toBe(false);
    expect(isPurchasable({ ...real, available: false }, false)).toBe(false);
    expect(isPurchasable({ ...real, status: 'paused' }, false)).toBe(false);
  });
  it.each([
    'javascript:alert(1)',
    'https://mercadolivre.com.br.evil.test/a',
    'https://evil.test/mercadolivre.com.br',
    'http://produto.mercadolivre.com.br/x',
    'https://u:p@mercadolivre.com.br/x',
  ])('rejects unsafe external links: %s', (url) =>
    expect(safePermalink(url)).toBeNull(),
  );
  it('creates stable accented slugs', () =>
    expect(slugify('Camiseta Operação — Noturna!')).toBe(
      'camiseta-operacao-noturna',
    ));
});
