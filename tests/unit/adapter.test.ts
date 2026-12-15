import { describe, it, expect } from 'vitest';
import { mapItem } from '@/lib/mercadolivre/adapter';
import { rawItem } from '../fixtures/item';
describe('Mercado Livre adapter', () => {
  it('maps internal models without retaining credentials or unconfirmed attributes', () => {
    const item = mapItem(rawItem, 'Descrição real');
    expect(item.slug).toBe('camiseta-operacao-mlb123');
    expect(item.sizes).toEqual(['M']);
    expect(item.colors).toEqual(['Oliva']);
    expect(item.description).toBe('Descrição real');
    expect(item.categories).toEqual([]);
    expect(item.source).toBe('mercadolivre');
  });
  it('fails closed for missing quantities and invalid images', () => {
    expect(
      mapItem({ ...rawItem, variations: [], available_quantity: undefined }, '')
        .available,
    ).toBe(false);
    expect(() =>
      mapItem(
        { ...rawItem, pictures: [{ secure_url: 'https://evil.test/a' }] },
        '',
      ),
    ).toThrow('missing_product_images');
  });
  it('handles paused products, null attributes and invalid permalinks', () => {
    const item = mapItem(
      {
        ...rawItem,
        status: 'paused',
        permalink: 'https://evil.test',
        variations: [],
        attributes: [{ id: 'SIZE', value_name: null }],
      },
      '',
    );
    expect(item.status).toBe('paused');
    expect(item.permalink).toBeNull();
    expect(item.sizes).toEqual([]);
  });
  it('rejects incomplete responses and unsupported currencies', () => {
    expect(() => mapItem({}, '')).toThrow();
    expect(() => mapItem({ ...rawItem, currency_id: 'USD' }, '')).toThrow(
      'unsupported_currency',
    );
  });
});
