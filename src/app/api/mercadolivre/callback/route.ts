import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { isAdmin, cookieOptions } from '@/lib/security/auth';
import { constantEqual, unseal } from '@/lib/security/crypto';
import { connectAccount } from '@/lib/mercadolivre/service';
import { errorCode } from '@/lib/mercadolivre/client';
import { site } from '@/lib/site';
export const maxDuration = 30;
export async function GET(request: NextRequest) {
  const jar = await cookies();
  const stored = jar.get('bunkerpop_oauth')?.value;
  jar.set('bunkerpop_oauth', '', {
    ...cookieOptions,
    path: '/api/mercadolivre/callback',
    maxAge: 0,
  });
  let message = 'invalid_oauth';
  if (stored && (await isAdmin())) {
    try {
      const payload = z
        .object({
          state: z.string(),
          verifier: z.string(),
          expires: z.number(),
        })
        .parse(JSON.parse(unseal(stored)));
      const state = request.nextUrl.searchParams.get('state');
      const code = request.nextUrl.searchParams.get('code');
      if (
        payload.expires > Date.now() &&
        state &&
        constantEqual(state, payload.state) &&
        code &&
        code.length < 2000
      ) {
        await connectAccount(code, payload.verifier);
        message = 'connected';
      }
    } catch (error) {
      message = errorCode(error);
    }
  }
  return NextResponse.redirect(new URL(`/admin?message=${message}`, site.url));
}
