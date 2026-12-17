import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/security/auth';
import { productRepository } from '@/lib/db/product.repository';
import { isManual, slugPattern } from '@/lib/catalog/manual';
import { getListingOptions } from '@/lib/catalog/service';
import { ProductForm } from '@/components/admin/product-form';
import { deleteProduct } from '../actions';
export const metadata = {
  title: 'Editar peça',
  robots: { index: false, follow: false },
};
export default async function EditProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await requireAdmin();
  if (!isManual()) redirect('/admin/produtos');
  const { slug } = await params;
  if (!slugPattern.test(slug)) notFound();
  let product: Awaited<ReturnType<typeof productRepository.findBySlug>>;
  try {
    product = await productRepository.findBySlug(slug);
  } catch {
    redirect('/admin/produtos?message=admin_unavailable');
  }
  if (!product) notFound();
  return (
    <div className="container admin-page">
      <p className="eyebrow">
        <Link href="/admin/produtos">PRODUTOS</Link> / EDITAR
      </p>
      <h1>{product.name}</h1>
      <p className="muted">
        {product.hidden ? (
          'Peça oculta da vitrine.'
        ) : (
          <Link className="underlined-link" href={`/produto/${product.slug}`}>
            Ver na vitrine
          </Link>
        )}
      </p>
      <ProductForm listings={await getListingOptions()} product={product} />
      <details className="danger-zone">
        <summary>Excluir peça</summary>
        <form action={deleteProduct}>
          <input type="hidden" name="slug" value={product.slug} />
          <p>
            A peça sai da vitrine e as fotos enviadas pelo painel são apagadas.
            Para tirar do ar sem perder o cadastro, use “Ocultar da vitrine”.
          </p>
          <label className="inline-check">
            <input type="checkbox" name="confirm" required />
            Confirmo que quero excluir esta peça
          </label>
          <button className="button button-dark">
            Excluir definitivamente
          </button>
        </form>
      </details>
    </div>
  );
}
