import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import type { ProductApiItem } from '../services/api';
import { Card } from '../components/ui/primitives';

interface LineItemDraft {
  key: string;
  product_id: string;
  variant_id: string;
  title: string;
  sku: string;
  quantity: number;
  unit_price: number;
  discount: number;
  offer_type: string;
}

interface ContactOption {
  id: string;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
}

function formatCop(value: number) {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(value);
}

export function OrderCreatePage() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  // Customer
  const [customerName, setCustomerName] = useState('');
  const [contactId, setContactId] = useState<string | null>(null);
  const [contactSearch, setContactSearch] = useState('');
  const [contacts, setContacts] = useState<ContactOption[]>([]);
  const [showContactResults, setShowContactResults] = useState(false);

  // Products
  const [products, setProducts] = useState<ProductApiItem[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [showProductPicker, setShowProductPicker] = useState(false);

  // Line items
  const [lineItems, setLineItems] = useState<LineItemDraft[]>([]);

  // Order details
  const [orderKind, setOrderKind] = useState<'purchase' | 'booking' | 'quote_request'>('purchase');
  const [channel, setChannel] = useState<'ecommerce' | 'whatsapp' | 'instagram' | 'web' | 'app'>('ecommerce');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [notes, setNotes] = useState('');
  const [shippingCost, setShippingCost] = useState(0);
  const [discountTotal, setDiscountTotal] = useState(0);

  // Booking
  const [scheduledFor, setScheduledFor] = useState('');
  const [serviceLocation, setServiceLocation] = useState('');

  // Shipping address
  const [addressName, setAddressName] = useState('');
  const [address1, setAddress1] = useState('');
  const [addressCity, setAddressCity] = useState('');
  const [addressPhone, setAddressPhone] = useState('');

  // Load products
  useEffect(() => {
    api.getProducts().then(setProducts).catch(() => {});
  }, []);

  // Search contacts
  useEffect(() => {
    if (!contactSearch.trim()) { setContacts([]); return; }
    const timer = setTimeout(async () => {
      try {
        const results = await api.getUsers(contactSearch);
        setContacts(results.map((c: { id: string; nombre: string; apellido: string; email: string; telefono: string }) => ({
          id: c.id, nombre: c.nombre, apellido: c.apellido, email: c.email, telefono: c.telefono,
        })));
        setShowContactResults(true);
      } catch { setContacts([]); }
    }, 300);
    return () => clearTimeout(timer);
  }, [contactSearch]);

  const addProduct = useCallback((product: ProductApiItem, variantIndex: number) => {
    const variant = product.variants[variantIndex];
    if (!variant) return;
    setLineItems(prev => [...prev, {
      key: `${variant.id}-${Date.now()}`,
      product_id: product.id,
      variant_id: variant.id,
      title: `${product.title} - ${variant.name}`,
      sku: variant.sku,
      quantity: 1,
      unit_price: variant.price,
      discount: 0,
      offer_type: product.offer_type,
    }]);
    setShowProductPicker(false);
    setProductSearch('');
  }, []);

  const updateLineItem = (key: string, field: keyof LineItemDraft, value: string | number) => {
    setLineItems(prev => prev.map(li => li.key === key ? { ...li, [field]: value } : li));
  };

  const removeLineItem = (key: string) => {
    setLineItems(prev => prev.filter(li => li.key !== key));
  };

  // Computed
  const subtotal = lineItems.reduce((sum, li) => sum + (li.unit_price * li.quantity - li.discount), 0);
  const total = subtotal - discountTotal + shippingCost;

  const filteredProducts = products.filter(p => {
    const q = productSearch.toLowerCase();
    return !q || p.title.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) ||
      p.variants.some(v => v.sku.toLowerCase().includes(q) || v.name.toLowerCase().includes(q));
  });

  const handleSubmit = async () => {
    if (lineItems.length === 0 && !orderKind) return;
    setSaving(true);
    try {
      const payload = {
        customer_name: customerName,
        contact: contactId || undefined,
        order_kind: orderKind,
        channel,
        line_items_data: lineItems.map(li => ({
          product_id: li.product_id,
          variant_id: li.variant_id,
          title: li.title,
          sku: li.sku,
          quantity: li.quantity,
          unit_price: li.unit_price,
          discount: li.discount,
          offer_type: li.offer_type,
        })),
        payment_method: paymentMethod || undefined,
        notes: notes || undefined,
        shipping_cost: shippingCost,
        discount_total: discountTotal,
        scheduled_for: scheduledFor || undefined,
        service_location: serviceLocation || undefined,
        shipping_address: address1 ? { name: addressName, address1, city: addressCity, phone: addressPhone } : undefined,
        tags: [],
      };
      const result = await api.createOrder(payload);
      navigate(`/orders/${result.id}`);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-shell">
      <div className="page-stack max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/orders')} className="rounded-lg p-2 text-ink-400 hover:bg-ink-100 transition">
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-xl font-bold text-ink-900">Nuevo pedido</h1>
        </div>

        {/* Customer */}
        <Card className="p-5">
          <h2 className="text-sm font-bold text-ink-900 mb-3">Cliente</h2>
          <div className="relative">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  value={contactSearch || customerName}
                  onChange={(e) => {
                    setContactSearch(e.target.value);
                    setCustomerName(e.target.value);
                    setContactId(null);
                  }}
                  placeholder="Buscar contacto existente o escribir nombre..."
                  className="w-full rounded-lg border border-[rgba(17,17,16,0.1)] bg-white px-3 py-2.5 text-sm text-ink-700 outline-none focus:border-brand-400 placeholder:text-ink-400"
                />
                {showContactResults && contacts.length > 0 && (
                  <div className="absolute top-full left-0 right-0 z-20 mt-1 rounded-xl border border-[rgba(17,17,16,0.1)] bg-white shadow-lg max-h-48 overflow-y-auto">
                    {contacts.map(c => (
                      <button
                        key={c.id}
                        className="w-full px-4 py-2.5 text-left text-sm hover:bg-brand-50 transition"
                        onClick={() => {
                          setContactId(c.id);
                          setCustomerName(`${c.nombre} ${c.apellido}`.trim());
                          setContactSearch('');
                          setShowContactResults(false);
                          if (c.telefono) setAddressPhone(c.telefono);
                        }}
                      >
                        <p className="font-medium text-ink-800">{c.nombre} {c.apellido}</p>
                        <p className="text-xs text-ink-400">{c.email || c.telefono}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {contactId && (
              <p className="text-xs text-emerald-600 mt-1">Contacto vinculado</p>
            )}
          </div>
        </Card>

        {/* Line items */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-ink-900">Productos</h2>
            <button
              onClick={() => setShowProductPicker(true)}
              className="flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-600 hover:bg-brand-100 transition"
            >
              <Plus size={14} /> Agregar producto
            </button>
          </div>

          {lineItems.length === 0 ? (
            <p className="text-sm text-ink-400 py-4 text-center">Agrega productos al pedido.</p>
          ) : (
            <div className="space-y-3">
              {lineItems.map((li) => (
                <div key={li.key} className="flex items-start gap-3 rounded-xl border border-[rgba(17,17,16,0.06)] bg-[rgba(17,17,16,0.015)] p-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-ink-800 truncate">{li.title}</p>
                    <p className="text-xs text-ink-400">{li.sku}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div>
                      <label className="text-[10px] text-ink-400">Cant.</label>
                      <input
                        type="number"
                        min={1}
                        value={li.quantity}
                        onChange={(e) => updateLineItem(li.key, 'quantity', Math.max(1, Number(e.target.value)))}
                        className="w-16 rounded border border-[rgba(17,17,16,0.1)] bg-white px-2 py-1 text-xs text-ink-700 outline-none text-center"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-ink-400">Precio</label>
                      <input
                        type="number"
                        min={0}
                        value={li.unit_price}
                        onChange={(e) => updateLineItem(li.key, 'unit_price', Math.max(0, Number(e.target.value)))}
                        className="w-24 rounded border border-[rgba(17,17,16,0.1)] bg-white px-2 py-1 text-xs text-ink-700 outline-none text-right"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-ink-400">Desc.</label>
                      <input
                        type="number"
                        min={0}
                        value={li.discount}
                        onChange={(e) => updateLineItem(li.key, 'discount', Math.max(0, Number(e.target.value)))}
                        className="w-20 rounded border border-[rgba(17,17,16,0.1)] bg-white px-2 py-1 text-xs text-ink-700 outline-none text-right"
                      />
                    </div>
                    <p className="text-sm font-semibold text-ink-900 w-24 text-right">{formatCop(li.unit_price * li.quantity - li.discount)}</p>
                    <button onClick={() => removeLineItem(li.key)} className="text-ink-400 hover:text-red-500 transition p-1">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Financial */}
        <Card className="p-5">
          <h2 className="text-sm font-bold text-ink-900 mb-3">Resumen</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-ink-500">Descuento global</label>
              <input
                type="number" min={0} value={discountTotal}
                onChange={(e) => setDiscountTotal(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-lg border border-[rgba(17,17,16,0.1)] bg-white px-3 py-2 text-sm text-ink-700 outline-none mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-ink-500">Costo de envio</label>
              <input
                type="number" min={0} value={shippingCost}
                onChange={(e) => setShippingCost(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-lg border border-[rgba(17,17,16,0.1)] bg-white px-3 py-2 text-sm text-ink-700 outline-none mt-1"
              />
            </div>
          </div>
          <div className="mt-4 space-y-1.5 text-sm">
            <div className="flex justify-between"><span className="text-ink-500">Subtotal</span><span className="text-ink-700">{formatCop(subtotal)}</span></div>
            {discountTotal > 0 && <div className="flex justify-between"><span className="text-ink-500">Descuento</span><span className="text-red-600">-{formatCop(discountTotal)}</span></div>}
            {shippingCost > 0 && <div className="flex justify-between"><span className="text-ink-500">Envio</span><span className="text-ink-700">{formatCop(shippingCost)}</span></div>}
            <div className="flex justify-between border-t border-[rgba(17,17,16,0.1)] pt-2">
              <span className="font-bold text-ink-900">Total</span>
              <span className="font-bold text-ink-900 text-lg">{formatCop(total)}</span>
            </div>
          </div>
        </Card>

        {/* Order details */}
        <Card className="p-5">
          <h2 className="text-sm font-bold text-ink-900 mb-3">Detalles del pedido</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-ink-500">Tipo de pedido</label>
              <select
                value={orderKind}
                onChange={(e) => setOrderKind(e.target.value as typeof orderKind)}
                className="w-full rounded-lg border border-[rgba(17,17,16,0.1)] bg-white px-3 py-2 text-sm text-ink-700 outline-none mt-1"
              >
                <option value="purchase">Compra</option>
                <option value="booking">Reserva</option>
                <option value="quote_request">Cotizacion</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-ink-500">Canal</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as typeof channel)}
                className="w-full rounded-lg border border-[rgba(17,17,16,0.1)] bg-white px-3 py-2 text-sm text-ink-700 outline-none mt-1"
              >
                <option value="ecommerce">E-commerce</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="instagram">Instagram</option>
                <option value="web">Web</option>
                <option value="app">App</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-ink-500">Metodo de pago</label>
              <input
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                placeholder="Ej: Tarjeta, Transferencia..."
                className="w-full rounded-lg border border-[rgba(17,17,16,0.1)] bg-white px-3 py-2 text-sm text-ink-700 outline-none mt-1 placeholder:text-ink-400"
              />
            </div>
          </div>

          {orderKind === 'booking' && (
            <div className="grid gap-3 sm:grid-cols-2 mt-3">
              <div>
                <label className="text-xs font-semibold text-ink-500">Fecha y hora</label>
                <input
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="w-full rounded-lg border border-[rgba(17,17,16,0.1)] bg-white px-3 py-2 text-sm text-ink-700 outline-none mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-ink-500">Ubicacion</label>
                <input
                  value={serviceLocation}
                  onChange={(e) => setServiceLocation(e.target.value)}
                  placeholder="Ej: Remoto, Oficina central..."
                  className="w-full rounded-lg border border-[rgba(17,17,16,0.1)] bg-white px-3 py-2 text-sm text-ink-700 outline-none mt-1 placeholder:text-ink-400"
                />
              </div>
            </div>
          )}

          <div className="mt-3">
            <label className="text-xs font-semibold text-ink-500">Notas</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Notas internas sobre este pedido..."
              className="w-full rounded-lg border border-[rgba(17,17,16,0.1)] bg-white px-3 py-2 text-sm text-ink-700 outline-none mt-1 placeholder:text-ink-400 resize-none"
            />
          </div>
        </Card>

        {/* Shipping address */}
        <Card className="p-5">
          <h2 className="text-sm font-bold text-ink-900 mb-3">Direccion de envio (opcional)</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-ink-500">Nombre</label>
              <input value={addressName} onChange={(e) => setAddressName(e.target.value)} className="w-full rounded-lg border border-[rgba(17,17,16,0.1)] bg-white px-3 py-2 text-sm text-ink-700 outline-none mt-1" />
            </div>
            <div>
              <label className="text-xs font-semibold text-ink-500">Telefono</label>
              <input value={addressPhone} onChange={(e) => setAddressPhone(e.target.value)} className="w-full rounded-lg border border-[rgba(17,17,16,0.1)] bg-white px-3 py-2 text-sm text-ink-700 outline-none mt-1" />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-ink-500">Direccion</label>
              <input value={address1} onChange={(e) => setAddress1(e.target.value)} placeholder="Calle, numero, barrio..." className="w-full rounded-lg border border-[rgba(17,17,16,0.1)] bg-white px-3 py-2 text-sm text-ink-700 outline-none mt-1 placeholder:text-ink-400" />
            </div>
            <div>
              <label className="text-xs font-semibold text-ink-500">Ciudad</label>
              <input value={addressCity} onChange={(e) => setAddressCity(e.target.value)} className="w-full rounded-lg border border-[rgba(17,17,16,0.1)] bg-white px-3 py-2 text-sm text-ink-700 outline-none mt-1" />
            </div>
          </div>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-3 pb-8">
          <button
            onClick={() => navigate('/orders')}
            className="rounded-xl px-6 py-2.5 text-sm font-semibold text-ink-600 hover:bg-ink-100 transition"
          >
            Cancelar
          </button>
          <button
            disabled={saving || (lineItems.length === 0 && !customerName)}
            onClick={handleSubmit}
            className="rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-white shadow-card hover:bg-brand-600 transition disabled:opacity-50"
          >
            {saving ? 'Creando...' : 'Crear pedido'}
          </button>
        </div>
      </div>

      {/* Product picker modal */}
      {showProductPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <Card className="w-full max-w-lg max-h-[80vh] flex flex-col">
            <div className="p-4 border-b border-[rgba(17,17,16,0.06)]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-ink-900">Agregar producto</h3>
                <button onClick={() => { setShowProductPicker(false); setProductSearch(''); }} className="text-ink-400 hover:text-ink-600">
                  <span className="text-lg">&times;</span>
                </button>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-[rgba(17,17,16,0.09)] bg-[rgba(17,17,16,0.025)] px-3 py-2">
                <Search size={14} className="text-ink-400" />
                <input
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Buscar producto, SKU..."
                  autoFocus
                  className="w-full bg-transparent text-sm text-ink-700 outline-none placeholder:text-ink-400"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {filteredProducts.length === 0 ? (
                <p className="text-sm text-ink-400 text-center py-8">No se encontraron productos.</p>
              ) : (
                filteredProducts.slice(0, 20).map(product => (
                  <div key={product.id} className="rounded-xl border border-[rgba(17,17,16,0.06)] p-3">
                    <p className="text-sm font-semibold text-ink-800">{product.title}</p>
                    <p className="text-xs text-ink-400">{product.brand} · {product.category}</p>
                    <div className="mt-2 space-y-1">
                      {product.variants.map((variant, vi) => (
                        <button
                          key={variant.id}
                          onClick={() => addProduct(product, vi)}
                          className="w-full flex items-center justify-between rounded-lg bg-[rgba(17,17,16,0.02)] px-3 py-2 text-left hover:bg-brand-50 transition"
                        >
                          <div>
                            <p className="text-xs font-medium text-ink-700">{variant.name}</p>
                            <p className="text-[10px] text-ink-400">{variant.sku}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs font-semibold text-ink-800">{formatCop(variant.price)}</p>
                            {product.offer_type === 'physical' && (
                              <p className="text-[10px] text-ink-400">Stock: {variant.stock - variant.reserved}</p>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
