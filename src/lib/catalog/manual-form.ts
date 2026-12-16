import { z } from 'zod';
import { categories, safePermalink, slugify } from './model';
import {
  buildVariants,
  maxPhotos,
  measurementColumns,
  measurementsSchema,
  parseMeasurement,
  parsePrice,
  sectionSchema,
  sizeOptions,
  slugPattern,
  type MeasurementRow,
} from './manual';

export type ProductField =
  | 'name'
  | 'slug'
  | 'description'
  | 'price'
  | 'categories'
  | 'sizes'
  | 'colors'
  | 'sections'
  | 'measurements'
  | 'photos'
  | 'reference';
export type FieldErrors = Partial<Record<ProductField, string>>;
export type ProductFormState = { message?: string; errors?: FieldErrors };

/** Foto já gravada (mantida na edição) ou arquivo novo enviado no campo `file`. */
export const photoEntrySchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('existing'),
    url: z.string().min(1),
    hero: z.literal(true).optional(),
    alt: z.string().trim().min(1, 'Descreva cada foto.').max(300),
  }),
  z.strictObject({
    kind: z.literal('new'),
    file: z.string().regex(/^file-\d{1,2}$/),
    hero: z.literal(true).optional(),
    alt: z.string().trim().min(1, 'Descreva cada foto.').max(300),
  }),
]);
export type PhotoEntry = z.infer<typeof photoEntrySchema>;

const formSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Informe o nome.')
    .max(160, 'Use até 160 caracteres.'),
  slug: z.string().trim().max(120, 'Use até 120 caracteres.'),
  description: z.string().trim().max(5000, 'Use até 5.000 caracteres.'),
  price: z.string().transform((value, ctx) => {
    const price = parsePrice(value);
    if (price === undefined) {
      ctx.addIssue({
        code: 'custom',
        message: 'Informe o valor como 89,90, ou deixe em branco.',
      });
      return z.NEVER;
    }
    return price;
  }),
  categories: z.array(
    z.enum(
      categories.map((c) => c.slug),
      { error: 'Categoria inválida.' },
    ),
  ),
  sizes: z.array(z.enum(sizeOptions, { error: 'Tamanho inválido.' })),
  colors: z
    .string()
    .transform((value) => [
      ...new Set(
        value
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
      ),
    ])
    .pipe(
      z
        .array(z.string().max(40, 'Cada cor pode ter até 40 caracteres.'))
        .max(12, 'Use até 12 cores.'),
    ),
  sections: z
    .array(sectionSchema, {
      error: 'Cada seção precisa de título e de pelo menos um item.',
    })
    .max(10, 'Use até 10 seções.'),
  measurements: z
    .array(
      z.strictObject({
        size: z.enum(sizeOptions),
        chest: z.string(),
        length: z.string(),
        shoulders: z.string(),
        sleeve: z.string(),
      }),
      { error: 'Revise a tabela de medidas.' },
    )
    .transform((rows, ctx) => {
      const parsed = rows.map((row) => ({
        size: row.size,
        ...Object.fromEntries(
          measurementColumns.map(({ key }) => [
            key,
            parseMeasurement(row[key]),
          ]),
        ),
      }));
      const result = measurementsSchema.safeParse(parsed);
      if (!result.success) {
        const duplicated = result.error.issues.some(
          (issue) => issue.path.length === 0,
        );
        ctx.addIssue({
          code: 'custom',
          message: duplicated
            ? 'Cada tamanho aparece uma vez na tabela.'
            : 'Preencha todas as medidas de cada tamanho em centímetros, como 50 ou 50,5.',
        });
        return z.NEVER;
      }
      return result.data;
    }),
  photos: z
    .array(photoEntrySchema, { error: 'Revise as fotos.' })
    .min(1, 'Adicione pelo menos uma foto.')
    .max(maxPhotos, `Use até ${maxPhotos} fotos.`)
    .refine(
      (photos) => photos.filter((p) => p.hero).length <= 1,
      'Escolha uma única foto para o topo.',
    ),
  featured: z.boolean(),
  hidden: z.boolean(),
  reference: z.string().trim(),
});

export type ParsedProductForm = {
  name: string;
  slug: string;
  description: string;
  price: number | null;
  categories: string[];
  variants: { size?: string; color?: string }[];
  sections: { title: string; items: string[] }[];
  measurements: MeasurementRow[];
  photos: PhotoEntry[];
  featured: boolean;
  hidden: boolean;
  reference: string | null;
};

function json(value: FormDataEntryValue | null): unknown {
  if (typeof value !== 'string') return undefined;
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

/**
 * Lê o formulário do painel. As fotos novas são só referenciadas aqui
 * (`file-N`); a action confere e grava os arquivos depois.
 */
export function parseProductForm(
  form: FormData,
): { ok: true; data: ParsedProductForm } | { ok: false; errors: FieldErrors } {
  const text = (key: string) => {
    const value = form.get(key);
    return typeof value === 'string' ? value : '';
  };
  const result = formSchema.safeParse({
    name: text('name'),
    slug: text('slug'),
    description: text('description'),
    price: text('price'),
    categories: form.getAll('categories'),
    sizes: form.getAll('sizes'),
    colors: text('colors'),
    sections: json(form.get('sections')) ?? [],
    measurements: json(form.get('measurements')) ?? [],
    photos: json(form.get('photos')) ?? [],
    featured: form.get('featured') === 'on',
    hidden: form.get('hidden') === 'on',
    reference: text('reference'),
  });
  const errors: FieldErrors = {};
  if (!result.success)
    for (const issue of result.error.issues) {
      const field = issue.path[0] as ProductField;
      errors[field] ??= issue.message;
    }
  const data = result.success ? result.data : null;
  const slug = data ? data.slug || slugify(data.name) : '';
  if (data && !slugPattern.test(slug))
    errors.slug = 'Use apenas letras minúsculas, números e hífens.';
  // "novo" é a página de cadastro em /admin/produtos/novo.
  else if (slug === 'novo') errors.slug = 'Este endereço é reservado.';
  const reference = data?.reference ? safePermalink(data.reference) : null;
  if (data?.reference && !reference)
    errors.reference = 'Use um link HTTPS do Mercado Livre.';
  if (!data || Object.keys(errors).length) return { ok: false, errors };
  const sizes = sizeOptions.filter((size) => data.sizes.includes(size));
  return {
    ok: true,
    data: {
      name: data.name,
      slug,
      description: data.description,
      price: data.price,
      categories: [...new Set(data.categories)],
      variants: buildVariants(sizes, data.colors),
      sections: data.sections,
      measurements: data.measurements,
      photos: data.photos,
      featured: data.featured,
      hidden: data.hidden,
      reference,
    },
  };
}
