import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowUpRight, ShieldCheck, ExternalLink } from 'lucide-react';
import { getCatalog } from '@/lib/catalog/service';
import {
  categories,
  formatPrice,
  isPurchasable,
  safePermalink,
} from '@/lib/catalog/model';
import { Gallery } from '@/components/gallery';
import { ShareButton } from '@/components/share-button';
import { ProductCard } from '@/components/product-card';
import { isIndexable, site } from '@/lib/site';
import { measurementColumns } from '@/lib/catalog/manual';
const centimeters = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 1,
});
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };
async function findProduct(slug: string) {
  const catalog = await getCatalog();
  const product = catalog.products.find((p) => p.slug === slug && !p.hidden);
  if (!product) notFound();
  return { catalog, product };
}
export async function generateMetadata({ params }: Props) {
  const { product, catalog } = await findProduct((await params).slug);
  return {
    title: product.name,
    description: product.description.slice(0, 155),
    alternates: { canonical: `/produto/${product.slug}` },
    robots: {
      index: isIndexable() && product.status === 'active' && !catalog.stale,
      follow: isIndexable(),
    },
    openGraph: {
      title: product.name,
      description: product.description.slice(0, 155),
      images: product.images,
    },
  };
}
export default async function ProductPage({ params }: Props) {
  const { catalog, product } = await findProduct((await params).slug);
  const purchasable = isPurchasable(product, catalog.stale);
  const manual = product.source === 'manual';
  const listing = manual ? safePermalink(product.permalink) : null;
  const related = catalog.products
    .filter(
      (p) =>
        p.id !== product.id &&
        !p.hidden &&
        p.status === 'active' &&
        p.categories.some((c) => product.categories.includes(c)),
    )
    .slice(0, 4);
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.images.map((image) => new URL(image, site.url).href),
    sku: product.id,
    ...(purchasable
      ? {
          offers: {
            '@type': 'Offer',
            priceCurrency: 'BRL',
            price: product.price,
            availability: 'https://schema.org/InStock',
            url: product.permalink,
          },
        }
      : {}),
  };
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: site.url },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Camisetas',
        item: `${site.url}/catalogo`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.name,
        item: `${site.url}/produto/${product.slug}`,
      },
    ],
  };
  return (
    <div className="container product-page">
      {product.source === 'mercadolivre' && !catalog.stale && (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(schema).replace(/</g, '\\u003c'),
            }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(breadcrumb).replace(/</g, '\\u003c'),
            }}
          />
        </>
      )}
      <nav className="breadcrumbs" aria-label="Caminho de navegação">
        <Link href="/">Início</Link>
        <span>/</span>
        <Link href="/catalogo">Camisetas</Link>
        <span>/</span>
        <span>{product.name}</span>
      </nav>
      <div className="product-detail" data-source={product.source}>
        <Gallery
          key={product.slug}
          images={product.images}
          name={product.name}
          photoAlts={manual ? product.photoAlts : undefined}
        />
        <div className="product-info">
          <p className="eyebrow">
            {categories
              .filter((c) => product.categories.includes(c.slug))
              .map((c) => c.name)
              .join(' / ') || 'COLEÇÃO BUNKERPOP'}
          </p>
          <h1>{product.name}</h1>
          {product.price !== null && (
            <p className="product-price">
              {catalog.stale
                ? 'Consulte no anúncio'
                : formatPrice(product.price)}
            </p>
          )}
          {!manual && (
            <p className="muted">
              {product.source === 'demo'
                ? 'Preço ilustrativo · Produto demonstrativo'
                : 'Preço da última sincronização. Confirme as condições no anúncio.'}
            </p>
          )}
          {product.description && (
            <p className="product-description">{product.description}</p>
          )}
          {product.sizes.length > 0 && (
            <div className="variant-group">
              <h2>
                Tamanhos{' '}
                {product.source === 'demo' ? 'ilustrativos' : 'no catálogo'}
              </h2>
              <div className="variant-pills">
                {product.sizes.map((s) => (
                  <span key={s}>{s}</span>
                ))}
              </div>
            </div>
          )}
          {product.colors.length > 0 && (
            <div className="variant-group">
              <h2>
                Cores{' '}
                {product.source === 'demo' ? 'ilustrativas' : 'no catálogo'}
              </h2>
              <p>{product.colors.join(' · ')}</p>
            </div>
          )}
          {manual ? (
            <>
              {listing && (
                <a
                  className="button button-primary purchase-button"
                  href={listing}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Ver no Mercado Livre <ArrowUpRight size={21} />
                </a>
              )}
              <p className="purchase-note">
                {listing
                  ? 'Este site não recebe pedidos. Preço, tamanho, cor, frete e pagamento são confirmados no anúncio.'
                  : 'Peça em exposição. Este site não recebe pedidos.'}
              </p>
            </>
          ) : purchasable ? (
            <a
              className="button button-primary purchase-button"
              href={safePermalink(product.permalink)!}
              target="_blank"
              rel="noopener noreferrer"
            >
              Comprar no Mercado Livre <ArrowUpRight size={21} />
            </a>
          ) : (
            <div className="purchase-unavailable">
              {product.source === 'demo'
                ? 'Produto demonstrativo — compra indisponível'
                : catalog.stale
                  ? 'Preço e disponibilidade aguardando atualização'
                  : 'Produto indisponível no momento'}
            </div>
          )}
          {catalog.stale && safePermalink(product.permalink) && (
            <a
              className="underlined-link"
              href={safePermalink(product.permalink)!}
              target="_blank"
              rel="noopener noreferrer"
            >
              Consultar anúncio no Mercado Livre <ExternalLink size={16} />
            </a>
          )}
          {!manual && (
            <p className="purchase-note">
              <ShieldCheck size={18} /> Tamanho, cor, frete, pagamento e entrega
              são confirmados no Mercado Livre.
            </p>
          )}
          <ShareButton title={product.name} />
          {manual &&
          (product.sections?.length || product.measurements?.length) ? (
            <div className="product-disclosures">
              {product.sections?.map(({ title, items }, index) => (
                // A ficha só muda quando a peça é salva: a posição é uma
                // chave estável e aceita títulos ou itens repetidos.
                <details key={index} open={index === 0}>
                  <summary>{title}</summary>
                  {items.length === 1 ? (
                    <p>{items[0]}</p>
                  ) : (
                    <ul>
                      {items.map((item, itemIndex) => (
                        <li key={itemIndex}>{item}</li>
                      ))}
                    </ul>
                  )}
                </details>
              ))}
              {product.measurements?.length ? (
                <details open={!product.sections?.length}>
                  <summary>Tabela de medidas</summary>
                  <p>
                    As medidas estão em centímetros e podem variar conforme o
                    modelo.
                  </p>
                  <div
                    className="size-table"
                    role="region"
                    aria-label="Tabela de medidas"
                    tabIndex={0}
                  >
                    <table>
                      <caption className="sr-only">
                        Medidas de {product.name} por tamanho, em centímetros
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col">Tamanho</th>
                          {measurementColumns.map((column) => (
                            <th scope="col" key={column.key}>
                              {column.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {product.measurements.map((row) => (
                          <tr key={row.size}>
                            <th scope="row">{row.size}</th>
                            {measurementColumns.map((column) => (
                              <td key={column.key}>
                                {centimeters.format(row[column.key])}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              ) : null}
            </div>
          ) : null}
          {!manual && (
            <div className="product-disclosures">
              <details>
                <summary>Como comprar</summary>
                <p>
                  Abra o anúncio oficial, selecione as opções disponíveis e
                  conclua a compra no Mercado Livre. A BunkerPOP não recebe
                  pagamentos neste site.
                </p>
              </details>
              <details>
                <summary>Medidas, tecido e estampa</summary>
                <p>
                  Consulte as especificações e a tabela de medidas no anúncio.
                  Não exibimos características que não tenham sido confirmadas.
                </p>
              </details>
              {catalog.syncedAt && (
                <p className="muted">
                  Última sincronização:{' '}
                  {new Date(catalog.syncedAt).toLocaleString('pt-BR', {
                    timeZone: 'America/Sao_Paulo',
                  })}{' '}
                  (Brasília).
                </p>
              )}
            </div>
          )}
        </div>
      </div>
      {related.length > 0 && (
        <section className="section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">NA MESMA FREQUÊNCIA</p>
              <h2>Continue explorando.</h2>
            </div>
          </div>
          <div className="product-grid">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} stale={catalog.stale} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
