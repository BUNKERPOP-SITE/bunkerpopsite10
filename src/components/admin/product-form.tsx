'use client';
import Image from 'next/image';
import Link from 'next/link';
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { saveProduct } from '@/app/admin/produtos/actions';
import { categories, formatPrice, slugify } from '@/lib/catalog/model';
import {
  defaultMeasurements,
  maxPhotos,
  measurementColumns,
  sizeOptions,
  type MeasurementKey,
  type MeasurementRow,
  type ManualProductRecord,
} from '@/lib/catalog/manual';
import type { getListingOptions } from '@/lib/catalog/service';
import type {
  PhotoEntry,
  ProductField,
  ProductFormState,
} from '@/lib/catalog/manual-form';
import { convertPhoto, maxUploadBytes } from '@/lib/images/to-webp';

type Photo =
  | { id: string; kind: 'existing'; url: string; alt: string }
  | { id: string; kind: 'new'; blob: Blob; preview: string; alt: string };
type Section = { id: string; title: string; items: string };
type Size = (typeof sizeOptions)[number];
type MeasureRow = { id: string; size: Size } & Record<MeasurementKey, string>;

const formatMeasure = (value: number) => String(value).replace('.', ',');
function toMeasureRows(rows: MeasurementRow[]): MeasureRow[] {
  return rows.map((row) => ({
    id: `measure-${++nextId}`,
    size: row.size,
    chest: formatMeasure(row.chest),
    length: formatMeasure(row.length),
    shoulders: formatMeasure(row.shoulders),
    sleeve: formatMeasure(row.sleeve),
  }));
}

let nextId = 0;
const newId = () => `item-${++nextId}`;

function formatPriceInput(price: number | null) {
  return price === null ? '' : price.toFixed(2).replace('.', ',');
}

function FieldError({
  errors,
  field,
}: {
  errors?: ProductFormState['errors'];
  field: ProductField;
}) {
  const message = errors?.[field];
  return message ? (
    <span className="form-error" id={`${field}-error`}>
      {message}
    </span>
  ) : null;
}

