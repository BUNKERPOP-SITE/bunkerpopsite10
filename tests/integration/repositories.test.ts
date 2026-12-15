import { readFile } from 'node:fs/promises';
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { database } from '@/lib/db/client';
import { integrationRepository as repo } from '@/lib/db/integration.repository';
import { catalogRepository } from '@/lib/db/catalog.repository';
import { demoProducts } from '@/lib/catalog/demo';
beforeAll(async () => {
  const target = new URL(process.env.DATABASE_TEST_URL ?? 'http://invalid');
  if (target.hostname !== '127.0.0.1' || target.pathname !== '/bunkerpop_test')
    throw new Error('Use a disposable local bunkerpop_test database.');
  vi.stubEnv('DATABASE_URL', target.href);
  await database().unsafe(await readFile('migrations/001_initial.sql', 'utf8'));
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
