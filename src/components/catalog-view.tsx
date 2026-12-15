import Link from 'next/link';
import { SlidersHorizontal, ArrowUpRight } from 'lucide-react';
import { ProductCard } from './product-card';
import {
  categories,
  filterProducts,
  type Catalog,
  type Filters,
} from '@/lib/catalog/model';

export function CatalogView({
  catalog,
  filters,
  category,
}: {
  catalog: Catalog;
  filters: Filters;
  category?: string;
}) {
  const activeCategory = categories.find((c) => c.slug === category);
  const result = filterProducts(catalog.products, {
    ...filters,
    category: category ?? filters.category,
  });
  const allVariants = catalog.products.filter(
    (p) => !p.hidden && p.status === 'active',
  );
  const sizes = [...new Set(allVariants.flatMap((p) => p.sizes))].sort();
  const colors = [...new Set(allVariants.flatMap((p) => p.colors))].sort();
  const hasPrices = allVariants.some((p) => p.price !== null);
  const base = category ? `/camisetas/${category}` : '/catalogo';
  const paginationLink = (page: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(filters))
      if (value && key !== 'page') query.set(key, value);
    query.set('page', String(page));
    return `${base}?${query}`;
  };
  return (
    <div className="container catalog-page">
      <nav className="breadcrumbs" aria-label="Caminho de navegação">
        <Link href="/">Início</Link>
        <span>/</span>
        <Link href="/catalogo">Camisetas</Link>
        {activeCategory && (
          <>
            <span>/</span>
            <span>{activeCategory.name}</span>
          </>
        )}
      </nav>
      <div className="catalog-intro">
        <p className="eyebrow">O SEU PRÓXIMO UNIFORME FAVORITO</p>
        <h1>
          {activeCategory
            ? `Coleção ${activeCategory.name}.`
            : 'Encontre sua identidade.'}
        </h1>
        <p>Uma estampa. Mil referências. Explore o seu universo.</p>
      </div>
      <div className="category-pills">
        <Link
          aria-current={!category && !filters.category ? 'page' : undefined}
          href="/catalogo"
        >
          Todas
        </Link>
        {categories.map((c) => (
          <Link
            key={c.slug}
            aria-current={
              (category ?? filters.category) === c.slug ? 'page' : undefined
            }
            href={`/camisetas/${c.slug}`}
          >
            {c.name}
          </Link>
        ))}
      </div>
      <div className="catalog-layout">
        <aside className="filters">
          <h2>
            <SlidersHorizontal size={17} /> Refine sua busca
          </h2>
          <form action={base} key={JSON.stringify(filters)}>
            <label>
              Buscar por nome
              <input
                type="search"
                name="q"
                defaultValue={filters.q}
                placeholder="Sua próxima estampa"
                maxLength={120}
              />
            </label>
            {!category && (
              <label>
                Categoria
                <select name="category" defaultValue={filters.category ?? ''}>
                  <option value="">Todas as categorias</option>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Ordenar por
              <select name="sort" defaultValue={filters.sort ?? ''}>
                <option value="">Escolhas do bunker</option>
                <option value="newest">Mais recentes</option>
                {hasPrices && (
                  <>
                    <option value="price-asc">Menor preço</option>
                    <option value="price-desc">Maior preço</option>
                  </>
                )}
              </select>
            </label>
            {hasPrices && (
              <fieldset>
                <legend>Faixa de preço (R$)</legend>
                <div className="price-inputs">
                  <label>
                    <span className="sr-only">Preço mínimo</span>
                    <input
                      aria-label="Preço mínimo"
                      name="min"
                      type="number"
                      min="0"
                      step="0.01"
                      defaultValue={filters.min}
                      placeholder="De"
                    />
                  </label>
                  <label>
                    <span className="sr-only">Preço máximo</span>
                    <input
                      aria-label="Preço máximo"
                      name="max"
                      type="number"
                      min="0"
                      step="0.01"
                      defaultValue={filters.max}
                      placeholder="Até"
                    />
                  </label>
                </div>
              </fieldset>
            )}
            {sizes.length > 0 && (
              <label>
                Tamanho
                <select name="size" defaultValue={filters.size ?? ''}>
                  <option value="">Todos os tamanhos</option>
                  {sizes.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            )}
            {colors.length > 0 && (
              <label>
                Cor
                <select name="color" defaultValue={filters.color ?? ''}>
                  <option value="">Todas as cores</option>
                  {colors.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            )}
            <button className="button button-dark" type="submit">
              Aplicar filtros <ArrowUpRight size={17} />
            </button>
            <Link className="clear-filters" href={base}>
              Limpar filtros
            </Link>
          </form>
          {catalog.mode !== 'manual' && (
            <p className="filter-note">
              Tamanhos e cores correspondem às variações{' '}
              {catalog.mode === 'demo'
                ? 'ilustrativas'
                : 'disponíveis na última sincronização'}
              .
            </p>
          )}
        </aside>
        <section aria-label="Resultados do catálogo">
          <div className="results-heading">
            <p>
              <strong>{result.total}</strong>{' '}
              {result.total === 1
                ? 'camiseta encontrada'
                : 'camisetas encontradas'}
            </p>
            <span>
              {catalog.mode === 'demo'
                ? 'COLEÇÃO DEMONSTRATIVA'
                : 'COLEÇÃO BUNKERPOP'}
            </span>
          </div>
          {result.items.length ? (
            <div className="product-grid catalog-grid">
              {result.items.map((p) => (
                <ProductCard product={p} stale={catalog.stale} key={p.id} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span aria-hidden="true">✦</span>
              <h2>
                {catalog.unavailable
                  ? 'Catálogo indisponível no momento.'
                  : 'Nada por aqui. Ainda.'}
              </h2>
              <p>
                {catalog.unavailable
                  ? 'Tente novamente mais tarde.'
                  : 'Experimente outro termo ou ajuste os filtros para encontrar sua camiseta.'}
              </p>
              <Link className="underlined-link" href={base}>
                Ver coleção <ArrowUpRight size={16} />
              </Link>
            </div>
          )}
          {result.pages > 1 && (
            <nav className="pagination" aria-label="Paginação">
              {Array.from({ length: result.pages }, (_, i) => i + 1).map(
                (page) => (
                  <Link
                    key={page}
                    aria-label={`Página ${page}`}
                    aria-current={page === result.page ? 'page' : undefined}
                    href={paginationLink(page)}
                  >
                    {page}
                  </Link>
                ),
              )}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
