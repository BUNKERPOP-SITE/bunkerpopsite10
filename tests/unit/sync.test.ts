import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import { adminMessages } from '@/lib/admin-messages';
import { prepareImports } from '@/lib/catalog/import-listings';
import { mapItem } from '@/lib/mercadolivre/adapter';
import { rawItem } from '../fixtures/item';
const mocks = vi.hoisted(() => ({
  connection: vi.fn(),
  save: vi.fn(),
  markRefreshPending: vi.fn(),
  error: vi.fn(),
  clearError: vi.fn(),
  read: vi.fn(),
  replace: vi.fn(),
  exchange: vi.fn(),
}));
vi.mock('@/lib/db/integration.repository', () => ({
  integrationRepository: {
    ...mocks,
    withLease: (run: (owner: string) => Promise<unknown>) => run('test-owner'),
  },
}));
vi.mock('@/lib/db/catalog.repository', () => ({
  catalogRepository: { replace: mocks.replace, read: vi.fn() },
}));
vi.mock('@/lib/mercadolivre/client', async (original) => ({
  ...(await original<typeof import('@/lib/mercadolivre/client')>()),
  readResource: mocks.read,
  exchangeToken: mocks.exchange,
}));
import { getListingOptions } from '@/lib/catalog/service';
import { catalogRepository } from '@/lib/db/catalog.repository';
import { connectAccount, syncCatalog } from '@/lib/mercadolivre/service';
import { seal, unseal } from '@/lib/security/crypto';
import { IntegrationError } from '@/lib/mercadolivre/client';
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('CATALOG_MODE', 'live');
  vi.stubEnv('TOKEN_ENCRYPTION_KEY', Buffer.alloc(32, 3).toString('base64'));
  mocks.connection.mockResolvedValue({
    seller_id: '10',
    encrypted_tokens: seal(
      JSON.stringify({
        access_token: 'test-access',
        refresh_token: 'test-refresh',
        expires_in: 21600,
        user_id: 10,
      }),
    ),
    expires_at: new Date(Date.now() + 3600000),
    requires_reauth: false,
  });
});
afterEach(() => vi.unstubAllEnvs());
describe('atomic catalog synchronization', () => {
  it('publishes a complete snapshot using the current bulk contract', async () => {
    mocks.read
      .mockResolvedValueOnce({ results: ['MLB123'], scroll_id: 'cursor' })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce([
        { status_code: 200, id: 'MLB123', body: rawItem },
      ])
      .mockResolvedValueOnce({ plain_text: 'Descrição' });
    expect((await syncCatalog()).count).toBe(1);
    expect(mocks.read.mock.calls[2][0]).toBe('/items/bulk?ids=MLB123');
    expect(mocks.replace.mock.calls[0][0].products[0].id).toBe('MLB123');
  });
  it('aceita o total completo sem solicitar outra página', async () => {
    mocks.read
      .mockResolvedValueOnce({ results: ['MLB123'], paging: { total: 1 } })
      .mockResolvedValueOnce([
        { status_code: 200, id: 'MLB123', body: rawItem },
      ])
      .mockResolvedValueOnce({ plain_text: 'Teste' });
    expect((await syncCatalog()).count).toBe(1);
    expect(mocks.read.mock.calls[1][0]).toBe('/items/bulk?ids=MLB123');
  });
  it('preserva o catálogo se a paginação terminar antes do total', async () => {
    mocks.read
      .mockResolvedValueOnce({
        results: ['MLB123'],
        paging: { total: 2 },
        scroll_id: 'next',
      })
      .mockResolvedValueOnce(null);
    await expect(syncCatalog()).rejects.toThrow('incomplete_scan');
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(mocks.error).toHaveBeenCalledWith('incomplete_scan');
  });
  it.each([
    'incomplete_scan',
    'incomplete_batch',
    'invalid_batch',
    'invalid_token_response',
    'invalid_api_path',
    'api_request_failed',
  ])('explica %s no painel', (code) => {
    expect(adminMessages[code]).toBeTruthy();
  });
  it('mantém anúncios sem descrição quando a consulta retorna 404', async () => {
    mocks.read
      .mockResolvedValueOnce({ results: ['MLB123'], paging: { total: 1 } })
      .mockResolvedValueOnce([
        { status_code: 200, id: 'MLB123', body: rawItem },
      ])
      .mockRejectedValueOnce(new IntegrationError('description_missing'));
    await syncCatalog();
    expect(mocks.replace.mock.calls[0][0].products[0].description).toContain(
      'Consulte',
    );
  });
  it('preserves the previous catalog on partial bulk failures', async () => {
    mocks.read
      .mockResolvedValueOnce({ results: ['MLB123'], scroll_id: 'cursor' })
      .mockResolvedValueOnce({ results: [] })
      .mockResolvedValueOnce([{ status_code: 403, id: 'MLB123', body: {} }]);
    await expect(syncCatalog()).rejects.toThrow('incomplete_batch');
    expect(mocks.replace).not.toHaveBeenCalled();
  });
  it('removes formerly active listings when the complete scan is empty', async () => {
    mocks.read.mockResolvedValueOnce({ results: [] });
    await syncCatalog();
    expect(mocks.replace.mock.calls[0][0].products).toEqual([]);
  });
  it('rejects repeated cursors/results without publishing partial data', async () => {
    mocks.read.mockResolvedValue({ results: ['MLB123'], scroll_id: 'cursor' });
    await expect(syncCatalog()).rejects.toThrow('incomplete_scan');
    expect(mocks.replace).not.toHaveBeenCalled();
  });
  it('durably marks refresh before exchanging and persists the replacement', async () => {
    const connection = await mocks.connection();
    mocks.connection.mockResolvedValue({
      ...connection,
      expires_at: new Date(0),
    });
    mocks.exchange.mockResolvedValue({
      access_token: 'renewed-test',
      refresh_token: 'renewed-refresh',
      expires_in: 21600,
      user_id: 10,
    });
    mocks.read.mockResolvedValueOnce({ results: [] });
    await syncCatalog();
    expect(mocks.markRefreshPending.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.exchange.mock.invocationCallOrder[0],
    );
    expect(JSON.parse(unseal(mocks.save.mock.calls[0][1])).refresh_token).toBe(
      'renewed-refresh',
    );
  });
  it('does not publish or reuse a token after uncertain refresh', async () => {
    const connection = await mocks.connection();
    mocks.connection.mockResolvedValue({
      ...connection,
      expires_at: new Date(0),
    });
    mocks.exchange.mockRejectedValue(
      new IntegrationError('token_exchange_uncertain'),
    );
    await expect(syncCatalog()).rejects.toThrow('token_exchange_uncertain');
    expect(mocks.save).not.toHaveBeenCalled();
    expect(mocks.read).not.toHaveBeenCalled();
    expect(mocks.replace).not.toHaveBeenCalled();
  });
  it('requires explicit authorization after a prior interrupted refresh', async () => {
    const connection = await mocks.connection();
    mocks.connection.mockResolvedValue({
      ...connection,
      requires_reauth: true,
    });
    await expect(syncCatalog()).rejects.toThrow('authorization_required');
    expect(mocks.exchange).not.toHaveBeenCalled();
  });
});

