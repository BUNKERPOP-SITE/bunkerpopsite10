import type { Metadata } from 'next';
import { CatalogView } from '@/components/catalog-view';
import { getCatalog } from '@/lib/catalog/service';
import type { Filters } from '@/lib/catalog/model';
export const dynamic = 'force-dynamic';
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const params = await searchParams;
  return {
    title: 'Todas as camisetas',
    alternates: { canonical: '/catalogo' },
    ...(Object.keys(params).length > 0
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}
export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters: Filters = Object.fromEntries(
    Object.entries(params).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
  return <CatalogView catalog={await getCatalog()} filters={filters} />;
}
