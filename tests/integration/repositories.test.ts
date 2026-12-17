import { readFile, readdir } from 'node:fs/promises';
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { database } from '@/lib/db/client';
import { integrationRepository as repo } from '@/lib/db/integration.repository';
import { catalogRepository } from '@/lib/db/catalog.repository';
import { rawItem } from '../fixtures/item';
import { mapItem } from '@/lib/mercadolivre/adapter';
import { demoProducts } from '@/lib/catalog/demo';
import { productRepository } from '@/lib/db/product.repository';
import type { ManualProductInput } from '@/lib/catalog/manual';
const tucano = 'camiseta-fab-embraer-emb-312-tucano';
async function migrate() {
  for (const file of (await readdir('migrations')).sort())
    await database().unsafe(await readFile(`migrations/${file}`, 'utf8'));
}
beforeAll(async () => {
  const target = new URL(process.env.DATABASE_TEST_URL ?? 'http://invalid');
  if (target.hostname !== '127.0.0.1' || target.pathname !== '/bunkerpop_test')
    throw new Error('Use a disposable local bunkerpop_test database.');
  vi.stubEnv('DATABASE_URL', target.href);
  await migrate();
  await database().unsafe(
    'TRUNCATE integration, catalog_snapshot, product_overrides, operation_lease, login_rate_limit',
  );
});
afterAll(async () => {
  if (process.env.DATABASE_URL) await database().end();
  vi.unstubAllEnvs();
});
describe('PostgreSQL repositories', () => {
  it('keeps complete snapshots and local overrides across updates', async () => {
    await repo.withLease(async (owner) => {
      await catalogRepository.replace(
        { products: demoProducts, syncedAt: '2026-12-15T12:00:00Z' },
        owner,
      );
      await catalogRepository.curate('demo-01', true, true, 'autorais');
      expect((await catalogRepository.read()).products[0]).toMatchObject({
        featured: true,
        hidden: true,
        categories: ['autorais'],
      });
      await catalogRepository.replace(
        { products: [demoProducts[0]], syncedAt: '2026-12-15T12:30:00Z' },
        owner,
      );
      expect((await catalogRepository.read()).products).toHaveLength(1);
      expect((await catalogRepository.read()).products[0].hidden).toBe(true);
    });
  });
  it('serializes operations across callers and releases the lease after errors', async () => {
    let unblock!: () => void;
    let entered!: () => void;
    const started = new Promise<void>((resolve) => {
      entered = resolve;
    });
    const pending = new Promise<void>((resolve) => {
      unblock = resolve;
    });
    const first = repo.withLease(async () => {
      entered();
      await pending;
      return 'done';
    });
    await started;
    await expect(repo.withLease(async () => 'unexpected')).rejects.toThrow(
      'integration_busy',
    );
    unblock();
    expect(await first).toBe('done');
    await expect(
      repo.withLease(async () => {
        throw new Error('test-failure');
      }),
    ).rejects.toThrow('test-failure');
    expect(await repo.withLease(async () => 'released')).toBe('released');
  });
  it('persists refresh markers and prevents changing the bound seller', async () => {
    await repo.withLease(async (owner) => {
      await repo.save(
        '10',
        'encrypted-test-value',
        new Date(Date.now() + 10000),
        owner,
      );
      await repo.markRefreshPending(owner);
      expect((await repo.connection())?.requires_reauth).toBe(true);
      await repo.save(
        '10',
        'rotated-test-value',
        new Date(Date.now() + 10000),
        owner,
      );
      expect((await repo.connection())?.requires_reauth).toBe(false);
      await expect(
        repo.save('20', 'other-test-value', new Date(), owner),
      ).rejects.toThrow('seller_mismatch');
      expect((await repo.connection())?.seller_id).toBe('10');
      expect((await repo.connection())?.encrypted_tokens).toBe(
        'rotated-test-value',
      );
    });
  });
  it('rejects writes from an expired lease after another process takes over', async () => {
    const sql = database();
    await repo.withLease(async (owner) => {
      await sql`UPDATE operation_lease SET expires_at = now() - interval '1 second' WHERE owner = ${owner}`;
      await repo.withLease(async (newOwner) => {
        await expect(repo.markRefreshPending(owner)).rejects.toThrow(
          'integration_busy',
        );
        await expect(
          catalogRepository.replace({ products: [], syncedAt: null }, owner),
        ).rejects.toThrow('integration_busy');
        await repo.save('10', 'new-owner-value', new Date(), newOwner);
      });
    });
    expect((await repo.connection())?.encrypted_tokens).toBe('new-owner-value');
  });
  it('enforces a durable login attempt limit', async () => {
    const answers = [];
    for (let i = 0; i < 9; i++) answers.push(await repo.allowLogin());
    expect(answers.slice(0, 8)).toEqual(Array(8).fill(true));
    expect(answers[8]).toBe(false);
  });
});
describe('Manual products repository', () => {
  const shirt: ManualProductInput = {
    slug: 'camiseta-integracao',
    name: 'Camiseta de integração',
    description: 'Teste.',
    price: 89.9,
    categories: ['geek'],
    variants: [{ size: 'P', color: 'Preto' }],
    sections: [{ title: 'Cuidados', items: ['Lave pelo avesso.'] }],
    measurements: [
      { size: 'P', chest: 50.5, length: 65, shoulders: 44, sleeve: 17 },
    ],
    photos: [
      { url: '/colecao/camiseta-integracao/frente.webp', alt: 'Frente' },
    ],
    featured: false,
    hidden: false,
    reference: null,
  };
  it('seeds the first product once and keeps it when migrations run again', async () => {
    await database()`DELETE FROM manual_products WHERE slug <> ${tucano}`;
    await migrate();
    await migrate();
    const products = await productRepository.list();
    expect(products.filter((p) => p.slug === tucano)).toHaveLength(1);
    expect(products.find((p) => p.slug === tucano)).toMatchObject({
      price: null,
      // A coluna da migração 003 começa vazia nas peças existentes.
      measurements: [],
      featured: true,
      createdAt: '2026-12-15',
      categories: ['militares'],
    });
    expect(products.find((p) => p.slug === tucano)?.photos).toHaveLength(3);
  });
  it('imports new listings once and preserves edits even after a title change', async () => {
    const product = mapItem(rawItem, 'Descrição');
    const snapshot = {
      products: [product],
      syncedAt: new Date().toISOString(),
    };
    await repo.withLease(async (owner) => {
      await catalogRepository.replace(snapshot, owner, true);
      expect((await catalogRepository.read()).manualImport).toEqual({
        created: 1,
        existing: 0,
        skipped: 0,
      });
      const imported = await productRepository.findBySlug('mlb123');
      expect(imported).toMatchObject({
        hidden: true,
        reference: product.permalink,
        photos: [{ url: product.images[0] }],
      });
      if (!imported) throw new Error('missing_import');
      const { createdAt, ...input } = imported;
      expect(createdAt).toBeTruthy();
      await productRepository.update(input.slug, {
        ...input,
        hidden: false,
        name: 'Minha peça',
        reference: null,
      });
      await catalogRepository.replace(
        { ...snapshot, products: [{ ...product, name: 'Novo título' }] },
        owner,
        true,
      );
      expect((await catalogRepository.read()).manualImport).toEqual({
        created: 0,
        existing: 1,
        skipped: 0,
      });
      expect(await productRepository.findBySlug(input.slug)).toMatchObject({
        name: 'Minha peça',
        hidden: false,
      });
      await productRepository.remove(input.slug);
    });
  });
  it('consolidates old size drafts and keeps one editable entry across syncs', async () => {
    const products = ['P', 'M', 'G', 'Gg'].map((size, i) =>
      mapItem(
        {
          ...rawItem,
          id: 'MLB' + i,
          title: 'Camiseta Onça ' + size + ' Estampa Localizada',
          permalink: 'https://produto.mercadolivre.com.br/MLB-' + i,
          variations: [],
          attributes: [{ id: 'SIZE', value_name: size }],
        },
        'Teste',
      ),
    );
    await repo.withLease(async (owner) => {
      const syncedAt = new Date().toISOString();
      for (const product of products)
        await catalogRepository.replace(
          { products: [product], syncedAt },
          owner,
          true,
        );
      const imported = async () =>
        (await productRepository.list()).filter((p) =>
          p.slug.startsWith('mlb'),
        );
      expect(await imported()).toHaveLength(4);
      for (const order of [products, [...products].reverse()]) {
        await catalogRepository.replace(
          { products: order, syncedAt },
          owner,
          true,
        );
        const rows = await imported();
        expect(rows).toHaveLength(1);
        expect(rows[0].name).toBe('Camiseta Onça Estampa Localizada');
        expect(rows[0].variants.map((v) => v.size)).toEqual([
          'P',
          'M',
          'G',
          'GG',
        ]);
      }
      await catalogRepository.replace(
        { products: products.slice(1), syncedAt },
        owner,
        true,
      );
      expect(await imported()).toHaveLength(1);
      await catalogRepository.replace({ products: [], syncedAt }, owner, true);
      expect(await imported()).toHaveLength(1);
      for (const item of products)
        await productRepository.remove(item.id.toLowerCase());
    });
  });
  it('creates, updates, rejects duplicate slugs and removes products', async () => {
    await productRepository.create(shirt);
    await expect(productRepository.create(shirt)).rejects.toThrow('slug_taken');
    expect(await productRepository.findBySlug(shirt.slug)).toMatchObject({
      ...shirt,
      createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    });
    await productRepository.update(shirt.slug, {
      ...shirt,
      slug: 'ignored-new-slug',
      price: null,
      hidden: true,
      photos: [
        { url: '/colecao/camiseta-integracao/costas.webp', alt: 'Costas' },
        shirt.photos[0],
      ],
    });
    const updated = await productRepository.findBySlug(shirt.slug);
    expect(updated).toMatchObject({ price: null, hidden: true });
    expect(updated?.photos.map((p) => p.alt)).toEqual(['Costas', 'Frente']);
    expect(await productRepository.findBySlug('ignored-new-slug')).toBeNull();
    await expect(
      productRepository.update('inexistente', shirt),
    ).rejects.toThrow('product_not_found');
    expect(await productRepository.remove(shirt.slug)).toEqual([
      '/colecao/camiseta-integracao/costas.webp',
      '/colecao/camiseta-integracao/frente.webp',
    ]);
    expect(await productRepository.remove(shirt.slug)).toBeNull();
  });
  it('moves the home photo atomically and clears it when deselected', async () => {
    const selected = { ...shirt, heroUrl: shirt.photos[0].url };
    const other = { ...selected, slug: 'outra-camiseta' };
    await productRepository.create(selected);
    await productRepository.create(other);
    expect(
      (await productRepository.findBySlug(selected.slug))?.heroUrl,
    ).toBeNull();
    await expect(productRepository.create(selected)).rejects.toThrow(
      'slug_taken',
    );
    expect((await productRepository.findBySlug(other.slug))?.heroUrl).toBe(
      other.heroUrl,
    );
    await productRepository.update(other.slug, { ...other, heroUrl: null });
    expect(
      (await productRepository.list()).filter((p) => p.heroUrl),
    ).toHaveLength(0);
  });
  it('rejects invalid data before writing', async () => {
    await expect(
      productRepository.create({ ...shirt, slug: 'invalida', photos: [] }),
    ).rejects.toThrow();
    expect(await productRepository.findBySlug('invalida')).toBeNull();
  });
});
