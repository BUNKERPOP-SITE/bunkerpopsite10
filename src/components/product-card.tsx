import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import {
  categories,
  formatPrice,
  type CatalogProduct,
} from '@/lib/catalog/model';
export function ProductCard({
  product,
  stale = false,
}: {
  product: CatalogProduct;
  stale?: boolean;
}) {
  return (
    <article className="product-card" data-source={product.source}>
      <Link href={`/produto/${product.slug}`} className="product-image">
        <Image
          src={product.images[0]}
          alt={
            product.source === 'manual'
              ? (product.photoAlts?.[0] ?? product.name)
              : product.name
          }
          width={600}
          height={680}
          sizes={
            product.source === 'manual'
              ? '(max-width: 800px) 100vw, 50vw'
              : '(max-width: 600px) 46vw, (max-width: 1000px) 45vw, 25vw'
          }
        />
        {product.source !== 'manual' && (
          <span className="product-badge">
            {product.source === 'demo' ? 'CONCEITO' : 'BUNKERPOP'}
          </span>
        )}
        <span className="product-arrow" aria-hidden="true">
          <ArrowUpRight size={20} />
        </span>
      </Link>
      <div className="product-meta">
        <span>
          {categories.find((c) => product.categories.includes(c.slug))?.name ??
            'Coleção BunkerPOP'}
        </span>
        <span>
          {product.colors.length
            ? product.colors.join(' · ')
            : product.source === 'manual'
              ? null
              : 'Confira no anúncio'}
        </span>
      </div>
      <h3>
        <Link href={`/produto/${product.slug}`}>{product.name}</Link>
      </h3>
      {product.source === 'manual' && product.description && (
        <p className="card-description">{product.description}</p>
      )}
      {product.price !== null && (
        <div className="price-row">
          <strong>
            {stale ? 'Consulte no anúncio' : formatPrice(product.price)}
          </strong>
          {product.source !== 'manual' && (
            <span>
              {product.source === 'demo'
                ? 'Preço ilustrativo'
                : 'no Mercado Livre'}
            </span>
          )}
        </div>
      )}
    </article>
  );
}
