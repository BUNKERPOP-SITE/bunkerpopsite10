import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { validSession } from './crypto';
export const sessionCookie = 'bunkerpop_session';
export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};
export async function isAdmin() {
  return validSession((await cookies()).get(sessionCookie)?.value);
}
export async function requireAdmin() {
  if (!(await isAdmin())) redirect('/admin/login');
}
