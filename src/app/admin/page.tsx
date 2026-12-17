import Link from 'next/link';
import { requireAdmin } from '@/lib/security/auth';
import { integrationRepository } from '@/lib/db/integration.repository';
import { catalogRepository } from '@/lib/db/catalog.repository';
import { getCatalog } from '@/lib/catalog/service';
import { categories } from '@/lib/catalog/model';
import { adminMessages } from '@/lib/admin-messages';
import { connect, sync, logout, curate } from './actions';
export const metadata = {
  title: 'Painel da vitrine',
  robots: { index: false, follow: false },
};
export const maxDuration = 180;
export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  await requireAdmin();
  const { message } = await searchParams;
  const catalog = await getCatalog();
  let syncedAt = catalog.syncedAt;
  let connection = null;
  let databaseError = false;
  try {
    connection = await integrationRepository.connection();
    if (connection && catalog.mode === 'manual')
      syncedAt = (await catalogRepository.read()).syncedAt;
  } catch {
    databaseError = true;
  }
  return (
    <div className="container admin-page">
      <p className="eyebrow">BUNKERPOP / CONTROLE DA VITRINE</p>
      <h1>Seu bunker, organizado.</h1>
      <p className="prose-intro">
        Conecte a conta e organize a vitrine. Estas configurações não alteram os
        anúncios no Mercado Livre.
      </p>
      {(message || databaseError) && (
        <p className="admin-message" role="status">
          {adminMessages[databaseError ? 'admin_unavailable' : message!] ??
            'Não foi possível concluir a operação.'}
        </p>
      )}
      <dl className="admin-status">
        <div>
          <dt>Integração</dt>
          <dd>
            {catalog.mode === 'demo'
              ? 'Modo demonstração'
              : connection
                ? connection.requires_reauth
                  ? 'Reconexão necessária'
                  : `Vendedor ${connection.seller_id}`
                : 'Conta não conectada'}
          </dd>
        </div>
        <div>
          <dt>Última sincronização (Brasília)</dt>
          <dd>
            {syncedAt
              ? new Date(syncedAt).toLocaleString('pt-BR', {
                  timeZone: 'America/Sao_Paulo',
                })
              : 'Ainda não realizada'}
          </dd>
        </div>
        <div>
          <dt>Último erro</dt>
          <dd>
            {connection?.last_error
              ? (adminMessages[connection.last_error] ?? 'Falha de integração')
              : 'Nenhum erro registrado'}
          </dd>
        </div>
      </dl>
      <div className="admin-toolbar">
        {catalog.mode === 'manual' && (
          <Link className="button button-primary" href="/admin/produtos">
            Gerenciar produtos
          </Link>
        )}
        <form action={connect}>
          <button className="button button-dark">
            Conectar Mercado Livre ↗
          </button>
        </form>
        <form action={sync}>
          <button className="button button-primary">Sincronizar agora</button>
        </form>
        <form action={logout}>
          <button className="text-button">Sair do painel</button>
        </form>
      </div>
      {catalog.mode === 'manual' && syncedAt && (
        <p className="muted">
          Para vincular um anúncio, abra o cadastro da peça e selecione o
          anúncio em “Controle interno”.
        </p>
      )}
      <h2>Curadoria dos produtos</h2>
      <p className="muted">
        Categorias e destaques são locais. Banners e informações editoriais
        ficam em arquivos nesta versão.
      </p>
      <div className="admin-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Produto</th>
              <th scope="col">Visibilidade e coleção</th>
            </tr>
          </thead>
          <tbody>
            {catalog.products.map((p) => (
              <tr key={p.id}>
                <td>
                  {p.name}
                  <br />
                  <span className="muted">{p.id}</span>
                </td>
                <td>
                  {p.source === 'manual' ? (
                    <Link
                      className="underlined-link"
                      href={`/admin/produtos/${p.slug}`}
                    >
                      Editar no cadastro
                    </Link>
                  ) : p.source === 'demo' ? (
                    'Produto demonstrativo — somente leitura'
                  ) : (
                    <form className="curation-form" action={curate}>
                      <input type="hidden" name="id" value={p.id} />
                      <label>
                        <input
                          type="checkbox"
                          name="featured"
                          defaultChecked={p.featured}
                        />
                        Destaque
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          name="hidden"
                          defaultChecked={p.hidden}
                        />
                        Ocultar
                      </label>
                      <label>
                        <span className="sr-only">Categoria de {p.name}</span>
                        <select
                          name="category"
                          defaultValue={p.categories[0] ?? ''}
                        >
                          <option value="">Sem categoria</option>
                          {categories.map((c) => (
                            <option key={c.slug} value={c.slug}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button className="button button-dark">Salvar</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
