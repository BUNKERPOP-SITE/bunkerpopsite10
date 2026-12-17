'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { randomBytes, createHash } from 'node:crypto';
import { z } from 'zod';
import { constantEqual, seal, signSession } from '@/lib/security/crypto';
import {
  cookieOptions,
  requireAdmin,
  sessionCookie,
} from '@/lib/security/auth';
import { integrationRepository } from '@/lib/db/integration.repository';
import { catalogRepository } from '@/lib/db/catalog.repository';
import { credentials, errorCode } from '@/lib/mercadolivre/client';
import { syncCatalog } from '@/lib/mercadolivre/service';
import { categories } from '@/lib/catalog/model';
import { canSyncListings, isLive } from '@/lib/site';

export async function login(form: FormData) {
  let destination = '/admin?message=login_failed';
  const password = form.get('password');
  if (
    !process.env.ADMIN_PASSWORD ||
    process.env.ADMIN_PASSWORD.length < 20 ||
    !process.env.SESSION_SECRET ||
    process.env.SESSION_SECRET.length < 32 ||
    !process.env.DATABASE_URL
  )
    redirect('/admin/login?message=admin_not_configured');
  try {
    const allowed = await integrationRepository.allowLogin();
    if (
      allowed &&
      typeof password === 'string' &&
      password.length <= 512 &&
      constantEqual(password, process.env.ADMIN_PASSWORD)
    ) {
      (await cookies()).set(
        sessionCookie,
        signSession(Date.now() + 8 * 60 * 60 * 1000),
        { ...cookieOptions, maxAge: 8 * 60 * 60 },
      );
      destination = '/admin';
    } else
      destination = `/admin/login?message=${allowed ? 'login_failed' : 'rate_limited'}`;
  } catch {
    destination = '/admin/login?message=admin_unavailable';
  }
  redirect(destination);
}
export async function logout() {
  (await cookies()).delete(sessionCookie);
  redirect('/admin/login');
}
export async function connect() {
  await requireAdmin();
  if (!canSyncListings()) redirect('/admin?message=live_mode_required');
  let location: string;
  try {
    const { id, redirect: callback } = credentials();
    const state = randomBytes(32).toString('base64url');
    const verifier = randomBytes(48).toString('base64url');
    (await cookies()).set(
      'bunkerpop_oauth',
      seal(
        JSON.stringify({ state, verifier, expires: Date.now() + 10 * 60000 }),
      ),
      { ...cookieOptions, maxAge: 600, path: '/api/mercadolivre/callback' },
    );
    const query = new URLSearchParams({
      response_type: 'code',
      client_id: id,
      redirect_uri: callback,
      state,
      code_challenge: createHash('sha256').update(verifier).digest('base64url'),
      code_challenge_method: 'S256',
    });
    location = `https://auth.mercadolivre.com.br/authorization?${query}`;
  } catch {
    redirect('/admin?message=credentials_missing');
  }
  redirect(location);
}
export async function sync() {
  await requireAdmin();
  let message = 'sync_success';
  try {
    await syncCatalog();
  } catch (error) {
    message = errorCode(error);
  }
  redirect(`/admin?message=${message}`);
}
export async function curate(form: FormData) {
  await requireAdmin();
  const input = z
    .object({
      id: z.string().regex(/^MLB\d+$/),
      category: z
        .string()
        .refine((s) => !s || categories.some((c) => c.slug === s)),
    })
    .safeParse({ id: form.get('id'), category: form.get('category') });
  if (!isLive() || !input.success) redirect('/admin?message=invalid_input');
  let message = 'saved';
  try {
    await catalogRepository.curate(
      input.data.id,
      form.get('featured') === 'on',
      form.get('hidden') === 'on',
      input.data.category,
    );
  } catch {
    message = 'admin_unavailable';
  }
  redirect(`/admin?message=${message}`);
}
