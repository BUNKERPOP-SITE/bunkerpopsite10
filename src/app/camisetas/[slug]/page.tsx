import { notFound } from 'next/navigation';
import { CatalogView } from '@/components/catalog-view';
import { getCatalog } from '@/lib/catalog/service';
import { categories } from '@/lib/catalog/model';
export const dynamic = 'force-dynamic';
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
export async function generateMetadata({ params, searchParams }: Props) {
  const { slug } = await params;
  const category = categories.find((c) => c.slug === slug);
  return {
    title: category ? `Camisetas ${category.name}` : 'Coleção',
    description: `Explore as camisetas da coleção ${category?.name ?? 'BunkerPOP'}.`,
    alternates: { canonical: `/camisetas/${slug}` },
    ...(Object.keys(await searchParams).length
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}
export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  if (!categories.some((c) => c.slug === slug)) notFound();
  const filters = Object.fromEntries(
    Object.entries(await searchParams).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
  return (
    <CatalogView
      catalog={await getCatalog()}
      filters={filters}
      category={slug}
    />
  );
}