export function ProductForm({
  product,
  listings,
}: {
  listings: Awaited<ReturnType<typeof getListingOptions>>;
  product: ManualProductRecord | null;
}) {
  const [state, formAction, pending] = useActionState(saveProduct, {});
  const [reference, setReference] = useState(product?.reference ?? '');
  const [name, setName] = useState(product?.name ?? '');
  const [slug, setSlug] = useState(product?.slug ?? '');
  const [slugEdited, setSlugEdited] = useState(false);
  const [photos, setPhotos] = useState<Photo[]>(
    () =>
      product?.photos.map((p) => ({ id: newId(), kind: 'existing', ...p })) ??
      [],
  );
  const [heroId, setHeroId] = useState(
    () =>
      photos.find((p) => p.kind === 'existing' && p.url === product?.heroUrl)
        ?.id,
  );
  const [sections, setSections] = useState<Section[]>(
    () =>
      product?.sections.map((s) => ({
        id: newId(),
        title: s.title,
        items: s.items.join('\n'),
      })) ?? [],
  );
  // Peças novas começam com a tabela padrão; as existentes mantêm a delas.
  const [measures, setMeasures] = useState<MeasureRow[]>(() =>
    toMeasureRows(product ? product.measurements : defaultMeasurements),
  );
  const [localError, setLocalError] = useState('');
  const [converting, setConverting] = useState(false);
  const previews = useRef(new Set<string>());

  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const errors = state.errors;
  const describedBy = (field: ProductField) =>
    errors?.[field] ? `${field}-error` : undefined;
  const sizes = new Set(product?.variants.flatMap((v) => v.size ?? []));
  const colors = [
    ...new Set(product?.variants.flatMap((v) => v.color ?? [])),
  ].join(', ');

  async function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])];
    event.target.value = '';
    if (!files.length) return;
    if (photos.length + files.length > maxPhotos) {
      setLocalError(`Use até ${maxPhotos} fotos por peça.`);
      return;
    }
    setLocalError('');
    setConverting(true);
    try {
      const added: Photo[] = [];
      for (const file of files) {
        const blob = await convertPhoto(file);
        const preview = URL.createObjectURL(blob);
        previews.current.add(preview);
        added.push({ id: newId(), kind: 'new', blob, preview, alt: '' });
      }
      setPhotos((current) => [...current, ...added]);
    } catch {
      setLocalError(
        'Não foi possível ler uma das fotos. Use JPEG, PNG, WebP ou HEIC.',
      );
    } finally {
      setConverting(false);
    }
  }

  function movePhoto(index: number, offset: -1 | 1) {
    setPhotos((current) => {
      const next = [...current];
      [next[index], next[index + offset]] = [next[index + offset], next[index]];
      return next;
    });
  }

  function removePhoto(id: string) {
    setPhotos((current) => {
      const photo = current.find((p) => p.id === id);
      if (photo?.kind === 'new') {
        URL.revokeObjectURL(photo.preview);
        previews.current.delete(photo.preview);
      }
      return current.filter((p) => p.id !== id);
    });
  }

  function updateSection(id: string, change: Partial<Section>) {
    setSections((current) =>
      current.map((s) => (s.id === id ? { ...s, ...change } : s)),
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const uploadBytes = photos.reduce(
      (total, p) => total + (p.kind === 'new' ? p.blob.size : 0),
      0,
    );
    if (uploadBytes > maxUploadBytes) {
      setLocalError(
        'As fotos novas passam do limite de envio. Salve com menos fotos novas e adicione as demais depois.',
      );
      return;
    }
    setLocalError('');
    const data = new FormData(event.currentTarget);
    const manifest: PhotoEntry[] = photos.map((photo, index) => {
      const hero = photo.id === heroId ? true : undefined;
      if (photo.kind === 'existing')
        return { kind: 'existing', url: photo.url, alt: photo.alt, hero };
      const field = `file-${index}`;
      const extension = photo.blob.type === 'image/webp' ? 'webp' : 'jpg';
      data.append(field, photo.blob, `foto-${index}.${extension}`);
      return { kind: 'new', file: field, alt: photo.alt, hero };
    });
    data.set('photos', JSON.stringify(manifest));
    data.set(
      'sections',
      JSON.stringify(
        sections
          .map((s) => ({
            title: s.title.trim(),
            items: s.items
              .split('\n')
              .map((item) => item.trim())
              .filter(Boolean),
          }))
          .filter((s) => s.title || s.items.length),
      ),
    );
    data.set(
      'measurements',
      JSON.stringify(
        measures
          .filter((row) =>
            measurementColumns.some(({ key }) => row[key].trim()),
          )
          .map((row) => ({
            size: row.size,
            chest: row.chest,
            length: row.length,
            shoulders: row.shoulders,
            sleeve: row.sleeve,
          })),
      ),
    );
    startTransition(() => formAction(data));
  }

  function updateMeasure(id: string, change: Partial<MeasureRow>) {
    setMeasures((current) =>
      current.map((row) => (row.id === id ? { ...row, ...change } : row)),
    );
  }
  const freeSize = sizeOptions.find(
    (size) => !measures.some((row) => row.size === size),
  );

  return (
    <form className="product-form" onSubmit={submit} noValidate>
      {product && (
        <input type="hidden" name="originalSlug" value={product.slug} />
      )}
      {(state.message || localError) && (
        <p className="admin-message" role="alert">
          {localError || state.message}
        </p>
      )}

      <fieldset className="form-block">
        <legend>Identificação</legend>
        <label>
          Nome da peça
          <input
            name="name"
            required
            maxLength={160}
            value={name}
            aria-invalid={!!errors?.name}
            aria-describedby={describedBy('name')}
            onChange={(e) => {
              setName(e.target.value);
              if (!product && !slugEdited) setSlug(slugify(e.target.value));
            }}
          />
          <FieldError errors={errors} field="name" />
        </label>
        <label>
          Endereço da página
          <span className="field-hint">
            {product
              ? 'O endereço não muda depois de criado, para não quebrar links compartilhados.'
              : 'Gerado a partir do nome. Use letras minúsculas, números e hífens.'}
          </span>
          <input
            name="slug"
            maxLength={120}
            value={slug}
            readOnly={!!product}
            aria-invalid={!!errors?.slug}
            aria-describedby={describedBy('slug')}
            onChange={(e) => {
              setSlug(e.target.value);
              setSlugEdited(true);
            }}
          />
          <FieldError errors={errors} field="slug" />
        </label>
        <label>
          Descrição
          <textarea
            name="description"
            rows={5}
            maxLength={5000}
            defaultValue={product?.description}
            aria-invalid={!!errors?.description}
            aria-describedby={describedBy('description')}
          />
          <FieldError errors={errors} field="description" />
        </label>
        <label>
          Valor (R$)
          <span className="field-hint">
            Opcional. Exemplo: 89,90. O site mostra o valor, mas não recebe
            pedidos.
          </span>
          <input
            name="price"
            inputMode="decimal"
            autoComplete="off"
            defaultValue={formatPriceInput(product?.price ?? null)}
            aria-invalid={!!errors?.price}
            aria-describedby={describedBy('price')}
          />
          <FieldError errors={errors} field="price" />
        </label>
      </fieldset>

      <fieldset className="form-block">
        <legend>Fotos</legend>
        <p className="field-hint">
          A primeira foto é a capa. As fotos são reduzidas e convertidas no seu
          navegador antes do envio. Descreva cada uma para quem usa leitor de
          tela. A foto marcada substitui a escolha anterior da loja. Sem
          seleção, o topo usa a capa da primeira peça em destaque.
        </p>
        {photos.length > 0 && (
          <ol className="photo-list">
            {photos.map((photo, index) => (
              <li key={photo.id}>
                <Image
                  src={photo.kind === 'existing' ? photo.url : photo.preview}
                  alt=""
                  width={96}
                  height={96}
                  unoptimized
                />
                <label>
                  Descrição da foto {index + 1}
                  {index === 0 && ' (capa)'}
                  <input
                    value={photo.alt}
                    maxLength={300}
                    required
                    onChange={(e) =>
                      setPhotos((current) =>
                        current.map((p) =>
                          p.id === photo.id ? { ...p, alt: e.target.value } : p,
                        ),
                      )
                    }
                  />
                </label>
                <div className="photo-actions">
                  <label className="inline-check">
                    <input
                      type="checkbox"
                      checked={heroId === photo.id}
                      onChange={(event) =>
                        setHeroId(event.target.checked ? photo.id : undefined)
                      }
                    />
                    Usar no topo da página inicial
                    <span className="sr-only">, foto {index + 1}</span>
                  </label>
                  <button
                    type="button"
                    className="text-button"
                    disabled={index === 0}
                    onClick={() => movePhoto(index, -1)}
                  >
                    Subir<span className="sr-only"> foto {index + 1}</span>
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    disabled={index === photos.length - 1}
                    onClick={() => movePhoto(index, 1)}
                  >
                    Descer<span className="sr-only"> foto {index + 1}</span>
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => removePhoto(photo.id)}
                  >
                    Remover<span className="sr-only"> foto {index + 1}</span>
                  </button>
                </div>
              </li>
            ))}
          </ol>
        )}
        <label className="file-picker">
          <span className="button button-dark">
            {converting ? 'Preparando fotos…' : 'Adicionar fotos'}
          </span>
          <input
            className="sr-only"
            type="file"
            accept="image/*"
            multiple
            disabled={converting || photos.length >= maxPhotos}
            aria-describedby={describedBy('photos')}
            onChange={addPhotos}
          />
        </label>
        <FieldError errors={errors} field="photos" />
      </fieldset>

      <fieldset className="form-block">
        <legend>Organização</legend>
        <fieldset aria-describedby={describedBy('categories')}>
          <legend>Categorias</legend>
          <div className="check-grid">
            {categories.map((c) => (
              <label key={c.slug}>
                <input
                  type="checkbox"
                  name="categories"
                  value={c.slug}
                  defaultChecked={product?.categories.includes(c.slug)}
                />
                {c.name}
              </label>
            ))}
          </div>
          <FieldError errors={errors} field="categories" />
        </fieldset>
        <fieldset aria-describedby={describedBy('sizes')}>
          <legend>Tamanhos</legend>
          <div className="check-grid">
            {sizeOptions.map((size) => (
              <label key={size}>
                <input
                  type="checkbox"
                  name="sizes"
                  value={size}
                  defaultChecked={sizes.has(size)}
                />
                {size}
              </label>
            ))}
          </div>
          <FieldError errors={errors} field="sizes" />
        </fieldset>
        <label>
          Cores
          <span className="field-hint">
            Separe por vírgula. Cada tamanho marcado vale para todas as cores.
          </span>
          <input
            name="colors"
            placeholder="Ex.: Preto, Branco"
            defaultValue={colors}
            aria-invalid={!!errors?.colors}
            aria-describedby={describedBy('colors')}
          />
          <FieldError errors={errors} field="colors" />
        </label>
        <div className="check-grid">
          <label>
            <input
              type="checkbox"
              name="featured"
              defaultChecked={product?.featured}
            />
            Destaque na página inicial
          </label>
          <label>
            <input
              type="checkbox"
              name="hidden"
              defaultChecked={product?.hidden}
            />
            Ocultar da vitrine
          </label>
        </div>
      </fieldset>

      <fieldset className="form-block">
        <legend>Ficha da peça</legend>
        <p className="field-hint">
          Blocos que abrem e fecham na página do produto, como modelo, cuidados
          e garantia. O primeiro aparece aberto. Escreva um item por linha.
        </p>
        {sections.map((section, index) => (
          <div className="section-editor" key={section.id}>
            <label>
              Título do bloco {index + 1}
              <input
                value={section.title}
                maxLength={80}
                onChange={(e) =>
                  updateSection(section.id, { title: e.target.value })
                }
              />
            </label>
            <label>
              Itens do bloco {index + 1}
              <textarea
                rows={4}
                value={section.items}
                onChange={(e) =>
                  updateSection(section.id, { items: e.target.value })
                }
              />
            </label>
            <button
              type="button"
              className="text-button"
              onClick={() =>
                setSections((current) =>
                  current.filter((s) => s.id !== section.id),
                )
              }
            >
              Remover bloco {index + 1}
            </button>
          </div>
        ))}
        <button
          type="button"
          className="button button-dark"
          disabled={sections.length >= 10}
          onClick={() =>
            setSections((current) => [
              ...current,
              { id: newId(), title: '', items: '' },
            ])
          }
        >
          Adicionar bloco
        </button>
        <FieldError errors={errors} field="sections" />
      </fieldset>

      <fieldset
        className="form-block"
        aria-describedby={describedBy('measurements')}
      >
        <legend>Tabela de medidas</legend>
        <p className="field-hint">
          Medidas em centímetros, como 50 ou 50,5. Aparece na página da peça.
          Remova a tabela se a peça não tiver medidas confirmadas.
        </p>
        {measures.length > 0 && (
          <div className="measure-editor">
            <table>
              <thead>
                <tr>
                  <th scope="col">Tamanho</th>
                  {measurementColumns.map((column) => (
                    <th scope="col" key={column.key}>
                      {column.label}
                    </th>
                  ))}
                  <th scope="col">
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {measures.map((row, index) => (
                  <tr key={row.id}>
                    <td>
                      <select
                        aria-label={`Tamanho da linha ${index + 1}`}
                        value={row.size}
                        onChange={(e) =>
                          updateMeasure(row.id, {
                            size: e.target.value as Size,
                          })
                        }
                      >
                        {sizeOptions.map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                      </select>
                    </td>
                    {measurementColumns.map((column) => (
                      <td key={column.key}>
                        <input
                          aria-label={`${column.label} do tamanho ${row.size}`}
                          inputMode="decimal"
                          autoComplete="off"
                          value={row[column.key]}
                          onChange={(e) =>
                            updateMeasure(row.id, {
                              [column.key]: e.target.value,
                            })
                          }
                        />
                      </td>
                    ))}
                    <td>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() =>
                          setMeasures((current) =>
                            current.filter((r) => r.id !== row.id),
                          )
                        }
                      >
                        Remover
                        <span className="sr-only"> tamanho {row.size}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="admin-toolbar">
          <button
            type="button"
            className="button button-dark"
            disabled={!freeSize}
            onClick={() =>
              freeSize &&
              setMeasures((current) => [
                ...current,
                {
                  id: `measure-${++nextId}`,
                  size: freeSize,
                  chest: '',
                  length: '',
                  shoulders: '',
                  sleeve: '',
                },
              ])
            }
          >
            Adicionar tamanho
          </button>
          <button
            type="button"
            className="text-button"
            onClick={() => setMeasures(toMeasureRows(defaultMeasurements))}
          >
            Usar tabela padrão
          </button>
          {measures.length > 0 && (
            <button
              type="button"
              className="text-button"
              onClick={() => setMeasures([])}
            >
              Remover tabela
            </button>
          )}
        </div>
        <FieldError errors={errors} field="measurements" />
      </fieldset>

      <fieldset className="form-block">
        <legend>Controle interno</legend>
        {listings === null && (
          <p role="alert">
            Não foi possível carregar os anúncios. Você pode preencher o link
            manualmente.
          </p>
        )}
        {listings && listings.length > 0 && (
          <label>
            Anúncio do Mercado Livre
            <span className="field-hint">
              A seleção preenche o link abaixo. Preço e disponibilidade
              correspondem à última sincronização.
            </span>
            <select
              value={listings.find((item) => item.url === reference)?.id ?? ''}
              onChange={(event) => {
                const item = listings.find(
                  (item) => item.id === event.target.value,
                );
                setReference(item?.url ?? '');
              }}
            >
              <option value="">Informar link manualmente</option>
              {listings.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.id} · {formatPrice(item.price)}
                  {!item.available && ' · Indisponível'}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Link do anúncio no Mercado Livre
          <span className="field-hint">
            Opcional. Quando preenchido, a página da peça mostra o botão “Ver no
            Mercado Livre”.
          </span>
          <input
            name="reference"
            type="url"
            inputMode="url"
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            aria-invalid={!!errors?.reference}
            aria-describedby={describedBy('reference')}
          />
          <FieldError errors={errors} field="reference" />
        </label>
      </fieldset>

      <div className="admin-toolbar">
        <button
          className="button button-primary"
          disabled={pending || converting}
        >
          {pending ? 'Salvando…' : 'Salvar peça'}
        </button>
        <Link className="text-button" href="/admin/produtos">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
