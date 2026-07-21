import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { AlertTriangle, CheckCircle2, Copy, ImagePlus, Loader2, Package, Pencil, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { getProductAvailableUnits } from '../data/ecommerce';
import { Button, Card, Tag } from '../components/ui/primitives';
import { PageHeader } from '../components/ui/page-header';
import { CropModal } from '../components/ui/crop-modal';
import type { PriceType, Product, ProductVariant } from '../types';
import { api } from '../services/api';
import type {
  ProductApiItem,
  ProductPayload,
  ProductRelationApiItem,
  ProductRelationPayload,
  ProductRelationUpdatePayload,
  ProductVariantPayload,
  PromotionApiItem,
} from '../services/api';
import { useNotification } from '../contexts/NotificationContext';

/* ─── helpers ─── */

const CURRENCIES = [
  { code: 'COP', label: 'COP — Peso colombiano' },
  { code: 'USD', label: 'USD — Dólar estadounidense' },
  { code: 'EUR', label: 'EUR — Euro' },
  { code: 'MXN', label: 'MXN — Peso mexicano' },
  { code: 'BRL', label: 'BRL — Real brasileño' },
  { code: 'ARS', label: 'ARS — Peso argentino' },
  { code: 'CLP', label: 'CLP — Peso chileno' },
  { code: 'PEN', label: 'PEN — Sol peruano' },
  { code: 'VES', label: 'VES — Bolívar venezolano' },
  { code: 'GBP', label: 'GBP — Libra esterlina' },
];

function getCurrency(product: Product): string {
  return (product.attributes?.currency as string) || 'COP';
}

function formatPrice(value: number, currency = 'COP') {
  if (value <= 0) return 'A cotizar';
  try {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency,
      maximumFractionDigits: ['COP', 'CLP', 'ARS'].includes(currency) ? 0 : 2,
    }).format(value);
  } catch {
    return `${value.toLocaleString('es-CO')} ${currency}`;
  }
}

function getPriceTypeLabel(type: PriceType) {
  if (type === 'fixed') return 'Precio fijo';
  if (type === 'variable') return 'Precio variable';
  return 'Cotización';
}

function newVariant(): ProductVariant {
  return {
    id: `v-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    sku: '',
    name: '',
    price: 0,
    cost: 0,
    stock: 0,
    reserved: 0,
    durationMinutes: 0,
    capacity: 0,
    deliveryMode: 'not_applicable',
  };
}

function newOffer(): Product {
  return {
    id: `offer-${Date.now()}`,
    title: '',
    brand: '',
    category: '',
    description: '',
    offerType: 'physical',
    priceType: 'fixed',
    serviceMode: 'not_applicable',
    requiresBooking: false,
    requiresShipping: true,
    serviceDurationMinutes: 0,
    capacity: 0,
    fulfillmentNotes: '',
    attributes: {},
    status: 'draft',
    images: [],
    tags: [],
    updatedAt: new Date().toISOString(),
    variants: [newVariant()],
  };
}

const DEFAULT_CATEGORIES = [
  'Ropa', 'Calzado', 'Accesorios', 'Belleza', 'Cuidado personal',
  'Hogar', 'Tecnologia', 'Mascotas', 'Salud y bienestar',
  'Alimentos y bebidas',
];

const QUICK_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Única'];
const RELATION_TYPE_LABELS: Record<ProductRelationApiItem['relation_type'], string> = {
  combina_con: 'Combina con',
  bundle_con: 'Bundle con',
  alternativa_premium: 'Alternativa premium',
  alternativa_barata: 'Alternativa barata',
  similar_a: 'Similar a',
  evita_con: 'Evita con',
};

// What each connection type means for the merchant, plus how the Sales Agent
// uses it in the chat. Shown inline so configuring is self-explanatory.
const RELATION_TYPE_META: Record<
  ProductRelationApiItem['relation_type'],
  { hint: string; agent: string }
> = {
  combina_con: {
    hint: 'Se usan juntos (ej. camisa + pantalón).',
    agent: 'El agente lo ofrece como complemento cuando el cliente lleva este producto.',
  },
  bundle_con: {
    hint: 'Se venden como paquete o combo.',
    agent: 'El agente lo ofrece como combo junto a este producto.',
  },
  alternativa_premium: {
    hint: 'La versión mejor / más cara del producto.',
    agent: 'El agente la ofrece como mejora (upsell) si el cliente busca más calidad.',
  },
  alternativa_barata: {
    hint: 'La versión más económica del producto.',
    agent: 'El agente la ofrece si el cliente duda por el precio.',
  },
  similar_a: {
    hint: 'Un producto parecido, misma categoría.',
    agent: 'El agente lo ofrece si el cliente quiere ver más opciones.',
  },
  evita_con: {
    hint: 'No deberían venderse juntos.',
    agent: 'El agente evita recomendar ambos en la misma compra.',
  },
};

function getProductStatusLabel(status: Product['status']) {
  if (status === 'active') return 'Activo';
  if (status === 'draft') return 'Borrador';
  return 'Archivado';
}

function getProductStatusColor(status: Product['status']) {
  if (status === 'active') return 'bg-brand-100/70 text-brand-700';
  if (status === 'draft') return 'bg-amber-100/70 text-amber-700';
  return 'bg-ink-100/80 text-ink-500';
}

interface ProductRecommendationSignals {
  isBestseller: boolean;
  popularityScore: number;
  occasion: string[];
  style: string;
}

function isPromotionActiveNow(promotion: PromotionApiItem) {
  if (!promotion.is_active) return false;
  const now = Date.now();
  const startsAt = promotion.starts_at ? new Date(promotion.starts_at).getTime() : null;
  const endsAt = promotion.ends_at ? new Date(promotion.ends_at).getTime() : null;
  if (startsAt && now < startsAt) return false;
  if (endsAt && now > endsAt) return false;
  return true;
}

function promotionAppliesToProduct(promotion: PromotionApiItem, product: Product) {
  if (promotion.scope !== 'product') return false;
  if (promotion.applies_to === 'all_products') return true;
  if (promotion.applies_to === 'category') {
    return String(promotion.category || '').trim().toLowerCase() === String(product.category || '').trim().toLowerCase();
  }
  return (promotion.products || []).includes(product.id);
}

function copyOffer(product: Product): Product {
  const idSuffix = `${Date.now()}`.slice(-5);
  return {
    ...product,
    id: `offer-copy-${idSuffix}`,
    title: `${product.title} (Copia)`,
    updatedAt: new Date().toISOString(),
    variants: product.variants.map((v, idx) => ({
      ...v,
      id: `v-copy-${idSuffix}-${idx}`,
      sku: `${v.sku}-COPY`,
    })),
  };
}

function mapApiVariantToUi(variant: ProductApiItem['variants'][number]): ProductVariant {
  return {
    id: variant.id,
    sku: variant.sku,
    name: variant.name,
    price: variant.price,
    cost: variant.cost ?? 0,
    stock: variant.stock,
    reserved: variant.reserved,
    durationMinutes: variant.duration_minutes ?? 0,
    capacity: variant.capacity ?? 0,
    deliveryMode: variant.delivery_mode ?? 'not_applicable',
    metadata: variant.metadata ?? {},
  };
}

function mapApiProductToUi(product: ProductApiItem): Product {
  return {
    id: product.id,
    title: product.title,
    brand: product.brand,
    category: product.category,
    description: product.description ?? '',
    offerType: product.offer_type,
    priceType: product.price_type,
    serviceMode: product.service_mode ?? 'not_applicable',
    requiresBooking: product.requires_booking ?? false,
    requiresShipping: product.requires_shipping ?? true,
    serviceDurationMinutes: product.service_duration_minutes ?? 0,
    capacity: product.capacity ?? 0,
    fulfillmentNotes: product.fulfillment_notes ?? '',
    attributes: product.attributes ?? {},
    status: product.status,
    images: product.images ?? [],
    tags: product.tags ?? [],
    updatedAt: product.updated_at,
    variants: product.variants.map(mapApiVariantToUi),
  };
}

function mapUiVariantToPayload(variant: ProductVariant): ProductVariantPayload {
  return {
    id: variant.id.startsWith('v-') ? undefined : variant.id,
    sku: variant.sku,
    name: variant.name,
    price: variant.price,
    cost: variant.cost,
    stock: variant.stock,
    reserved: variant.reserved,
    duration_minutes: variant.durationMinutes,
    capacity: variant.capacity,
    delivery_mode: variant.deliveryMode,
    metadata: variant.metadata ?? {},
  };
}

function mapUiProductToPayload(product: Product): ProductPayload {
  return {
    title: product.title,
    brand: product.brand,
    category: product.category,
    description: product.description,
    offer_type: product.offerType,
    price_type: product.priceType,
    service_mode: product.serviceMode,
    requires_booking: product.requiresBooking,
    // No manual toggle for this anymore — a pure service never ships,
    // physical/hybrid offers do.
    requires_shipping: product.offerType !== 'service',
    service_duration_minutes: product.serviceDurationMinutes,
    capacity: product.capacity,
    fulfillment_notes: product.fulfillmentNotes,
    attributes: product.attributes ?? {},
    images: product.images.slice(0, 5),
    tags: product.tags,
    status: product.status,
    is_active: product.status !== 'archived',
    variants: product.variants.map(mapUiVariantToPayload),
  };
}

function getPromotion(product: Product) {
  return (product.attributes?.promotion as {
    title?: string;
    type?: 'percentage' | 'fixed';
    value?: number;
    active?: boolean;
  } | undefined) ?? {};
}

function setPromotion(product: Product, patch: Record<string, unknown>): Product {
  return {
    ...product,
    attributes: { ...(product.attributes ?? {}), promotion: { ...getPromotion(product), ...patch } },
  };
}

function formatPromotionLabel(product: Product) {
  const promo = getPromotion(product);
  if (!promo.active || !promo.value) return '';
  return promo.type === 'fixed' ? `-$${promo.value.toLocaleString('es-CO')}` : `-${promo.value}%`;
}

type OfferValidationResult = {
  isValid: boolean;
  title?: string;
  category?: string;
  variants?: string;
  variantName: Record<number, string>;
  variantSku: Record<number, string>;
};

function validateOfferDraft(draft: Product): OfferValidationResult {
  const variantName: Record<number, string> = {};
  const variantSku: Record<number, string> = {};
  let title: string | undefined;
  let category: string | undefined;
  let variants: string | undefined;

  if (!draft.title.trim()) title = 'El nombre del producto es obligatorio.';
  if (!draft.category.trim()) category = 'Selecciona o crea una categoría.';
  if (draft.variants.length === 0) variants = 'Agrega al menos una variante.';

  draft.variants.forEach((variant, idx) => {
    if (!variant.name.trim()) variantName[idx] = 'Nombre de variante obligatorio.';
    if (!variant.sku.trim()) variantSku[idx] = 'SKU obligatorio.';
  });

  const isValid =
    !title &&
    !category &&
    !variants &&
    Object.keys(variantName).length === 0 &&
    Object.keys(variantSku).length === 0;

  return { isValid, title, category, variants, variantName, variantSku };
}

/* ─── Toggle switch ─── */
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${checked ? 'bg-brand-500' : 'bg-[rgba(17,17,16,0.15)]'}`}
    >
      <span className={`pointer-events-none inline-block h-4 w-4 translate-y-0 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : 'translate-x-0'}`} />
    </button>
  );
}

