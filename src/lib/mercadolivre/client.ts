import 'server-only';
import { z } from 'zod';
export class IntegrationError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = 'IntegrationError';
  }
}
export function errorCode(error: unknown): string {
  if (error instanceof IntegrationError) return error.code;
  if (error instanceof Error && error.message === 'integration_busy')
    return 'integration_busy';
  return 'integration_failed';
}
export const tokenSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  expires_in: z.number().positive(),
  user_id: z.number().int().positive(),
});
export type Tokens = z.infer<typeof tokenSchema>;
export function credentials() {
  const {
    ML_CLIENT_ID: id,
    ML_CLIENT_SECRET: secret,
    ML_REDIRECT_URI: redirect,
  } = process.env;
  if (!id || !secret || !redirect)
    throw new IntegrationError('credentials_missing');
  return { id, secret, redirect };
}
export async function exchangeToken(
  fields: Record<string, string>,
): Promise<Tokens> {
  const { id, secret } = credentials();
  let response: Response;
  try {
    response = await fetch('https://api.mercadolibre.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        ...fields,
        client_id: id,
        client_secret: secret,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new IntegrationError('token_exchange_uncertain');
  }
  if (!response.ok) throw new IntegrationError('authorization_required');
  const result = tokenSchema.safeParse(await response.json());
  if (!result.success) throw new IntegrationError('invalid_token_response');
  return result.data;
}
export async function readResource(
  path: string,
  token: string,
  deadline: number,
): Promise<unknown> {
  if (!path.startsWith('/') || path.startsWith('//'))
    throw new IntegrationError('invalid_api_path');
  for (let attempt = 0; attempt < 3; attempt++) {
    if (Date.now() > deadline - 10000)
      throw new IntegrationError('sync_budget_exceeded');
    let response: Response;
    try {
      response = await fetch(`https://api.mercadolibre.com${path}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      if (attempt === 2) throw new IntegrationError('api_unavailable');
      continue;
    }
    if (response.ok) return response.json();
    if (response.status === 401 || response.status === 403)
      throw new IntegrationError('authorization_required');
    if (response.status !== 429 && response.status < 500) {
      if (path.endsWith('/description')) {
        if (response.status === 404)
          throw new IntegrationError('description_missing');
        throw new IntegrationError('description_request_failed');
      }
      if (path.startsWith('/items/bulk?'))
        throw new IntegrationError('batch_request_failed');
      if (path.startsWith('/users/'))
        throw new IntegrationError('search_request_failed');
      throw new IntegrationError('api_request_failed');
    }
    if (attempt === 2)
      throw new IntegrationError(
        response.status === 429 ? 'api_rate_limited' : 'api_unavailable',
      );
    const retryAfter = Number(response.headers.get('retry-after'));
    const delay = Math.min(
      5000,
      Math.max(
        500 * 2 ** attempt,
        Number.isFinite(retryAfter) ? retryAfter * 1000 : 0,
      ),
    );
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  throw new IntegrationError('api_unavailable');
}
