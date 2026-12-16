import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ManualProductRecord } from '@/lib/catalog/manual';

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  redirect: vi.fn((to: string) => {
    throw new Error(`NEXT_REDIRECT ${to}`);
  }),
  repository: {
    list: vi.fn(),
    findBySlug: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
  savePhoto: vi.fn(),
  deletePhotos: vi.fn(),
}));
vi.mock('@/lib/security/auth', () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
vi.mock('@/lib/db/product.repository', () => ({
  productRepository: mocks.repository,
}));
vi.mock('@/lib/storage/blob', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/storage/blob')>()),
  savePhoto: mocks.savePhoto,
  deletePhotos: mocks.deletePhotos,
}));

import { parseProductForm } from '@/lib/catalog/manual-form';
import { detectPhotoFormat } from '@/lib/storage/blob';
import { fitWithin } from '@/lib/images/to-webp';
import { deleteProduct, saveProduct } from '@/app/admin/produtos/actions';
import { getCatalog } from '@/lib/catalog/service';

const webp = new Uint8Array([
  ...new TextEncoder().encode('RIFF'),
  0,
  0,
  0,
  0,
  ...new TextEncoder().encode('WEBPVP8 '),
]);
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const blobUrl =
  'https://abc123.public.blob.vercel-storage.com/colecao/camiseta-nova/foto-x1.webp';

function form(
  fields: Record<string, string | string[] | object[]>,
  files: Record<string, Uint8Array<ArrayBuffer>> = {},
) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (key === 'photos' || key === 'sections' || key === 'measurements')
      data.set(key, JSON.stringify(value));
    else if (Array.isArray(value))
      for (const item of value) data.append(key, String(item));
    else data.set(key, value);
  }
  for (const [key, bytes] of Object.entries(files))
    data.append(key, new Blob([bytes]), `${key}.webp`);
  return data;
}
const valid = {
  name: 'Camiseta Nova Ação',
  slug: '',
  description: 'Descrição.',
  price: '89,90',
  categories: ['militares', 'geek'],
  sizes: ['G', 'P'],
  colors: 'Preto, Branco, Preto',
  featured: 'on',
  reference: '',
  sections: [{ title: 'Cuidados', items: ['Lave pelo avesso.'] }],
  measurements: [
    { size: 'G', chest: '56', length: '70', shoulders: '48', sleeve: '19' },
    { size: 'P', chest: '50,5', length: '65', shoulders: '44', sleeve: '17' },
  ],
  photos: [{ kind: 'new', file: 'file-0', alt: 'Frente da camiseta' }],
};
const existing: ManualProductRecord = {
  slug: 'camiseta-nova-acao',
  name: 'Camiseta Nova Ação',
  description: '',
  price: null,
  categories: [],
  variants: [],
  sections: [],
  measurements: [],
  photos: [
    { url: blobUrl, alt: 'Frente' },
    { url: `${blobUrl}?2`, alt: 'Costas' },
  ],
  featured: false,
  hidden: false,
  reference: null,
  createdAt: '2026-12-15',
};

