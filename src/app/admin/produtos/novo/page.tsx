import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/security/auth';
import { isManual } from '@/lib/catalog/manual';
import { getListingOptions } from '@/lib/catalog/service';
import { ProductForm } from '@/components/admin/product-form';
export const metadata = {
  title: 'Nova peça',
  robots: { index: false, follow: false },
};
export default async function NewProductPage() {
  await requireAdmin();
  if (!isManual()) redirect('/admin/produtos');
  return (
    <div className="container admin-page">
      <p className="eyebrow">
        <Link href="/admin/produtos">PRODUTOS</Link> / NOVA PEÇA
      </p>
      <h1>Nova peça.</h1>
      <ProductForm listings={await getListingOptions()} product={null} />
    </div>
  );
}
