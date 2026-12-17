import 'server-only';
import { del, put } from '@vercel/blob';
import { isAllowedPhotoUrl } from '../catalog/manual';

/** Limite por foto depois da conversão feita no navegador. */
export const maxPhotoBytes = 1_000_000;
export type PhotoFormat = 'webp' | 'jpeg';

/** Identifica o formato pela assinatura do arquivo, não pelo nome ou tipo informado. */
export function detectPhotoFormat(bytes: Uint8Array): PhotoFormat | null {
  const ascii = (start: number, end: number) =>
    String.fromCharCode(...bytes.subarray(start, end));
  if (bytes.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP')
    return 'webp';
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  )
    return 'jpeg';
  return null;
}

export function isStorageConfigured() {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
}

export async function savePhoto(
  slug: string,
  bytes: Uint8Array,
  format: PhotoFormat,
): Promise<string> {
  if (!isStorageConfigured()) throw new Error('storage_not_configured');
  const { url } = await put(
    `colecao/${slug}/foto.${format === 'webp' ? 'webp' : 'jpg'}`,
    Buffer.from(bytes),
    {
      access: 'public',
      addRandomSuffix: true,
      contentType: `image/${format}`,
    },
  );
  if (!isAllowedPhotoUrl(url)) {
    await del(url);
    throw new Error('storage_unexpected_url');
  }
  return url;
}

/**
 * Apaga do Blob as fotos que saíram do cadastro. Fotos de public/colecao
 * fazem parte do repositório e são ignoradas. Uma falha aqui só deixa um
 * arquivo órfão no Blob, então é registrada sem desfazer a operação.
 */
export async function deletePhotos(urls: string[]) {
  const stored = urls.filter(
    (url) =>
      url.startsWith('https://') &&
      isAllowedPhotoUrl(url) &&
      new URL(url).hostname.endsWith('.public.blob.vercel-storage.com'),
  );
  if (!stored.length || !isStorageConfigured()) return;
  try {
    await del(stored);
  } catch {
    console.error('photo_delete_failed');
  }
}
