import type { Product } from './model';
import { slugify } from './model';

const designs = [
  ['Operação Noturna', 'militares', 'Preto', '01', 89.9],
  ['Player One', 'games', 'Lilás', '02', 79.9],
  ['Sem Sinal', 'geek', 'Preto', '03', 84.9],
  ['Território Livre', 'tatico', 'Roxo', '04', 89.9],
  ['Última Fronteira', 'cultura-pop', 'Lilás', '05', 94.9],
  ['Protocolo Caveira', 'caveiras', 'Preto', '06', 89.9],
  ['Modo Exploração', 'autorais', 'Roxo', '07', 79.9],
  ['Fora do Radar', 'militares', 'Lilás', '08', 84.9],
] as const;
export const demoProducts: Product[] = designs.map(
  ([name, category, color, code, price], index) => ({
    id: `demo-${code}`,
    slug: slugify(`camiseta-${name}`),
    name: `Camiseta ${name}`,
    price,
    currency: 'BRL',
    description:
      'Conceito visual da coleção BunkerPOP. Este é um produto fictício usado para demonstrar a experiência da vitrine. Imagem, preço, cores e tamanhos são ilustrativos e não representam um anúncio disponível para compra.',
    images: [`/products/${code}.svg`],
    categories: [category],
    sizes: ['P', 'M', 'G', 'GG'],
    colors: [color],
    variants: ['P', 'M', 'G', 'GG'].map((size) => ({ size, color })),
    permalink: null,
    status: 'active',
    available: false,
    featured: index < 4,
    hidden: false,
    createdAt: `2026-12-${String(8 - index).padStart(2, '0')}T12:00:00.000Z`,
    source: 'demo',
  }),
);