describe('Mercado Livre no painel manual', () => {
  it('prepara cadastros ocultos, preserva vínculos e descarta links inválidos', () => {
    const item = mapItem(rawItem, 'Descrição');
    const records = [
      {
        slug: 'tucano',
        reference: 'https://www.mercadolivre.com.br/tucano/up/MLBU99',
      },
    ];
    const result = prepareImports(
      [
        item,
        item,
        {
          ...item,
          id: 'MLB456',
          permalink: 'https://produto.mercadolivre.com.br/MLB-456',
          userProductId: 'MLBU99',
        },
        { ...item, permalink: null },
      ],
      records,
    );
    expect(result).toMatchObject({
      existing: 2,
      skipped: 1,
      drafts: [
        {
          slug: 'mlb123',
          hidden: true,
          featured: false,
          price: 89.9,
          reference: item.permalink,
          photos: [{ url: item.images[0] }],
          variants: [{ size: 'M', color: 'Oliva' }],
        },
      ],
    });
    expect(
      prepareImports(
        [item],
        [
          {
            slug: 'outra',
            reference:
              'https://produto.mercadolivre.com.br/MLB-123-outra?tracking=1',
          },
        ],
      ).existing,
    ).toBe(1);
  });
  it('conecta e sincroniza usando a conta configurada', async () => {
    vi.stubEnv('CATALOG_MODE', 'manual');
    vi.stubEnv('ML_CLIENT_ID', '123');
    vi.stubEnv('ML_CLIENT_SECRET', 'test-only');
    vi.stubEnv(
      'ML_REDIRECT_URI',
      'https://example.com/api/mercadolivre/callback',
    );
    vi.stubEnv('ML_SELLER_ID', '10');
    mocks.exchange.mockResolvedValueOnce({
      access_token: 'test',
      refresh_token: 'refresh',
      expires_in: 3600,
      user_id: 10,
    });
    await connectAccount('code', 'verifier');
    expect(mocks.save).toHaveBeenCalledOnce();
    mocks.read.mockResolvedValueOnce({ results: [] });
    expect((await syncCatalog()).count).toBe(0);
    expect(mocks.replace).toHaveBeenCalledWith(
      expect.anything(),
      'test-owner',
      true,
    );
  });
  it('bloqueia outra conta e mantém a demonstração isolada', async () => {
    vi.stubEnv('CATALOG_MODE', 'manual');
    vi.stubEnv('ML_SELLER_ID', '11');
    await expect(syncCatalog()).rejects.toThrow('seller_mismatch');
    vi.stubEnv('CATALOG_MODE', 'demo');
    await expect(connectAccount('code', 'verifier')).rejects.toThrow(
      'live_mode_required',
    );
    await expect(syncCatalog()).rejects.toThrow('live_mode_required');
    expect(mocks.read).not.toHaveBeenCalled();
    expect(mocks.exchange).not.toHaveBeenCalled();
  });
  it('oferece apenas anúncios ativos com link seguro no cadastro', async () => {
    const item = mapItem(rawItem, 'Teste');
    vi.mocked(catalogRepository.read).mockResolvedValueOnce({
      syncedAt: new Date().toISOString(),
      products: [
        item,
        { ...item, status: 'paused' },
        { ...item, source: 'demo' },
        { ...item, permalink: 'https://example.com/' },
      ],
    });
    expect(await getListingOptions()).toEqual([
      {
        id: item.id,
        name: item.name,
        url: item.permalink,
        price: item.price,
        available: item.available,
      },
    ]);
  });
});

