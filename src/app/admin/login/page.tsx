import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/security/auth';
import { adminMessages } from '@/lib/admin-messages';
import { login } from '../actions';
export const metadata = {
  title: 'Acesso administrativo',
  robots: { index: false, follow: false },
};
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  if (await isAdmin()) redirect('/admin');
  const { message } = await searchParams;
  const configured =
    !!process.env.DATABASE_URL &&
    (process.env.ADMIN_PASSWORD?.length ?? 0) >= 20 &&
    (process.env.SESSION_SECRET?.length ?? 0) >= 32;
  return (
    <div className="container prose-page admin-login">
      <p className="eyebrow">BUNKERPOP / ACESSO RESTRITO</p>
      <h1>Painel da vitrine.</h1>
      {message && (
        <p className="admin-message" role="status">
          {adminMessages[message] ?? 'Não foi possível concluir a operação.'}
        </p>
      )}
      {configured ? (
        <form action={login}>
          <label>
            Senha administrativa
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              maxLength={512}
            />
          </label>
          <button className="button button-dark">Entrar no painel ↗</button>
        </form>
      ) : (
        <p className="notice">{adminMessages.admin_not_configured}</p>
      )}
    </div>
  );
}
