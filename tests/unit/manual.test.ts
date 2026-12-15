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
  it('exige uma descrição por foto e aceita referência apenas como link seguro', () => {
    expect(() =>
      readCollection([{ ...shirt, photoAlts: ['Só uma descrição'] }]),
    ).toThrow();
    expect(() =>
      readCollection([{ ...shirt, reference: 'javascript:alert(1)' }]),
    ).toThrow();
    expect(() =>
      readCollection([{ ...shirt, sections: [{ title: 'Vazia', items: [] }] }]),
    ).toThrow();
    const [product] = readCollection([
      {
        ...shirt,
        photoAlts: ['Frente da camiseta', 'Costas da camiseta'],
        reference:
          'https://www.mercadolivre.com.br/camiseta-teste/up/MLBU1234567890',
      },
    ]);
    expect(product.photoAlts).toEqual([
      'Frente da camiseta',
      'Costas da camiseta',
    ]);
    expect(product).not.toHaveProperty('reference');
    expect(product.permalink).toBeNull();
  });
  it('mostra as seções da ficha e as descrições das fotos sem expor a referência', async () => {
    const products = readCollection([
      {
        ...shirt,
        photoAlts: ['Frente da camiseta preta', 'Costas lisas'],
        sections: [
          {
            title: 'Cuidados',
            items: ['Lave pelo avesso.', 'Seque à sombra.', 'Seque à sombra.'],
          },
          { title: 'Garantia do vendedor', items: ['90 dias.'] },
          { title: 'Cuidados', items: ['Não use alvejante.'] },
        ],
        reference:
          'https://www.mercadolivre.com.br/camiseta-teste/up/MLBU1234567890',
      },
    ]);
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
      const { default: ProductPage } =
        await import('@/app/produto/[slug]/page');
      const html = renderToStaticMarkup(
        await ProductPage({ params: Promise.resolve({ slug: shirt.slug }) }),
      );
      expect(html).toContain('Frente da camiseta preta');
      // Títulos e itens repetidos continuam aparecendo todas as vezes.
      expect(html.match(/<summary>Cuidados<\/summary>/g)).toHaveLength(2);
      expect(html.match(/<li>Seque à sombra.<\/li>/g)).toHaveLength(2);
      expect(html).toContain('<p>Não use alvejante.</p>');
      expect(html).toContain('<p>90 dias.</p>');
      expect(html).not.toMatch(/MLBU1234567890|Mercado Livre/i);
    } finally {
      vi.doUnmock('@/lib/catalog/service');
    }
  });
  it('verifica se cada foto cadastrada existe no site', () => {
    for (const product of manualProducts)
      for (const image of product.images)
        expect(existsSync(`public${image}`), image).toBe(true);
  });
});