/* ─── OfferEditor ─── */
interface OfferEditorProps {
  product: Product;
  categories: string[];
  products: Product[];
  productTitles: Record<string, string>;
  relations: ProductRelationApiItem[];
  recommendationSignals?: ProductRecommendationSignals;
  liveProductPromotions: PromotionApiItem[];
  onClose: () => void;
  onSave: (product: Product) => Promise<void>;
  onCreateRelation: (payload: ProductRelationPayload) => Promise<ProductRelationApiItem>;
  onUpdateRelation: (id: string, payload: ProductRelationUpdatePayload) => Promise<ProductRelationApiItem>;
  onDeleteRelation: (id: string) => Promise<void>;
}

function OfferEditor({
  product,
  categories,
  products,
  productTitles,
  relations,
  recommendationSignals,
  liveProductPromotions,
  onClose,
  onSave,
  onCreateRelation,
  onUpdateRelation,
  onDeleteRelation,
}: OfferEditorProps) {
  const [draft, setDraft] = useState<Product>(product);
  const [tagsInput, setTagsInput] = useState(product.tags.join(', '));
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropIndex, setCropIndex] = useState<number | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [attemptedSave, setAttemptedSave] = useState(false);
  const [relationTargetId, setRelationTargetId] = useState('');
  const [relationType, setRelationType] = useState<ProductRelationApiItem['relation_type']>('combina_con');
  const [relationError, setRelationError] = useState('');
  const [creatingRelation, setCreatingRelation] = useState(false);
  const [editingRelationId, setEditingRelationId] = useState<string | null>(null);
  const [editRelationType, setEditRelationType] = useState<ProductRelationApiItem['relation_type']>('combina_con');
  const [updatingRelationId, setUpdatingRelationId] = useState<string | null>(null);
  const [deletingRelationId, setDeletingRelationId] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [pendingSlot, setPendingSlot] = useState<number | null>(null);
  const aiPhotoInputRef = useRef<HTMLInputElement>(null);
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const { showSuccess, showError } = useNotification();

  const promo = getPromotion(draft);
  const relatedToDraft = relations.filter(
    (relation) => relation.source_product === draft.id || relation.target_product === draft.id,
  );
  const relationCandidates = products.filter((item) => item.id !== draft.id && item.status !== 'archived');
  const canEditRelations = !draft.id.startsWith('offer-');

  async function handleCreateRelation() {
    if (!canEditRelations) {
      setRelationError('Guarda el producto primero para poder crear conexiones.');
      return;
    }
    if (!relationTargetId) {
      setRelationError('Selecciona un producto relacionado.');
      return;
    }

    setRelationError('');
    setCreatingRelation(true);
    try {
      await onCreateRelation({
        source_product: draft.id,
        target_product: relationTargetId,
        relation_type: relationType,
      });
      setRelationTargetId('');
    } catch (error) {
      setRelationError(error instanceof Error ? error.message : 'No se pudo crear la conexión.');
    } finally {
      setCreatingRelation(false);
    }
  }

  async function handleDeleteRelation(id: string) {
    setDeletingRelationId(id);
    try {
      await onDeleteRelation(id);
    } finally {
      setDeletingRelationId((current) => (current === id ? null : current));
    }
  }

  function beginEditRelation(relation: ProductRelationApiItem) {
    setEditingRelationId(relation.id);
    setEditRelationType(relation.relation_type);
    setRelationError('');
  }

  function cancelEditRelation() {
    setEditingRelationId(null);
    setRelationError('');
  }

  async function handleUpdateRelation(id: string) {
    setRelationError('');
    setUpdatingRelationId(id);
    try {
      await onUpdateRelation(id, {
        relation_type: editRelationType,
      });
      setEditingRelationId(null);
    } catch (error) {
      setRelationError(error instanceof Error ? error.message : 'No se pudo actualizar la conexión.');
    } finally {
      setUpdatingRelationId((current) => (current === id ? null : current));
    }
  }

  function appendImage(url: string) {
    setDraft((prev) => ({ ...prev, images: [...prev.images, url].slice(0, 5) }));
  }

  function updateImage(index: number, url: string) {
    setDraft((prev) => ({
      ...prev,
      images: prev.images.map((item, i) => (i === index ? url : item)),
    }));
  }

  function handleSlotClick(index: number) {
    if (draft.images[index]) return; // filled slot — actions are shown separately
    setPendingSlot(index);
    imageInputRef.current?.click();
  }

  function handleFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || pendingSlot === null) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCropSrc(reader.result as string);
      setCropIndex(pendingSlot);
      setPendingSlot(null);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function removeImage(index: number) {
    setDraft((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
  }

  function makeImagePrimary(index: number) {
    setDraft((prev) => {
      const target = prev.images[index];
      if (!target) return prev;
      return { ...prev, images: [target, ...prev.images.filter((_, i) => i !== index)] };
    });
  }

  function openExistingImageCrop(index: number) {
    const src = draft.images[index];
    if (!src) return;
    setCropSrc(src);
    setCropIndex(index);
  }

  async function handleCropApply(croppedFile: File) {
    if (cropIndex === null) return;
    setUploadingImage(true);
    try {
      const uploaded = await api.uploadProductImage(croppedFile);
      if (cropIndex >= draft.images.length) appendImage(uploaded.url);
      else updateImage(cropIndex, uploaded.url);
      setCropSrc(null);
      setCropIndex(null);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'No se pudo subir la imagen.');
    } finally {
      setUploadingImage(false);
    }
  }

  function handleCropCancel() {
    setCropSrc(null);
    setCropIndex(null);
  }

  async function handleAnalyzePhotoSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setAnalyzingPhoto(true);
    try {
      const result = await api.analyzeProductPhoto(file);
      if (!result.ok) {
        showError('Foto de producto', result.message || 'No pudimos analizar la foto. Intenta con otra.');
        return;
      }
      setDraft((prev) => ({
        ...prev,
        title: result.title || prev.title,
        category: result.category || prev.category,
        description: result.description || prev.description,
        images: result.image_url ? [...prev.images, result.image_url].slice(0, 5) : prev.images,
      }));
      showSuccess('Foto analizada', 'Revisa los datos antes de guardar — puedes editar cualquier campo.');
    } catch (error) {
      showError('Foto de producto', error instanceof Error ? error.message : 'No pudimos analizar la foto. Intenta con otra.');
    } finally {
      setAnalyzingPhoto(false);
    }
  }

  function updateVariant(idx: number, patch: Partial<ProductVariant>) {
    setDraft((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) => (i === idx ? { ...v, ...patch } : v)),
    }));
  }

  function removeVariant(idx: number) {
    setDraft((prev) => ({ ...prev, variants: prev.variants.filter((_, i) => i !== idx) }));
  }

  // Shared fields (price, cost, stock, delivery mode...) inherited from the
  // most recent variant so adding a new size/talla doesn't start every field
  // at zero — `reserved` is deliberately excluded since it's live inventory
  // state for an existing SKU, not a template default.
  function templateFromLastVariant(): Partial<ProductVariant> {
    const last = draft.variants[draft.variants.length - 1];
    if (!last) return {};
    return {
      price: last.price,
      cost: last.cost,
      stock: last.stock,
      capacity: last.capacity,
      durationMinutes: last.durationMinutes,
      deliveryMode: last.deliveryMode,
    };
  }

  function copyVariant(idx: number) {
    const original = draft.variants[idx];
    if (!original) return;
    const cloned: ProductVariant = {
      ...original,
      id: `v-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      sku: original.sku ? `${original.sku}-2` : '',
    };
    setDraft((prev) => ({
      ...prev,
      variants: [...prev.variants.slice(0, idx + 1), cloned, ...prev.variants.slice(idx + 1)],
    }));
  }

  function addQuickVariant(size: string) {
    const slug = (draft.title || 'PRD').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    const v: ProductVariant = {
      ...newVariant(),
      ...templateFromLastVariant(),
      name: size,
      sku: `${slug}-${size.replace(/\s+/g, '')}-${Date.now().toString().slice(-3)}`,
    };
    setDraft((prev) => ({ ...prev, variants: [...prev.variants, v] }));
  }

  function handleCreateCategory() {
    const next = window.prompt('Nueva categoría:', draft.category || '');
    if (!next) return;
    const val = next.trim();
    if (val) setDraft((prev) => ({ ...prev, category: val }));
  }

  const validation = useMemo(() => validateOfferDraft(draft), [draft]);
  const shouldShowErrors = attemptedSave;

  async function handleSave() {
    setAttemptedSave(true);
    if (!validation.isValid) return;
    setSaving(true);
    try {
      await onSave({
        ...draft,
        tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
        updatedAt: new Date().toISOString(),
      });
    } finally {
      setSaving(false);
    }
  }

  const INPUT = 'w-full rounded-xl border border-[rgba(17,17,16,0.10)] bg-white px-3 py-2.5 text-[13px] text-ink-800 outline-none focus:border-brand-400 transition';
  const LABEL = 'block space-y-1.5 text-[11px] font-semibold text-ink-500';

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* backdrop */}
      <div
        className="flex-1"
        style={{ background: 'rgba(17,17,16,0.55)' }}
        onClick={onClose}
      />

      {/* drawer */}
      <div
        className="relative flex h-full w-full max-w-3xl flex-col overflow-hidden"
        style={{ borderLeft: '1px solid rgba(17,17,16,0.08)', background: '#f5f4ef' }}
      >
        {/* header */}
        <div className="shrink-0 flex items-center justify-between border-b border-[rgba(17,17,16,0.08)] px-5 py-4">
          <div>
            <p className="text-[15px] font-bold text-ink-900" style={{ letterSpacing: '-0.01em' }}>
              {product.title ? 'Editar producto' : 'Nuevo producto'}
            </p>
            <p className="text-[12px] text-ink-400">Completa la información para publicarlo en tu catálogo.</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-ink-400 hover:bg-[rgba(17,17,16,0.06)] hover:text-ink-700 text-lg leading-none"
          >
            ×
          </button>
        </div>

        {/* scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <div className="space-y-4 pb-24">

            {/* ── Card 1: Información del producto ── */}
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-[13px] font-bold text-ink-900">Información del producto</p>
                <select
                  value={draft.status}
                  onChange={(e) => setDraft((prev) => ({ ...prev, status: e.target.value as Product['status'] }))}
                  className="rounded-full border border-[rgba(17,17,16,0.10)] bg-white px-3 py-1.5 text-[11px] font-semibold text-ink-700 outline-none"
                >
                  <option value="active">Activo</option>
                  <option value="draft">Borrador</option>
                  <option value="archived">Archivado</option>
                </select>
              </div>

              <div className="space-y-3">
                <label className={LABEL}>
                  Nombre del producto
                  <input
                    value={draft.title}
                    onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="Ej: Camiseta Oversized Negra"
                    className={`${INPUT} ${shouldShowErrors && validation.title ? 'border-red-300 bg-red-50/40 focus:border-red-400' : ''}`}
                  />
                  {shouldShowErrors && validation.title ? (
                    <span className="text-[11px] font-medium text-red-600">{validation.title}</span>
                  ) : null}
                </label>

                <label className={LABEL}>
                  Descripción
                  <textarea
                    value={draft.description}
                    onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Ej: Camiseta oversized en algodón peinado, corte relajado, ideal para uso diario."
                    rows={3}
                    className={`${INPUT} resize-none`}
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className={LABEL}>
                    Marca
                    <input
                      value={draft.brand}
                      onChange={(e) => setDraft((prev) => ({ ...prev, brand: e.target.value }))}
                      placeholder="Ej: Nike, propia, sin marca"
                      className={INPUT}
                    />
                  </label>

                  <label className={LABEL}>
                    Categoría
                    <div className="flex gap-2">
                      <select
                        value={draft.category}
                        onChange={(e) => setDraft((prev) => ({ ...prev, category: e.target.value }))}
                        className={`${INPUT} ${shouldShowErrors && validation.category ? 'border-red-300 bg-red-50/40 focus:border-red-400' : ''}`}
                      >
                        <option value="">Selecciona</option>
                        {categories.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleCreateCategory}
                        className="shrink-0 rounded-xl border border-[rgba(17,17,16,0.10)] bg-white px-3 text-[11px] font-semibold text-ink-600 hover:bg-[rgba(17,17,16,0.04)]"
                      >
                        + Nueva
                      </button>
                    </div>
                    {shouldShowErrors && validation.category ? (
                      <span className="text-[11px] font-medium text-red-600">{validation.category}</span>
                    ) : null}
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className={LABEL}>
                    Modelo de precio
                    <select
                      value={draft.priceType}
                      onChange={(e) => setDraft((prev) => ({ ...prev, priceType: e.target.value as PriceType }))}
                      className={INPUT}
                    >
                      <option value="fixed">Precio fijo</option>
                      <option value="variable">Precio variable</option>
                      <option value="quote_required">Cotización requerida</option>
                    </select>
                    <span className="text-[10px] font-normal text-ink-400">
                      {draft.priceType === 'fixed' && 'El cliente ve un valor cerrado por variante.'}
                      {draft.priceType === 'variable' && 'El valor puede cambiar según el plan o alcance.'}
                      {draft.priceType === 'quote_required' && 'La venta pasa primero por propuesta comercial.'}
                    </span>
                  </label>

                  <label className={LABEL}>
                    Moneda
                    <select
                      value={getCurrency(draft)}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          attributes: { ...(prev.attributes ?? {}), currency: e.target.value },
                        }))
                      }
                      className={INPUT}
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>{c.label}</option>
                      ))}
                    </select>
                    <span className="text-[10px] font-normal text-ink-400">
                      Se aplica a todas las variantes.
                    </span>
                  </label>

                  <label className={LABEL}>
                    Etiquetas
                    <input
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      placeholder="verano, bestseller, nuevo"
                      className={INPUT}
                    />
                    <span className="text-[10px] font-normal text-ink-400">Separadas por coma</span>
                  </label>
                </div>
              </div>
            </Card>

            {/* ── Card 2: Galería ── */}
            <Card className="p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[13px] font-bold text-ink-900">Galería de imágenes</p>
                  <p className="mt-0.5 text-[11px] text-ink-400">Hasta 5 imágenes. La primera se usa como portada.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => aiPhotoInputRef.current?.click()}
                    disabled={analyzingPhoto || draft.images.length >= 5}
                    className="flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50/70 px-3 py-1.5 text-[11px] font-semibold text-brand-600 transition hover:bg-brand-100 disabled:opacity-50"
                  >
                    {analyzingPhoto ? (
                      <>
                        <Loader2 size={12} className="animate-spin" /> Analizando...
                      </>
                    ) : (
                      <>
                        <Sparkles size={12} /> Analizar foto con IA
                      </>
                    )}
                  </button>
                  <span className="rounded-full bg-[rgba(17,17,16,0.05)] px-2.5 py-1 text-[10px] font-semibold text-ink-500">
                    {draft.images.length}/5
                  </span>
                </div>
              </div>
              <p className="mb-3 text-[11px] text-ink-400">
                Sube una foto del producto y la IA sugiere nombre, categoría y descripción — tú los revisas antes de guardar.
              </p>

              {/* hidden file inputs */}
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileInputChange}
              />
              <input
                ref={aiPhotoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleAnalyzePhotoSelected(e)}
              />

              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                {Array.from({ length: 5 }).map((_, index) => {
                  const image = draft.images[index];
                  const isPrimary = index === 0 && Boolean(image);
                  return (
                    <div key={index} className="flex flex-col gap-1.5">
                      {image ? (
                        /* Filled slot */
                        <div className="relative overflow-hidden rounded-xl border border-[rgba(17,17,16,0.09)] bg-[rgba(17,17,16,0.025)]" style={{ aspectRatio: '4/5' }}>
                          <img
                            src={image}
                            alt={`${draft.title || 'producto'} ${index + 1}`}
                            className="h-full w-full object-cover"
                          />
                          {isPrimary ? (
                            <span className="absolute left-1.5 top-1.5 rounded-full bg-brand-500 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                              Portada
                            </span>
                          ) : null}
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/40 opacity-0 transition-opacity hover:opacity-100">
                            <button
                              onClick={() => openExistingImageCrop(index)}
                              className="rounded-lg bg-white px-2 py-1 text-[10px] font-semibold text-ink-800"
                            >
                              Recortar
                            </button>
                            {!isPrimary ? (
                              <button
                                onClick={() => makeImagePrimary(index)}
                                className="rounded-lg bg-brand-500/90 px-2 py-1 text-[10px] font-semibold text-white"
                              >
                                Principal
                              </button>
                            ) : null}
                            <button
                              onClick={() => removeImage(index)}
                              className="rounded-lg bg-red-500/90 px-2 py-1 text-[10px] font-semibold text-white"
                            >
                              Quitar
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Empty slot — click to upload */
                        <button
                          type="button"
                          onClick={() => handleSlotClick(index)}
                          disabled={draft.images.length >= 5 && index >= draft.images.length}
                          className="flex flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-dashed border-[rgba(17,17,16,0.14)] bg-[rgba(17,17,16,0.02)] text-ink-400 transition hover:border-brand-300 hover:bg-brand-50/50 hover:text-brand-500"
                          style={{ aspectRatio: '4/5' }}
                        >
                          <ImagePlus size={16} />
                          <span className="text-[9px] font-semibold leading-tight text-center px-1">
                            {index === 0 ? 'Portada' : 'Agregar'}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              {uploadingImage ? (
                <div className="mt-3 flex items-center gap-2 text-[12px] text-ink-400">
                  <Loader2 size={13} className="animate-spin" />
                  Subiendo imagen...
                </div>
              ) : null}
            </Card>

            {/* ── Card 3: Variantes ── */}
            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-[13px] font-bold text-ink-900">Variantes del producto</p>
                  <p className="mt-0.5 text-[11px] text-ink-400">Cada variante tiene su propio SKU, precio y stock.</p>
                </div>
                <button
                  onClick={() => setDraft((prev) => ({ ...prev, variants: [...prev.variants, { ...newVariant(), ...templateFromLastVariant() }] }))}
                  className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-100"
                >
                  + Agregar
                </button>
              </div>
              {shouldShowErrors && validation.variants ? (
                <p className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700">
                  {validation.variants}
                </p>
              ) : null}

              <div className="space-y-3">
                {draft.variants.map((variant, idx) => (
                  <div key={variant.id} className="rounded-xl border border-[rgba(17,17,16,0.09)] bg-white p-3.5">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-[11px] font-bold text-ink-600 uppercase tracking-wide">
                        Variante #{idx + 1}
                      </p>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => copyVariant(idx)}
                          title="Duplicar variante"
                          className="rounded-lg border border-[rgba(17,17,16,0.09)] p-1.5 text-ink-400 transition hover:bg-[rgba(17,17,16,0.05)] hover:text-ink-700"
                        >
                          <Copy size={12} />
                        </button>
                        {draft.variants.length > 1 ? (
                          <button
                            onClick={() => removeVariant(idx)}
                            className="rounded-lg border border-red-200/70 p-1.5 text-red-400 transition hover:bg-red-50"
                          >
                            <Trash2 size={12} />
                          </button>
                        ) : null}
                      </div>
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <label className={LABEL}>
                        Nombre de la variante
                        <input
                          value={variant.name}
                          onChange={(e) => updateVariant(idx, { name: e.target.value })}
                          placeholder="Ej: Talla M / Negro"
                          className={`${INPUT} ${shouldShowErrors && validation.variantName[idx] ? 'border-red-300 bg-red-50/40 focus:border-red-400' : ''}`}
                        />
                        {shouldShowErrors && validation.variantName[idx] ? (
                          <span className="text-[11px] font-medium text-red-600">{validation.variantName[idx]}</span>
                        ) : null}
                      </label>
                      <label className={LABEL}>
                        SKU interno
                        <input
                          value={variant.sku}
                          onChange={(e) => updateVariant(idx, { sku: e.target.value })}
                          placeholder="CAM-M-NEG-001"
                          className={`${INPUT} ${shouldShowErrors && validation.variantSku[idx] ? 'border-red-300 bg-red-50/40 focus:border-red-400' : ''}`}
                        />
                        {shouldShowErrors && validation.variantSku[idx] ? (
                          <span className="text-[11px] font-medium text-red-600">{validation.variantSku[idx]}</span>
                        ) : null}
                      </label>
                      <label className={LABEL}>
                        Precio ({getCurrency(draft)})
                        <input
                          type="number"
                          min={0}
                          value={variant.price}
                          onChange={(e) => updateVariant(idx, { price: Number(e.target.value) })}
                          placeholder="85000"
                          className={INPUT}
                        />
                      </label>
                      <label className={LABEL}>
                        Costo interno
                        <input
                          type="number"
                          min={0}
                          value={variant.cost}
                          onChange={(e) => updateVariant(idx, { cost: Number(e.target.value) })}
                          placeholder="0"
                          className={INPUT}
                        />
                      </label>
                      <label className={LABEL}>
                        Stock disponible
                        <input
                          type="number"
                          min={0}
                          value={variant.stock}
                          onChange={(e) => updateVariant(idx, { stock: Number(e.target.value) })}
                          placeholder="10"
                          className={INPUT}
                        />
                      </label>
                      <label className={LABEL}>
                        Unidades reservadas
                        <input
                          type="number"
                          min={0}
                          value={variant.reserved}
                          onChange={(e) => updateVariant(idx, { reserved: Number(e.target.value) })}
                          placeholder="0"
                          className={INPUT}
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              {/* Quick size chips */}
              <div className="mt-3 border-t border-[rgba(17,17,16,0.06)] pt-3">
                <p className="mb-2 text-[11px] font-semibold text-ink-400">Agregar talla rápida</p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_SIZES.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => addQuickVariant(size)}
                      className="rounded-full border border-[rgba(17,17,16,0.10)] bg-white px-3 py-1.5 text-[11px] font-semibold text-ink-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            </Card>

            {/* ── Card 4: Promoción ── */}
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[13px] font-bold text-ink-900">Promoción o descuento</p>
                  <p className="mt-0.5 text-[11px] text-ink-400">Opcional. Se mostrará en el catálogo si está activa.</p>
                </div>
                <Toggle
                  checked={Boolean(promo.active)}
                  onChange={(val) => setDraft((prev) => setPromotion(prev, { active: val }))}
                />
              </div>

              {promo.active ? (
                <div className="mt-4 space-y-3">
                  <label className={LABEL}>
                    Título de la promoción
                    <input
                      value={promo.title ?? ''}
                      onChange={(e) => setDraft((prev) => setPromotion(prev, { title: e.target.value }))}
                      placeholder="Ej: Oferta de lanzamiento, 2x1, Liquidación"
                      className={INPUT}
                    />
                  </label>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-ink-500">Tipo de descuento</p>
                      <div className="flex gap-2">
                        {[
                          { value: 'percentage', label: '%' },
                          { value: 'fixed', label: '$' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setDraft((prev) => setPromotion(prev, { type: opt.value }))}
                            className={`flex-1 rounded-xl border py-2.5 text-sm font-bold transition ${
                              (promo.type ?? 'percentage') === opt.value
                                ? 'border-brand-400 bg-brand-50 text-brand-700'
                                : 'border-[rgba(17,17,16,0.10)] bg-white text-ink-600 hover:border-[rgba(17,17,16,0.18)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className={LABEL}>
                      Valor del descuento
                      <input
                        type="number"
                        min={0}
                        value={promo.value ?? 0}
                        onChange={(e) => setDraft((prev) => setPromotion(prev, { value: Number(e.target.value) }))}
                        placeholder={promo.type === 'fixed' ? '5000' : '15'}
                        className={INPUT}
                      />
                    </label>
                  </div>

                  {promo.value ? (
                    <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 border border-brand-200 px-3 py-1.5">
                      <span className="text-[12px] font-bold text-brand-700">
                        {promo.type === 'fixed'
                          ? `-$${(promo.value ?? 0).toLocaleString('es-CO')}`
                          : `-${promo.value}%`}
                      </span>
                      <span className="text-[11px] text-brand-600">{promo.title || 'Descuento activo'}</span>
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="mt-3 text-[12px] text-ink-400">Sin promoción activa para este producto.</p>
              )}
            </Card>

            {/* ── Card 5: Conexiones y recomendación ── */}
            <Card className="p-5">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <p className="text-[13px] font-bold text-ink-900">Conexiones entre productos</p>
                  <p className="mt-0.5 text-[11px] text-ink-500">Cómo se relaciona este producto con los demás del catálogo.</p>
                </div>
                <Tag text={`${relatedToDraft.length} conexiones`} color="bg-ink-100/70 text-ink-600" />
              </div>

              <div className="rounded-2xl border border-[rgba(17,17,16,0.08)] bg-white p-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.10em] text-ink-400">Señales que usa el motor (backend)</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-xl border border-[rgba(17,17,16,0.08)] bg-white px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.10em] text-ink-400">Popularidad</p>
                    <p className="mt-0.5 text-[12px] font-semibold text-ink-800">
                      {recommendationSignals?.isBestseller ? 'Bestseller' : 'Normal'} · Score: {(recommendationSignals?.popularityScore ?? 0).toFixed(2)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[rgba(17,17,16,0.08)] bg-white px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.10em] text-ink-400">Promociones activas</p>
                    <p className="mt-0.5 text-[12px] font-semibold text-ink-800">{liveProductPromotions.length} aplicables</p>
                  </div>
                </div>
                <div className="mt-2 space-y-1.5 text-[11px] text-ink-600">
                  <p>Ocasiones: {recommendationSignals?.occasion?.length ? recommendationSignals.occasion.slice(0, 3).join(' · ') : 'Sin ocasiones definidas'}</p>
                  <p>Estilo: {(recommendationSignals?.style || '').trim() || 'Sin estilo definido'}</p>
                </div>
              </div>

              <div className="mt-3 space-y-1.5">
                <div className="rounded-xl border border-[rgba(17,17,16,0.08)] bg-white p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.10em] text-ink-400">Agregar conexión</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_190px_auto]">
                    <select
                      value={relationTargetId}
                      onChange={(e) => setRelationTargetId(e.target.value)}
                      disabled={!canEditRelations || creatingRelation}
                      className={`${INPUT} py-2 text-[12px]`}
                    >
                      <option value="">Producto relacionado</option>
                      {relationCandidates.map((item) => (
                        <option key={item.id} value={item.id}>{item.title}</option>
                      ))}
                    </select>
                    <select
                      value={relationType}
                      onChange={(e) => setRelationType(e.target.value as ProductRelationApiItem['relation_type'])}
                      disabled={!canEditRelations || creatingRelation}
                      className={`${INPUT} py-2 text-[12px]`}
                    >
                      {Object.entries(RELATION_TYPE_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => void handleCreateRelation()}
                      disabled={!canEditRelations || creatingRelation}
                      className="rounded-full bg-brand-500 px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-brand-600 disabled:opacity-50"
                    >
                      {creatingRelation ? '...' : 'Agregar'}
                    </button>
                  </div>
                  {/* Inline explanation of the selected type + what the agent does with it */}
                  <div className="mt-2 rounded-lg bg-[rgba(17,17,16,0.03)] px-2.5 py-2">
                    <p className="text-[11px] text-ink-600">{RELATION_TYPE_META[relationType].hint}</p>
                    <p className="mt-0.5 text-[11px] font-medium text-brand-600">{RELATION_TYPE_META[relationType].agent}</p>
                  </div>
                  <p className="mt-1.5 text-[10px] text-ink-400">La conexión funciona en ambos sentidos: no necesitas configurarla también en el otro producto.</p>
                  {relationError ? <p className="mt-2 text-[11px] font-medium text-red-600">{relationError}</p> : null}
                  {!canEditRelations ? (
                    <p className="mt-2 text-[11px] text-ink-500">Guarda el producto para habilitar conexiones.</p>
                  ) : null}
                </div>
                {relatedToDraft.length > 0 ? (
                  relatedToDraft.slice(0, 6).map((relation) => {
                    const counterpart = relation.source_product === draft.id ? relation.target_product : relation.source_product;
                    const isEditing = editingRelationId === relation.id;
                    return (
                      <div key={relation.id} className="rounded-xl border border-[rgba(17,17,16,0.08)] bg-white px-3 py-2 text-[12px]">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink-700">{productTitles[counterpart] || 'Producto relacionado'}</p>
                            {!isEditing ? <p className="text-[11px] text-ink-500">{RELATION_TYPE_LABELS[relation.relation_type]}</p> : null}
                          </div>
                          {!isEditing ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => beginEditRelation(relation)}
                                className="rounded-lg border border-[rgba(17,17,16,0.14)] p-1 text-ink-500 transition hover:bg-[rgba(17,17,16,0.06)]"
                                title="Editar conexion"
                              >
                                <Pencil size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteRelation(relation.id)}
                                disabled={deletingRelationId === relation.id}
                                className="rounded-lg border border-red-200/70 p-1 text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                                title="Eliminar conexion"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          ) : null}
                        </div>
                        {isEditing ? (
                          <div className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                            <select
                              value={editRelationType}
                              onChange={(e) => setEditRelationType(e.target.value as ProductRelationApiItem['relation_type'])}
                              className={`${INPUT} py-2 text-[12px]`}
                            >
                              {Object.entries(RELATION_TYPE_LABELS).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => void handleUpdateRelation(relation.id)}
                              disabled={updatingRelationId === relation.id}
                              className="rounded-full bg-brand-500 px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-brand-600 disabled:opacity-50"
                            >
                              {updatingRelationId === relation.id ? '...' : 'Guardar'}
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditRelation}
                              className="rounded-full border border-[rgba(17,17,16,0.14)] px-3 py-2 text-[11px] font-semibold text-ink-600 transition hover:bg-[rgba(17,17,16,0.04)]"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : null}
                      </div>
                    );
                  })
                ) : (
                  <p className="rounded-xl border border-dashed border-[rgba(17,17,16,0.14)] bg-[rgba(17,17,16,0.02)] px-3 py-2 text-[11px] text-ink-500">
                    Este producto aún no tiene conexiones definidas.
                  </p>
                )}
                {liveProductPromotions.length > 0 ? (
                  <div className="rounded-xl border border-[rgba(17,17,16,0.08)] bg-white px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.10em] text-ink-400">Promos aplicables</p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {liveProductPromotions.slice(0, 3).map((promotion) => (
                        <Tag key={promotion.id} text={promotion.title} color="bg-brand-100/60 text-brand-700" />
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </Card>

            {/* ── Card 6: Logística ── */}
            <Card className="p-5">
              <p className="mb-4 text-[13px] font-bold text-ink-900">Logística de entrega</p>

              <div className="space-y-4">
                <label className={LABEL}>
                  Notas logísticas
                  <textarea
                    value={draft.fulfillmentNotes}
                    onChange={(e) => setDraft((prev) => ({ ...prev, fulfillmentNotes: e.target.value }))}
                    rows={3}
                    placeholder="Ej: Despacho desde bodega central en 24-48h. Retiro disponible en Bogotá."
                    className={`${INPUT} resize-none`}
                  />
                </label>
              </div>
            </Card>

          </div>
        </div>

        {/* ── Floating action bar ── */}
        <div
          className="absolute bottom-0 left-0 right-0 z-10 px-5 pb-5 pt-10 pointer-events-none"
          style={{ background: 'linear-gradient(to top, #f5f4ef 65%, transparent)' }}
        >
          <div className="pointer-events-auto flex items-center justify-between gap-3">
            <div className="min-h-[20px]">
              {shouldShowErrors && !validation.isValid ? (
                <p className="text-[11px] font-medium text-red-700">
                  Revisa los campos marcados para guardar el producto.
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[rgba(17,17,16,0.12)] bg-white px-5 py-2.5 text-[13px] font-semibold text-ink-700 shadow-sm transition hover:bg-white"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving || uploadingImage}
              className="inline-flex items-center gap-2 rounded-full bg-brand-500 px-5 py-2.5 text-[13px] font-semibold text-white shadow-card transition hover:bg-brand-600 disabled:opacity-50"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : null}
              {saving ? 'Guardando...' : 'Guardar producto'}
            </button>
          </div>
        </div>
      </div>

      {cropSrc ? (
        <CropModal
          src={cropSrc}
          aspect={4 / 5}
          shape="rect"
          title="Imagen del producto"
          onApply={handleCropApply}
          onCancel={handleCropCancel}
        />
      ) : null}
    </div>
  );
}

/* ─── ProductsPage ─── */
export function ProductsPage() {
  const { showError, showSuccess } = useNotification();
  const [products, setProducts] = useState<Product[]>([]);
  const [productRelations, setProductRelations] = useState<ProductRelationApiItem[]>([]);
  const [promotions, setPromotions] = useState<PromotionApiItem[]>([]);
  const [productSignals, setProductSignals] = useState<Record<string, ProductRecommendationSignals>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set([...DEFAULT_CATEGORIES, ...products.map((p) => p.category).filter(Boolean)]))],
    [products]
  );
  const [category, setCategory] = useState<string>('all');

  const filteredProducts = products.filter((product) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      product.title.toLowerCase().includes(q) ||
      product.brand.toLowerCase().includes(q) ||
      product.tags.some((tag) => tag.toLowerCase().includes(q));
    const matchesCategory = category === 'all' || product.category === category;
    return matchesSearch && matchesCategory;
  });

  const summary = useMemo(() => ({
    total: products.length,
    active: products.filter((p) => p.status === 'active').length,
    outOfStock: products.filter((p) => getProductAvailableUnits(p) <= 0).length,
  }), [products]);
  const productTitles = useMemo(
    () => Object.fromEntries(products.map((item) => [item.id, item.title])),
    [products],
  );
  const productConnectionSummary = useMemo(() => {
    const summaryByProduct: Record<string, { count: number; labels: string[] }> = {};

    productRelations.forEach((relation) => {
      [relation.source_product, relation.target_product].forEach((productId) => {
        const label = RELATION_TYPE_LABELS[relation.relation_type];
        const current = summaryByProduct[productId] ?? { count: 0, labels: [] };
        const nextLabels = current.labels.includes(label) ? current.labels : [...current.labels, label];
        summaryByProduct[productId] = { count: current.count + 1, labels: nextLabels };
      });
    });

    return summaryByProduct;
  }, [productRelations]);
  const livePromotionsByProduct = useMemo(() => {
    const result: Record<string, PromotionApiItem[]> = {};

    products.forEach((product) => {
      result[product.id] = promotions.filter(
        (promotion) => isPromotionActiveNow(promotion) && promotionAppliesToProduct(promotion, product),
      );
    });

    return result;
  }, [products, promotions]);

  useEffect(() => {
    let cancelled = false;
    async function loadProducts() {
      setLoading(true);
      try {
        const [data, relations, activePromotions] = await Promise.all([
          api.getProducts(),
          api.getProductRelations().catch(() => []),
          api.getPromotions({ scope: 'product', is_active: true }).catch(() => []),
        ]);
        if (!cancelled) {
          setProducts(data.map(mapApiProductToUi));
          setProductRelations(relations);
          setPromotions(activePromotions.filter(isPromotionActiveNow));
          setProductSignals(
            Object.fromEntries(
              data.map((item) => [
                item.id,
                {
                  isBestseller: Boolean(item.is_bestseller),
                  popularityScore: Number(item.popularity_score ?? 0),
                  occasion: item.occasion ?? [],
                  style: item.style ?? '',
                },
              ]),
            ),
          );
        }
      } catch (error) {
        if (!cancelled) showError('Catálogo', error instanceof Error ? error.message : 'No se pudo cargar el catálogo.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadProducts();
    return () => { cancelled = true; };
  }, [showError]);

  async function handleSaveProduct(product: Product) {
    try {
      const payload = mapUiProductToPayload(product);
      const isPersisted = !product.id.startsWith('offer-');
      const saved = isPersisted
        ? await api.updateProduct(product.id, payload)
        : await api.createProduct(payload);
      const next = mapApiProductToUi(saved);
      setProducts((prev) => {
        const exists = prev.some((item) => item.id === next.id);
        return exists ? prev.map((item) => (item.id === next.id ? next : item)) : [next, ...prev];
      });
      setSelectedProduct(null);
      showSuccess('Producto guardado');
    } catch (error) {
      showError('Catálogo', error instanceof Error ? error.message : 'No se pudo guardar el producto.');
      throw error; // re-throw so OfferEditor's saving state resets
    }
  }

  async function handleDeleteProduct(id: string) {
    try {
      if (!id.startsWith('offer-')) await api.deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      showSuccess('Producto eliminado');
    } catch (error) {
      showError('Catálogo', error instanceof Error ? error.message : 'No se pudo eliminar el producto.');
    }
  }

  async function handleCreateRelation(payload: ProductRelationPayload) {
    try {
      const relation = await api.createProductRelation(payload);
      setProductRelations((prev) => [relation, ...prev.filter((item) => item.id !== relation.id)]);
      showSuccess('Conexión guardada');
      return relation;
    } catch (error) {
      showError('Conexiones', error instanceof Error ? error.message : 'No se pudo crear la conexión.');
      throw error;
    }
  }

  async function handleUpdateRelation(id: string, payload: ProductRelationUpdatePayload) {
    try {
      const relation = await api.updateProductRelation(id, payload);
      setProductRelations((prev) => prev.map((item) => (item.id === relation.id ? relation : item)));
      showSuccess('Conexión actualizada');
      return relation;
    } catch (error) {
      showError('Conexiones', error instanceof Error ? error.message : 'No se pudo actualizar la conexión.');
      throw error;
    }
  }

  async function handleDeleteRelation(id: string) {
    try {
      await api.deleteProductRelation(id);
      setProductRelations((prev) => prev.filter((relation) => relation.id !== id));
      showSuccess('Conexión eliminada');
    } catch (error) {
      showError('Conexiones', error instanceof Error ? error.message : 'No se pudo eliminar la conexión.');
      throw error;
    }
  }

  return (
    <div className="page-shell overflow-hidden">
      <div className="page-stack overflow-hidden">
        <PageHeader
          eyebrow="Tu tienda"
          title="Catálogo"
          description="Gestiona tus productos, con variantes, stock y logística de envío."
          actions={
            <Button variant="primary" onClick={() => setSelectedProduct(newOffer())}>
              <Plus size={14} /> Agregar producto
            </Button>
          }
        />

        {loading ? (
          <Card className="shrink-0 p-4 text-[13px] text-ink-400">Cargando catálogo...</Card>
        ) : null}

        <div className="grid shrink-0 grid-cols-3 gap-2 md:gap-3">
          {[
            { label: 'Productos', value: summary.total, tone: 'bg-sky-100/70 text-sky-600', icon: Package },
            { label: 'Activos', value: summary.active, tone: 'bg-brand-100/70 text-brand-700', icon: CheckCircle2 },
            { label: 'Sin stock', value: summary.outOfStock, tone: 'bg-amber-100/70 text-amber-600', icon: AlertTriangle },
          ].map((item) => (
            <Card key={item.label} className="p-2 xl:p-3">
              <div className="flex items-center justify-between gap-1">
                <p className="truncate text-[10px] font-semibold text-ink-400 xl:text-[11px]">{item.label}</p>
                <div className={`hidden shrink-0 rounded-lg p-1.5 xl:block ${item.tone}`}>
                  <item.icon size={14} />
                </div>
              </div>
              <p className="mt-1 text-[19px] font-bold text-ink-900 xl:mt-1.5 xl:text-[24px]">{item.value}</p>
            </Card>
          ))}
        </div>

        <Card className="shrink-0 p-2.5 xl:p-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11.5px] font-semibold text-ink-700 xl:text-[12px]">Filtrar catálogo</p>
            <p className="rounded-full bg-[rgba(17,17,16,0.05)] px-2.5 py-1 text-[10px] font-semibold text-ink-500">
              {filteredProducts.length} de {products.length}
            </p>
          </div>
          <div className="mt-2 grid grid-cols-1 gap-2 lg:grid-cols-[minmax(0,1.5fr)_170px_auto]">
            <div className="flex min-w-0 items-center gap-2 rounded-2xl border border-[rgba(17,17,16,0.10)] bg-white px-3 py-2">
              <Search size={13} className="shrink-0 text-ink-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nombre, marca o tag..."
                className="w-full bg-transparent text-[13px] text-ink-700 outline-none placeholder:text-ink-300"
              />
            </div>
            <div className="grid grid-cols-[1fr_auto] gap-2 lg:contents">
              <label className="flex min-w-0 items-center gap-2 rounded-2xl border border-[rgba(17,17,16,0.08)] bg-white px-3 py-2">
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">Categoría</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-w-0 bg-transparent text-[12px] font-medium text-ink-700 outline-none"
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>{item === 'all' ? 'Todas' : item}</option>
                  ))}
                </select>
              </label>
              <button
                onClick={() => { setSearch(''); setCategory('all'); }}
                className="shrink-0 rounded-full border border-[rgba(17,17,16,0.08)] px-3 py-2 text-[11px] font-semibold text-ink-500 transition hover:bg-[rgba(17,17,16,0.04)]"
              >
                Limpiar
              </button>
            </div>
          </div>
        </Card>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          <div className="grid gap-2.5 lg:grid-cols-2 2xl:grid-cols-3">
            {filteredProducts.map((product) => {
              const relationSummary = productConnectionSummary[product.id];
              return (
              <Card key={product.id} className="overflow-hidden">
                <div className="grid grid-cols-[76px_1fr] gap-0 xl:grid-cols-[92px_1fr]">
                  <div className="h-full min-h-[100px] rounded-l-3xl xl:min-h-[128px]" style={{ background: 'rgba(17,17,16,0.05)' }}>
                    {product.images[0] ? (
                      <img src={product.images[0]} alt={product.title} className="h-full w-full rounded-l-3xl object-cover" />
                    ) : null}
                  </div>
                  <div className="space-y-2 p-2.5 xl:space-y-2.5 xl:p-3">
                    <div className="flex flex-wrap items-center gap-1">
                      <Tag text={getPriceTypeLabel(product.priceType)} color="bg-ink-100/60 text-ink-500" />
                      <Tag text={getProductStatusLabel(product.status)} color={getProductStatusColor(product.status)} />
                      {formatPromotionLabel(product) ? (
                        <Tag text={formatPromotionLabel(product)} color="bg-brand-100/70 text-brand-700" />
                      ) : null}
                      {product.requiresShipping && <Tag text="Despacho" color="bg-sky-50/80 text-sky-600" />}
                    </div>
                    <div>
                      <p className="text-[12.5px] font-bold text-ink-900 xl:text-[13px]" style={{ letterSpacing: '-0.01em' }}>{product.title}</p>
                      <p className="text-[11px] text-ink-400 xl:text-[12px]">{product.brand} · {product.category}</p>
                    </div>
                    <p className="line-clamp-2 text-[10.5px] leading-snug text-ink-500 xl:text-[11px]">{product.fulfillmentNotes}</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="rounded-2xl border border-[rgba(17,17,16,0.06)] bg-[rgba(17,17,16,0.025)] px-2 py-1.5 xl:px-2.5 xl:py-2">
                        <p className="lab-stat-label">Stock</p>
                        <p className="mt-0.5 text-[11px] font-bold text-ink-800 xl:text-[12px]">
                          {getProductAvailableUnits(product)} und disp.
                        </p>
                      </div>
                      <div className="rounded-2xl border border-[rgba(17,17,16,0.06)] bg-[rgba(17,17,16,0.025)] px-2 py-1.5 xl:px-2.5 xl:py-2">
                        <p className="lab-stat-label">Precio · <span className="font-bold">{getCurrency(product)}</span></p>
                        <p className="mt-0.5 text-[11px] font-bold text-ink-800 xl:text-[12px]">
                          {formatPrice(product.variants[0]?.price ?? 0, getCurrency(product))}
                        </p>
                      </div>
                    </div>
                    <div className="rounded-2xl border border-[rgba(17,17,16,0.06)] bg-[rgba(17,17,16,0.025)] px-2 py-1.5 xl:px-2.5 xl:py-2">
                      <p className="lab-stat-label">Conexiones de catálogo</p>
                      <p className="mt-0.5 text-[11px] font-bold text-ink-800 xl:text-[12px]">
                        {relationSummary?.count ?? 0} relacionadas
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-[10.5px] text-ink-500 xl:text-[11px]">
                        {relationSummary?.labels.length ? relationSummary.labels.slice(0, 2).join(' · ') : 'Sin conexiones'}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap gap-1">
                        {product.tags.slice(0, 3).map((tag) => (
                          <Tag key={tag} text={tag} color="bg-ink-100/60 text-ink-500" />
                        ))}
                      </div>
                      <div className="flex items-center gap-1 self-end sm:self-auto">
                        <button
                          onClick={() => setSelectedProduct(product)}
                          className="rounded-xl border border-[rgba(17,17,16,0.08)] p-1.5 text-ink-400 transition hover:bg-[rgba(17,17,16,0.06)] hover:text-ink-700"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => { setProducts((prev) => [copyOffer(product), ...prev]); showSuccess('Producto duplicado'); }}
                          className="rounded-xl border border-[rgba(17,17,16,0.08)] p-1.5 text-ink-400 transition hover:bg-[rgba(17,17,16,0.06)] hover:text-ink-700"
                        >
                          <Copy size={13} />
                        </button>
                        <button
                          onClick={() => void handleDeleteProduct(product.id)}
                          className="rounded-xl border border-red-200/60 p-1.5 text-red-400 transition hover:bg-red-50/60"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            );
            })}
          </div>
        </div>
      </div>

      {selectedProduct && (
        <OfferEditor
          product={selectedProduct}
          categories={categories.filter((item) => item !== 'all')}
          products={products}
          productTitles={productTitles}
          relations={productRelations}
          recommendationSignals={productSignals[selectedProduct.id]}
          liveProductPromotions={livePromotionsByProduct[selectedProduct.id] ?? []}
          onClose={() => setSelectedProduct(null)}
          onSave={handleSaveProduct}
          onCreateRelation={handleCreateRelation}
          onUpdateRelation={handleUpdateRelation}
          onDeleteRelation={handleDeleteRelation}
        />
      )}
    </div>
  );
}
