import 'server-only';
import { z } from 'zod';
import { integrationRepository } from '../db/integration.repository';
import { catalogRepository } from '../db/catalog.repository';
import { seal, unseal } from '../security/crypto';
import { mapItem } from './adapter';
import {
  credentials,
  errorCode,
  exchangeToken,
  IntegrationError,
  readResource,
  tokenSchema,
  type Tokens,
} from './client';
import type { Product } from '../catalog/model';
import { isManual } from '../catalog/manual';
import { canSyncListings } from '../site';

async function saveTokens(tokens: Tokens, owner: string) {
  await integrationRepository.save(
    String(tokens.user_id),
    seal(JSON.stringify(tokens)),
    new Date(Date.now() + tokens.expires_in * 1000),
    owner,
  );
}
export async function connectAccount(code: string, verifier: string) {
  if (!canSyncListings()) throw new IntegrationError('live_mode_required');
  return integrationRepository.withLease(async (owner) => {
    const tokens = await exchangeToken({
      grant_type: 'authorization_code',
      code,
      redirect_uri: credentials().redirect,
      code_verifier: verifier,
    });
    const existing = await integrationRepository.connection();
    if (
      (process.env.ML_SELLER_ID &&
        String(tokens.user_id) !== process.env.ML_SELLER_ID) ||
      (existing && existing.seller_id !== String(tokens.user_id))
    )
      throw new IntegrationError('seller_mismatch');
    await saveTokens(tokens, owner);
  });
}
async function currentToken(owner: string) {
  const connection = await integrationRepository.connection();
  if (!connection || connection.requires_reauth)
    throw new IntegrationError('authorization_required');
  if (
    process.env.ML_SELLER_ID &&
    process.env.ML_SELLER_ID !== connection.seller_id
  )
    throw new IntegrationError('seller_mismatch');
  const tokens = tokenSchema.parse(
    JSON.parse(unseal(connection.encrypted_tokens)),
  );
  if (connection.expires_at.getTime() > Date.now() + 120000) return tokens;
  // A durable marker makes a crash during refresh fail closed. A single-use
  // refresh token is never automatically replayed after an uncertain response.
  await integrationRepository.markRefreshPending(owner);
  const renewed = await exchangeToken({
    grant_type: 'refresh_token',
    refresh_token: tokens.refresh_token,
  });
  if (String(renewed.user_id) !== connection.seller_id)
    throw new IntegrationError('seller_mismatch');
  await saveTokens(renewed, owner);
  return renewed;
}
const searchSchema = z
  .object({
    results: z
      .array(z.string().regex(/^MLB\d+$/))
      .nullable()
      .transform((value) => value ?? []),
    paging: z
      .object({ total: z.number().int().nonnegative().optional() })
      .nullish(),
    scroll_id: z.string().nullable().optional(),
  })
  .nullable();
export async function syncCatalog() {
  if (!canSyncListings()) throw new IntegrationError('live_mode_required');
  return integrationRepository.withLease(async (owner) => {
    try {
      const deadline = Date.now() + 110000;
      const tokens = await currentToken(owner);
      const ids = new Set<string>();
      let expected: number | undefined;
      let scroll: string | undefined;
      // Full scan, bounded to the initial 200-item MVP. Never publish partial data.
      for (let page = 0; ; page++) {
        if (page > 4) throw new IntegrationError('catalog_limit_exceeded');
        const query = new URLSearchParams({
          search_type: 'scan',
          status: 'active',
          limit: '50',
          ...(scroll ? { scroll_id: scroll } : {}),
        });
        const result = searchSchema.parse(
          await readResource(
            `/users/${tokens.user_id}/items/search?${query}`,
            tokens.access_token,
            deadline,
          ),
        );
        const total = result?.paging?.total;
        if (total !== undefined) {
          if (total > 200) throw new IntegrationError('catalog_limit_exceeded');
          if (expected !== undefined && expected !== total)
            throw new IntegrationError('incomplete_scan');
          expected = total;
        }
        if (!result || !result.results.length) {
          if (expected !== undefined && ids.size !== expected)
            throw new IntegrationError('incomplete_scan');
          break;
        }
        const previous = ids.size;
        result.results.forEach((id) => ids.add(id));
        if (ids.size > 200)
          throw new IntegrationError('catalog_limit_exceeded');
        if (ids.size === expected) break;
        if (
          ids.size === previous ||
          (expected !== undefined && ids.size > expected)
        )
          throw new IntegrationError('incomplete_scan');
        scroll = result.scroll_id ?? undefined;
        if (!scroll) throw new IntegrationError('incomplete_scan');
      }
      const products: Product[] = [];
      const list = [...ids];
      for (let offset = 0; offset < list.length; offset += 20) {
        const batch = list.slice(offset, offset + 20);
        const response = z
          .array(
            z.object({
              status_code: z.number(),
              id: z.string(),
              body: z.unknown(),
            }),
          )
          .parse(
            await readResource(
              `/items/bulk?ids=${batch.join(',')}`,
              tokens.access_token,
              deadline,
            ),
          );
        if (response.length !== batch.length)
          throw new IntegrationError('incomplete_batch');
        for (const result of response) {
          if (result.status_code !== 200)
            throw new IntegrationError('incomplete_batch');
          const item = z.object({ id: z.string() }).parse(result.body);
          if (
            result.id !== item.id ||
            !batch.includes(item.id) ||
            products.some((p) => p.id === item.id)
          )
            throw new IntegrationError('invalid_batch');
          let description = '';
          try {
            const body = await readResource(
              `/items/${item.id}/description`,
              tokens.access_token,
              deadline,
            );
            description =
              z.object({ plain_text: z.string().nullish() }).parse(body)
                .plain_text ?? '';
          } catch (error) {
            if (!(
              error instanceof IntegrationError &&
              error.code === 'description_missing'
            ))
              throw error;
          }
          products.push(
            mapItem(
              result.body,
              description ||
                'Consulte a descrição completa no anúncio oficial.',
            ),
          );
        }
      }
      const syncedAt = new Date().toISOString();
      await catalogRepository.replace(
        { products, syncedAt },
        owner,
        isManual(),
      );
      await integrationRepository.clearError();
      return { count: products.length, syncedAt };
    } catch (error) {
      await integrationRepository.error(errorCode(error));
      throw error;
    }
  });
}
