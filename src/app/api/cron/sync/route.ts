import { NextRequest, NextResponse } from 'next/server';
import { constantEqual } from '@/lib/security/crypto';
import { syncCatalog } from '@/lib/mercadolivre/service';
import { errorCode } from '@/lib/mercadolivre/client';
import { isLive } from '@/lib/site';
export const maxDuration = 180;
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (
    !secret ||
    secret.length < 32 ||
    !constantEqual(
      request.headers.get('authorization') ?? '',
      `Bearer ${secret}`,
    )
  )
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!isLive()) return NextResponse.json({ skipped: 'demo_mode' });
  try {
    return NextResponse.json(await syncCatalog());
  } catch (error) {
    const code = errorCode(error);
    return NextResponse.json(
      { error: code },
      { status: code === 'integration_busy' ? 409 : 503 },
    );
  }
}