beforeEach(() => {
  vi.stubEnv('CATALOG_MODE', 'manual');
  mocks.requireAdmin.mockResolvedValue(undefined);
  mocks.repository.findBySlug.mockResolvedValue(null);
  mocks.repository.create.mockResolvedValue(undefined);
  mocks.repository.update.mockResolvedValue(undefined);
  mocks.savePhoto.mockResolvedValue(blobUrl);
  mocks.deletePhotos.mockResolvedValue(undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('Formulário de produto', () => {
  it('gera o endereço pelo nome, converte o valor e monta as variações', () => {
    const result = parseProductForm(form(valid));
    expect(result).toEqual({
      ok: true,
      data: {
        name: 'Camiseta Nova Ação',
        slug: 'camiseta-nova-acao',
        description: 'Descrição.',
        price: 89.9,
        categories: ['militares', 'geek'],
        variants: [
          { size: 'P', color: 'Preto' },
          { size: 'P', color: 'Branco' },
          { size: 'G', color: 'Preto' },
          { size: 'G', color: 'Branco' },
        ],
        sections: [{ title: 'Cuidados', items: ['Lave pelo avesso.'] }],
        measurements: [
          { size: 'G', chest: 56, length: 70, shoulders: 48, sleeve: 19 },
          { size: 'P', chest: 50.5, length: 65, shoulders: 44, sleeve: 17 },
        ],
        photos: [{ kind: 'new', file: 'file-0', alt: 'Frente da camiseta' }],
        featured: true,
        hidden: false,
        reference: null,
      },
    });
  });
  it('avisa quando um tamanho aparece duas vezes na tabela', () => {
    const row = {
      size: 'P',
      chest: '50',
      length: '65',
      shoulders: '44',
      sleeve: '17',
    };
    const result = parseProductForm(
      form({ ...valid, measurements: [row, row] }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(result.errors.measurements).toBe(
        'Cada tamanho aparece uma vez na tabela.',
      );
  });
  it('aceita peça sem tabela de medidas', () => {
    const result = parseProductForm(form({ ...valid, measurements: [] }));
    expect(result.ok && result.data.measurements).toEqual([]);
  });
  it('aceita peça sem valor', () => {
    const result = parseProductForm(form({ ...valid, price: '' }));
    expect(result.ok && result.data.price).toBeNull();
  });
  it.each([
    [{ name: '' }, 'name'],
    [{ price: '0' }, 'price'],
    [{ price: 'noventa' }, 'price'],
    [{ photos: [] }, 'photos'],
    [
      {
        photos: [0, 1].map((i) => ({
          kind: 'new',
          file: `file-${i}`,
          alt: 'Foto',
          hero: true,
        })),
      },
      'photos',
    ],
    [{ photos: [{ kind: 'new', file: 'file-0', alt: ' ' }] }, 'photos'],
    [{ photos: [{ kind: 'new', file: '../x', alt: 'Frente' }] }, 'photos'],
    [{ slug: 'Com Espaço' }, 'slug'],
    [{ slug: 'novo' }, 'slug'],
    [{ categories: ['inexistente'] }, 'categories'],
    [{ sizes: ['XXXL'] }, 'sizes'],
    [{ sections: [{ title: 'Sem itens', items: [] }] }, 'sections'],
    [{ reference: 'https://example.com/anuncio' }, 'reference'],
    [
      {
        measurements: [
          { size: 'P', chest: '', length: '65', shoulders: '44', sleeve: '17' },
        ],
      },
      'measurements',
    ],
    [
      {
        measurements: [
          {
            size: 'P',
            chest: '5O',
            length: '65',
            shoulders: '44',
            sleeve: '17',
          },
        ],
      },
      'measurements',
    ],
    [{ measurements: [{ size: 'XXXL' }] }, 'measurements'],
  ])('aponta o campo com problema: %j', (change, field) => {
    const result = parseProductForm(form({ ...valid, ...change }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors).toHaveProperty(field);
  });
  it('reconhece o formato pela assinatura do arquivo', () => {
    expect(detectPhotoFormat(webp)).toBe('webp');
    expect(detectPhotoFormat(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(
      'jpeg',
    );
    expect(detectPhotoFormat(png)).toBeNull();
    expect(detectPhotoFormat(new Uint8Array())).toBeNull();
  });
  it('reduz as fotos para caber no limite sem ampliar as pequenas', () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000, 1600)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });
});

describe('Actions do cadastro', () => {
  it('barra quem não está logado antes de ler o formulário ou o banco', async () => {
    mocks.requireAdmin.mockRejectedValue(
      new Error('NEXT_REDIRECT /admin/login'),
    );
    await expect(
      saveProduct({}, form(valid, { 'file-0': webp })),
    ).rejects.toThrow('/admin/login');
    await expect(
      deleteProduct(form({ slug: 'x', confirm: 'on' })),
    ).rejects.toThrow('/admin/login');
    expect(mocks.repository.findBySlug).not.toHaveBeenCalled();
    expect(mocks.repository.remove).not.toHaveBeenCalled();
    expect(mocks.savePhoto).not.toHaveBeenCalled();
  });
  it('não funciona fora do modo manual', async () => {
    vi.stubEnv('CATALOG_MODE', 'live');
    expect(await saveProduct({}, form(valid, { 'file-0': webp }))).toEqual({
      message: 'O cadastro exige CATALOG_MODE=manual.',
    });
    expect(mocks.repository.create).not.toHaveBeenCalled();
  });
  it('grava a foto e cria a peça com o valor', async () => {
    await expect(
      saveProduct(
        {},
        form(
          { ...valid, photos: [{ ...valid.photos[0], hero: true }] },
          { 'file-0': webp },
        ),
      ),
    ).rejects.toThrow('NEXT_REDIRECT /admin/produtos?message=product_saved');
    expect(mocks.savePhoto).toHaveBeenCalledWith(
      'camiseta-nova-acao',
      expect.any(Uint8Array),
      'webp',
    );
    expect(mocks.repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: 'camiseta-nova-acao',
        price: 89.9,
        measurements: expect.arrayContaining([
          { size: 'P', chest: 50.5, length: 65, shoulders: 44, sleeve: 17 },
        ]),
        heroUrl: blobUrl,
        photos: [{ url: blobUrl, alt: 'Frente da camiseta' }],
      }),
    );
  });
  it('recusa arquivo que não é WebP nem JPEG sem gravar nada', async () => {
    const state = await saveProduct({}, form(valid, { 'file-0': png }));
    expect(state.errors?.photos).toBe('Envie fotos em WebP ou JPEG.');
    expect(mocks.savePhoto).not.toHaveBeenCalled();
    expect(mocks.repository.create).not.toHaveBeenCalled();
  });
  it('recusa endereço já usado por outra peça', async () => {
    mocks.repository.findBySlug.mockResolvedValue(existing);
    const state = await saveProduct({}, form(valid, { 'file-0': webp }));
    expect(state.errors?.slug).toBe('Já existe uma peça com este endereço.');
    expect(mocks.savePhoto).not.toHaveBeenCalled();
  });
  it('na edição, não aceita foto que não pertence à peça', async () => {
    mocks.repository.findBySlug.mockResolvedValue(existing);
    const state = await saveProduct(
      {},
      form({
        ...valid,
        originalSlug: existing.slug,
        photos: [
          {
            kind: 'existing',
            url: 'https://abc123.public.blob.vercel-storage.com/outra.webp',
            alt: 'Intrusa',
          },
        ],
      }),
    );
    expect(state.errors?.photos).toBe(
      'Uma das fotos não pertence a esta peça.',
    );
    expect(mocks.repository.update).not.toHaveBeenCalled();
  });
  it('na edição, mantém o endereço, reordena e apaga do Blob a foto removida', async () => {
    mocks.repository.findBySlug.mockResolvedValue(existing);
    await expect(
      saveProduct(
        {},
        form({
          ...valid,
          slug: 'tentativa-de-trocar',
          originalSlug: existing.slug,
          photos: [{ kind: 'existing', url: `${blobUrl}?2`, alt: 'Costas' }],
        }),
      ),
    ).rejects.toThrow('product_saved');
    expect(mocks.repository.update).toHaveBeenCalledWith(
      existing.slug,
      expect.objectContaining({
        slug: existing.slug,
        photos: [{ url: `${blobUrl}?2`, alt: 'Costas' }],
      }),
    );
    expect(mocks.deletePhotos).toHaveBeenLastCalledWith([blobUrl]);
  });
  it('apaga as fotos recém-enviadas se o banco falhar', async () => {
    mocks.repository.create.mockRejectedValue(new Error('connection lost'));
    const state = await saveProduct({}, form(valid, { 'file-0': webp }));
    expect(state.message).toBe(
      'Não foi possível salvar a peça. Tente novamente.',
    );
    expect(mocks.deletePhotos).toHaveBeenCalledWith([blobUrl]);
  });
  it('só exclui com confirmação e apaga as fotos da peça', async () => {
    await expect(deleteProduct(form({ slug: existing.slug }))).rejects.toThrow(
      'invalid_input',
    );
    expect(mocks.repository.remove).not.toHaveBeenCalled();
    mocks.repository.remove.mockResolvedValue([blobUrl]);
    await expect(
      deleteProduct(form({ slug: existing.slug, confirm: 'on' })),
    ).rejects.toThrow('product_deleted');
    expect(mocks.deletePhotos).toHaveBeenCalledWith([blobUrl]);
  });
});

describe('Catálogo manual', () => {
  it('lê as peças do banco e esconde as ocultas', async () => {
    mocks.repository.list.mockResolvedValue([
      existing,
      { ...existing, slug: 'oculta', hidden: true },
    ]);
    const catalog = await getCatalog();
    expect(catalog).toMatchObject({ mode: 'manual', unavailable: false });
    expect(catalog.products.map((p) => p.slug)).toEqual([existing.slug]);
  });
  it('fica indisponível se o banco falhar, sem trocar pela demonstração', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.repository.list.mockRejectedValue(new Error('down'));
    expect(await getCatalog()).toEqual({
      products: [],
      mode: 'manual',
      syncedAt: null,
      stale: false,
      unavailable: true,
    });
  });
});
