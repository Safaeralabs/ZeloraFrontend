import { useEffect, useMemo, useState } from 'react';
import { Gift, Percent, Plus, Ticket, Truck, X } from 'lucide-react';
import { Button, Card, Tag } from '../components/ui/primitives';
import { PageHeader } from '../components/ui/page-header';
import { useNotification } from '../contexts/NotificationContext';
import { api } from '../services/api';
import type { ProductApiItem, PromotionApiItem, PromotionPayload } from '../services/api';

type PromotionTemplate = 'product_discount' | 'buy_x_get_y' | 'order_discount' | 'free_shipping';

const INPUT = 'w-full rounded-xl border border-[rgba(17,17,16,0.12)] bg-white px-3 py-2 text-[13px] text-ink-800 outline-none focus:border-brand-400';

function getPromotionTypeLabel(item: PromotionApiItem): string {
  if (item.scope === 'shipping') return 'Envio gratis';
  if (item.discount_type === 'bundle') return 'Compra X lleva Y';
  if (item.scope === 'order') return 'Descuento en pedido';
  return 'Descuento en productos';
}

function getPromotionValueLabel(item: PromotionApiItem): string {
  if (item.discount_type === 'free_shipping') return 'Gratis';
  if (item.discount_type === 'percentage') return `${item.discount_value}%`;
  if (item.discount_type === 'fixed_amount') return `$${Number(item.discount_value).toLocaleString('es-CO')} COP`;
  if (item.discount_type === 'bundle') return `Compra ${item.buy_x_qty} lleva ${item.get_y_qty}`;
  return '-';
}

