import Image from 'next/image';
import Link from 'next/link';
import { requireAdmin } from '@/lib/security/auth';
import { adminMessages } from '@/lib/admin-messages';
import { productRepository } from '@/lib/db/product.repository';
import { isManual, type ManualProductRecord } from '@/lib/catalog/manual';
import { formatPrice } from '@/lib/catalog/model';
export const metadata = {
  title: 'Produtos da coleção',
  robots: { index: false, follow: false },
};
export default async function ProductsAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  await requireAdmin();
  const { message } = await searchParams;
  const manual = isManual();
  let products: ManualProductRecord[] = [];
  let databaseError = false;
  if (manual)
    try {
      products = await productRepository.list();
    } catch {
      databaseError = true;
    }
  const notice = databaseError ? 'admin_unavailable' : message;
  return (
    <div className="container admin-page">
      <p className="eyebrow">
        <Link href="/admin">BUNKERPOP / CONTROLE DA VITRINE</Link> / PRODUTOS
      </p>
      <h1>Produtos da coleção.</h1>
      {notice && (
        <p className="admin-message" role="status">
          {adminMessages[notice] ?? 'Não foi possível concluir a operação.'}
        </p>
      )}
      {!manual ? (
        <p className="prose-intro">
          O cadastro de produtos funciona no modo manual. Configure
          CATALOG_MODE=manual para usar esta página.
        </p>
      ) : (
        <>
          <div className="admin-toolbar">
            <Link className="button button-primary" href="/admin/produtos/novo">
              Nova peça
            </Link>
          </div>
          {products.length === 0 && !databaseError ? (
            <p className="muted">Nenhuma peça cadastrada ainda.</p>
          ) : (
            <div className="admin-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Foto</th>
                    <th scope="col">Peça</th>
                    <th scope="col">Valor</th>
                    <th scope="col">Situação</th>
                    <th scope="col">
                      <span className="sr-only">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.slug}>
                      <td>
                        <Image
                          className="admin-thumb"
                          src={p.photos[0].url}
                          alt=""
                          width={56}
                          height={56}
                        />
                      </td>
                      <td>
                        {p.name}
                        <br />
                        <span className="muted">/produto/{p.slug}</span>
                      </td>
                      <td>{p.price === null ? '—' : formatPrice(p.price)}</td>
                      <td>
                        {[p.hidden ? 'Oculta' : 'Na vitrine']
                          .concat(p.featured ? ['Destaque'] : [])
                          .join(' · ')}
                      </td>
                      <td>
                        <Link
                          className="underlined-link"
                          href={`/admin/produtos/${p.slug}`}
                        >
                          Editar<span className="sr-only"> {p.name}</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