describe('Agrupamento por tamanho', () => {
  const shirt = (
    id: number,
    size: string,
    model = 'Black Raven',
    style = 'Personalizado',
  ) =>
    mapItem(
      {
        ...rawItem,
        id: 'MLB' + id,
        title: `Camiseta ${model} Preto Corvo ${size} ${style}`,
        permalink: `https://produto.mercadolivre.com.br/MLB-${id}-camiseta`,
        variations: [],
        attributes: [],
      },
      'Teste',
    );
  const items = ['G', 'Gg', 'M', 'P'].map((size, i) => shirt(i + 1, size));
  it('agrupa o título sem tamanho e mantém P-51, modelo, estampa e preço distintos', () => {
    const result = prepareImports(
      [
        ...items,
        shirt(5, 'M', 'P-51 Mustang'),
        shirt(6, 'G', 'P-51 Mustang'),
        shirt(7, 'M', 'Black Raven', 'Liso'),
        { ...shirt(8, 'G'), price: 50 },
      ],
      [],
    );
    expect(result.drafts).toHaveLength(4);
    expect(result.drafts[0].name).toBe(
      'Camiseta Black Raven Preto Corvo Personalizado',
    );
    expect(result.drafts[0].variants.map((v) => v.size)).toEqual([
      'P',
      'M',
      'G',
      'GG',
    ]);
    expect(result.drafts[1].name).toContain('P-51 Mustang');
    expect(result.grouped).toBe(4);
  });
  it('prioriza a peça manual ligada a qualquer tamanho e preserva peças editadas', () => {
    const rows = items.slice(0, 3).map((item) => ({
      slug: item.id.toLowerCase(),
      reference: item.permalink,
      name: item.name,
      draft: true,
    }));
    const result = prepareImports(items, [
      { slug: 'manual', reference: items[3].permalink },
      ...rows,
    ]);
    expect(result.drafts).toHaveLength(0);
    expect(result.updates).toHaveLength(0);
    expect(result.merged).toEqual({
      mlb1: 'manual',
      mlb2: 'manual',
      mlb3: 'manual',
      mlb4: 'manual',
    });
  });
});