function NewPromotionModal({
  products,
  onClose,
  onCreated,
}: {
  products: ProductApiItem[];
  onClose: () => void;
  onCreated: (promotion: PromotionApiItem) => void;
}) {
  const { showError } = useNotification();
  const [step, setStep] = useState<1 | 2>(1);
  const [saving, setSaving] = useState(false);
  const [template, setTemplate] = useState<PromotionTemplate>('product_discount');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [triggerType, setTriggerType] = useState<'automatic' | 'code'>('automatic');
  const [code, setCode] = useState('');
  const [discountValue, setDiscountValue] = useState('10');
  const [minSubtotal, setMinSubtotal] = useState('0');
  const [buyXQty, setBuyXQty] = useState('2');
  const [getYQty, setGetYQty] = useState('1');
  const [appliesTo, setAppliesTo] = useState<'all_products' | 'category' | 'specific_products'>('all_products');
  const [category, setCategory] = useState('');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);

  const isStepOneValid = title.trim().length > 1;

  async function handleSubmit() {
    const parsedDiscountValue = Number(discountValue || '0');
    const parsedMinSubtotal = Number(minSubtotal || '0');
    const parsedBuyX = Number(buyXQty || '0');
    const parsedGetY = Number(getYQty || '0');
    const payload: PromotionPayload = {
      title: title.trim(),
      description: description.trim(),
      trigger_type: triggerType,
      code: triggerType === 'code' ? code.trim() : '',
      is_active: isActive,
      combinable: true,
      priority: 100,
      starts_at: null,
      ends_at: null,
      min_subtotal: parsedMinSubtotal,
      min_qty: 0,
      applies_to: template === 'order_discount' || template === 'free_shipping' ? 'all_products' : appliesTo,
      category: appliesTo === 'category' ? category.trim() : '',
      products: appliesTo === 'specific_products' ? selectedProductIds : [],
      scope: 'product',
      discount_type: 'percentage',
      discount_value: parsedDiscountValue,
      buy_x_qty: 0,
      get_y_qty: 0,
    };

    if (template === 'product_discount') {
      payload.scope = 'product';
      payload.discount_type = 'percentage';
    } else if (template === 'buy_x_get_y') {
      payload.scope = 'product';
      payload.discount_type = 'bundle';
      payload.discount_value = 0;
      payload.buy_x_qty = parsedBuyX;
      payload.get_y_qty = parsedGetY;
    } else if (template === 'order_discount') {
      payload.scope = 'order';
      payload.discount_type = 'percentage';
    } else if (template === 'free_shipping') {
      payload.scope = 'shipping';
      payload.discount_type = 'free_shipping';
      payload.discount_value = 0;
    }

    setSaving(true);
    try {
      const created = await api.createPromotion(payload);
      onCreated(created);
    } catch (error) {
      showError('Promociones', error instanceof Error ? error.message : 'No se pudo crear la promocion.');
    } finally {
      setSaving(false);
    }
  }

  const categories = useMemo(
    () => Array.from(new Set(products.map((item) => item.category).filter(Boolean))),
    [products],
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(17,17,16,0.45)] p-4">
      <div className="w-full max-w-2xl rounded-3xl border border-[rgba(17,17,16,0.08)] bg-[#f5f4ef] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[rgba(17,17,16,0.08)] px-5 py-4">
          <div>
            <p className="text-[16px] font-bold text-ink-900">Crear descuento</p>
            <p className="text-[12px] text-ink-400">{step === 1 ? 'Selecciona el tipo' : 'Configura reglas y alcance'}</p>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-ink-400 transition hover:bg-[rgba(17,17,16,0.06)]">
            <X size={16} />
          </button>
        </div>

        {step === 1 ? (
          <div className="space-y-2 p-4">
            {[
              { id: 'product_discount', icon: Percent, title: 'Descuento en productos', subtitle: 'Aplicar % de descuento en productos o colecciones' },
              { id: 'buy_x_get_y', icon: Gift, title: 'Compra X, lleva Y', subtitle: 'Oferta de volumen para productos elegibles' },
              { id: 'order_discount', icon: Ticket, title: 'Descuento en pedido', subtitle: 'Aplicar % sobre subtotal del pedido' },
              { id: 'free_shipping', icon: Truck, title: 'Envio gratis', subtitle: 'Ofrecer envio gratis por compra' },
            ].map((item) => {
              const Icon = item.icon;
              const selected = template === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTemplate(item.id as PromotionTemplate)}
                  className={`w-full rounded-2xl border px-4 py-3 text-left transition ${
                    selected ? 'border-brand-300 bg-brand-50' : 'border-[rgba(17,17,16,0.08)] bg-white hover:bg-[rgba(17,17,16,0.02)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-[rgba(17,17,16,0.05)] p-2">
                      <Icon size={16} className="text-ink-600" />
                    </div>
                    <div>
                      <p className="text-[13px] font-semibold text-ink-900">{item.title}</p>
                      <p className="text-[12px] text-ink-500">{item.subtitle}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3 p-4">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="space-y-1 text-[11px] font-semibold text-ink-500">
                Nombre
                <input className={INPUT} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: HOT SALE ABRIL" />
              </label>
              <label className="space-y-1 text-[11px] font-semibold text-ink-500">
                Activacion
                <select className={INPUT} value={triggerType} onChange={(e) => setTriggerType(e.target.value as 'automatic' | 'code')}>
                  <option value="automatic">Automatica</option>
                  <option value="code">Con codigo</option>
                </select>
              </label>
            </div>

            {triggerType === 'code' ? (
              <label className="space-y-1 text-[11px] font-semibold text-ink-500">
                Codigo
                <input className={INPUT} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Ej: FIT10" />
              </label>
            ) : null}

            <label className="space-y-1 text-[11px] font-semibold text-ink-500">
              Descripcion (opcional)
              <textarea className={`${INPUT} min-h-[74px]`} value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>

            {template !== 'buy_x_get_y' && template !== 'free_shipping' ? (
              <label className="space-y-1 text-[11px] font-semibold text-ink-500">
                Descuento %
                <input className={INPUT} type="number" min={1} max={100} value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} />
              </label>
            ) : null}

            {template === 'buy_x_get_y' ? (
              <div className="grid gap-3 md:grid-cols-2">
                <label className="space-y-1 text-[11px] font-semibold text-ink-500">
                  Compra X
                  <input className={INPUT} type="number" min={1} value={buyXQty} onChange={(e) => setBuyXQty(e.target.value)} />
                </label>
                <label className="space-y-1 text-[11px] font-semibold text-ink-500">
                  Lleva Y
                  <input className={INPUT} type="number" min={1} value={getYQty} onChange={(e) => setGetYQty(e.target.value)} />
                </label>
              </div>
            ) : null}

            <label className="space-y-1 text-[11px] font-semibold text-ink-500">
              Minimo subtotal (COP)
              <input className={INPUT} type="number" min={0} value={minSubtotal} onChange={(e) => setMinSubtotal(e.target.value)} />
            </label>

            {template === 'product_discount' || template === 'buy_x_get_y' ? (
              <>
                <label className="space-y-1 text-[11px] font-semibold text-ink-500">
                  Aplica a
                  <select className={INPUT} value={appliesTo} onChange={(e) => setAppliesTo(e.target.value as 'all_products' | 'category' | 'specific_products')}>
                    <option value="all_products">Todos los productos</option>
                    <option value="category">Categoria</option>
                    <option value="specific_products">Productos especificos</option>
                  </select>
                </label>
                {appliesTo === 'category' ? (
                  <label className="space-y-1 text-[11px] font-semibold text-ink-500">
                    Categoria
                    <select className={INPUT} value={category} onChange={(e) => setCategory(e.target.value)}>
                      <option value="">Seleccionar categoria</option>
                      {categories.map((item) => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                ) : null}
                {appliesTo === 'specific_products' ? (
                  <label className="space-y-1 text-[11px] font-semibold text-ink-500">
                    Productos
                    <select
                      multiple
                      className={`${INPUT} min-h-[110px]`}
                      value={selectedProductIds}
                      onChange={(e) => setSelectedProductIds(Array.from(e.target.selectedOptions).map((item) => item.value))}
                    >
                      {products.map((item) => (
                        <option key={item.id} value={item.id}>{item.title}</option>
                      ))}
                    </select>
                  </label>
                ) : null}
              </>
            ) : null}

            <label className="flex items-center gap-2 text-[12px] font-medium text-ink-600">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              Activar inmediatamente
            </label>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-[rgba(17,17,16,0.08)] px-5 py-4">
          <Button variant="secondary" onClick={() => (step === 1 ? onClose() : setStep(1))}>Cancelar</Button>
          {step === 1 ? (
            <Button onClick={() => setStep(2)} disabled={!isStepOneValid}>Continuar</Button>
          ) : (
            <Button onClick={() => void handleSubmit()} disabled={saving || !title.trim()}>
              {saving ? 'Guardando...' : 'Crear descuento'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function PromotionsPage() {
  const { showError, showSuccess } = useNotification();
  const [loading, setLoading] = useState(true);
  const [promotions, setPromotions] = useState<PromotionApiItem[]>([]);
  const [products, setProducts] = useState<ProductApiItem[]>([]);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      setLoading(true);
      try {
        const [promoData, productData] = await Promise.all([api.getPromotions(), api.getProducts()]);
        if (!cancelled) {
          setPromotions(promoData);
          setProducts(productData);
        }
      } catch (error) {
        if (!cancelled) showError('Promociones', error instanceof Error ? error.message : 'No se pudieron cargar promociones.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadData();
    return () => { cancelled = true; };
  }, [showError]);

  const activeCount = promotions.filter((item) => item.is_active).length;
  const codeCount = promotions.filter((item) => item.trigger_type === 'code').length;

  async function handleToggle(item: PromotionApiItem) {
    try {
      const updated = await api.updatePromotion(item.id, { is_active: !item.is_active });
      setPromotions((prev) => prev.map((row) => (row.id === item.id ? updated : row)));
      showSuccess(updated.is_active ? 'Promocion activada' : 'Promocion pausada');
    } catch (error) {
      showError('Promociones', error instanceof Error ? error.message : 'No se pudo actualizar.');
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.deletePromotion(id);
      setPromotions((prev) => prev.filter((item) => item.id !== id));
      showSuccess('Promocion eliminada');
    } catch (error) {
      showError('Promociones', error instanceof Error ? error.message : 'No se pudo eliminar.');
    }
  }

  return (
    <div className="page-shell overflow-hidden">
      <div className="page-stack overflow-hidden">
        <PageHeader
          eyebrow="Comercial"
          title="Promociones y descuentos"
          description="Define descuentos de producto, pedido, envio y bundles. El Sales Agent usa estas reglas en checkout automaticamente."
          actions={<Button onClick={() => setShowCreate(true)}><Plus size={14} /> Crear descuento</Button>}
        />

        <div className="grid shrink-0 grid-cols-3 gap-2 md:gap-3">
          <Card className="p-2.5 xl:p-4">
            <p className="truncate text-[10px] font-semibold text-ink-400 xl:text-[11px]">Total promociones</p>
            <p className="mt-1 text-[19px] font-bold text-ink-900 xl:text-[24px]">{promotions.length}</p>
          </Card>
          <Card className="p-2.5 xl:p-4">
            <p className="truncate text-[10px] font-semibold text-ink-400 xl:text-[11px]">Activas</p>
            <p className="mt-1 text-[19px] font-bold text-brand-700 xl:text-[24px]">{activeCount}</p>
          </Card>
          <Card className="p-2.5 xl:p-4">
            <p className="truncate text-[10px] font-semibold text-ink-400 xl:text-[11px]">Con codigo</p>
            <p className="mt-1 text-[19px] font-bold text-ink-900 xl:text-[24px]">{codeCount}</p>
          </Card>
        </div>

        <Card className="min-h-0 flex-1 overflow-auto p-0">
          {loading ? (
            <div className="p-4 text-[13px] text-ink-400">Cargando promociones...</div>
          ) : promotions.length === 0 ? (
            <div className="p-6 text-center text-[13px] text-ink-500">
              No hay promociones creadas todavia.
            </div>
          ) : (
            <div className="divide-y divide-[rgba(17,17,16,0.07)]">
              {promotions.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[13px] font-semibold text-ink-900">{item.title}</p>
                      <Tag text={getPromotionTypeLabel(item)} color="bg-sky-100/70 text-sky-700" />
                      <Tag text={item.is_active ? 'Activa' : 'Pausada'} color={item.is_active ? 'bg-brand-100/70 text-brand-700' : 'bg-ink-100/70 text-ink-500'} />
                    </div>
                    <p className="text-[12px] text-ink-500">
                      Valor: {getPromotionValueLabel(item)} {item.trigger_type === 'code' && item.code ? `| Codigo: ${item.code}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={() => void handleToggle(item)}>
                      {item.is_active ? 'Pausar' : 'Activar'}
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => void handleDelete(item.id)}>
                      Eliminar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {showCreate ? (
        <NewPromotionModal
          products={products}
          onClose={() => setShowCreate(false)}
          onCreated={(created) => {
            setPromotions((prev) => [created, ...prev]);
            setShowCreate(false);
            showSuccess('Promocion creada');
          }}
        />
      ) : null}
    </div>
  );
}

