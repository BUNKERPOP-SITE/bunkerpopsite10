export const maxPhotoSide = 1600;
/** Limite de envio por vez, abaixo do bodySizeLimit de 4 MB das Server Actions. */
export const maxUploadBytes = 3_500_000;

/** Reduz as dimensões para caber em `max` no lado maior, sem ampliar. */
export function fitWithin(width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * Redimensiona e reencoda a foto no navegador. O resultado é WebP; navegadores
 * que não geram WebP no canvas recebem JPEG. Reencodar também descarta os
 * metadados da foto original, como a localização GPS.
 */
export async function convertPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = fitWithin(
    bitmap.width,
    bitmap.height,
    maxPhotoSide,
  );
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas_unavailable');
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const encode = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, quality),
    );
  const webp = await encode('image/webp', 0.85);
  if (webp?.type === 'image/webp') return webp;
  const jpeg = await encode('image/jpeg', 0.85);
  if (jpeg?.type === 'image/jpeg') return jpeg;
  throw new Error('encode_failed');
}
