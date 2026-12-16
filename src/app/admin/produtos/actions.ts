'use server';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/security/auth';
import { productRepository } from '@/lib/db/product.repository';
import {
  isManual,
  manualProductInput,
  slugPattern,
  type ManualProductInput,
} from '@/lib/catalog/manual';
import {
  parseProductForm,
  type ProductFormState,
} from '@/lib/catalog/manual-form';
import {
  deletePhotos,
  detectPhotoFormat,
  maxPhotoBytes,
  savePhoto,
  type PhotoFormat,
} from '@/lib/storage/blob';

const photoError = (message: string): ProductFormState => ({
  errors: { photos: message },
});

export async function saveProduct(
  _previous: ProductFormState,
  form: FormData,
): Promise<ProductFormState> {
  await requireAdmin();
  if (!isManual()) return { message: 'O cadastro exige CATALOG_MODE=manual.' };
  const parsed = parseProductForm(form);
  if (!parsed.ok)
    return { message: 'Revise os campos indicados.', errors: parsed.errors };
  const { data } = parsed;

  const original = form.get('originalSlug');
  const editing = typeof original === 'string' && original !== '';
  if (editing && !slugPattern.test(original))
    return { message: 'Peça não encontrada.' };
  const slug = editing ? original : data.slug;

  let current: Awaited<ReturnType<typeof productRepository.findBySlug>>;
  try {
    current = await productRepository.findBySlug(slug);
  } catch {
    return { message: 'O painel não conseguiu acessar o banco.' };
  }
  if (editing && !current) return { message: 'Peça não encontrada.' };
  if (!editing && current)
    return {
      message: 'Revise os campos indicados.',
      errors: { slug: 'Já existe uma peça com este endereço.' },
    };

  // Confere todas as fotos antes de gravar qualquer arquivo.
  const currentUrls = new Set(current?.photos.map((p) => p.url));
  const uploads: { index: number; bytes: Uint8Array; format: PhotoFormat }[] =
    [];
  for (const [index, photo] of data.photos.entries()) {
    if (photo.kind === 'existing') {
      if (!currentUrls.has(photo.url))
        return photoError('Uma das fotos não pertence a esta peça.');
      continue;
    }
    const file = form.get(photo.file);
    if (!(file instanceof File)) return photoError('Uma foto não foi enviada.');
    if (file.size > maxPhotoBytes)
      return photoError('Cada foto pode ter até 1 MB depois de convertida.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const format = detectPhotoFormat(bytes);
    if (!format) return photoError('Envie fotos em WebP ou JPEG.');
    uploads.push({ index, bytes, format });
  }

  const urls = data.photos.map((p) => (p.kind === 'existing' ? p.url : ''));
  const uploaded: string[] = [];
  try {
    for (const upload of uploads) {
      const url = await savePhoto(slug, upload.bytes, upload.format);
      uploaded.push(url);
      urls[upload.index] = url;
    }
  } catch {
    await deletePhotos(uploaded);
    return photoError(
      'Não foi possível guardar as fotos. Confira a configuração do Vercel Blob.',
    );
  }

  const checked = manualProductInput.safeParse({
    slug,
    name: data.name,
    description: data.description,
    price: data.price,
    categories: data.categories,
    variants: data.variants,
    sections: data.sections,
    measurements: data.measurements,
    photos: data.photos.map((p, i) => ({ url: urls[i], alt: p.alt })),
    heroUrl: urls[data.photos.findIndex((p) => p.hero)] ?? null,
    featured: data.featured,
    hidden: data.hidden,
    reference: data.reference,
  });
  if (!checked.success) {
    await deletePhotos(uploaded);
    return { message: 'Revise os dados da peça e tente novamente.' };
  }
  const input: ManualProductInput = checked.data;
  try {
    if (editing) await productRepository.update(slug, input);
    else await productRepository.create(input);
  } catch (error) {
    await deletePhotos(uploaded);
    if (error instanceof Error && error.message === 'slug_taken')
      return {
        message: 'Revise os campos indicados.',
        errors: { slug: 'Já existe uma peça com este endereço.' },
      };
    return { message: 'Não foi possível salvar a peça. Tente novamente.' };
  }
  const kept = new Set(input.photos.map((p) => p.url));
  await deletePhotos([...currentUrls].filter((url) => !kept.has(url)));
  redirect('/admin/produtos?message=product_saved');
}

export async function deleteProduct(form: FormData) {
  await requireAdmin();
  const slug = form.get('slug');
  if (
    !isManual() ||
    typeof slug !== 'string' ||
    !slugPattern.test(slug) ||
    form.get('confirm') !== 'on'
  )
    redirect('/admin/produtos?message=invalid_input');
  let message = 'product_deleted';
  try {
    const photos = await productRepository.remove(slug);
    if (photos) await deletePhotos(photos);
    else message = 'product_not_found';
  } catch {
    message = 'admin_unavailable';
  }
  redirect(`/admin/produtos?message=${message}`);
}
