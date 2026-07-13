import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Check, Clock, MapPin, Package, Plus, Send, Tag as TagIcon,
  Truck, User, X, XCircle,
} from 'lucide-react';
import { api } from '../services/api';
import type { OrderApiItem } from '../services/api';
import {
  Card, FulfillmentStatusBadge, OrderStatusBadge, PaymentStatusBadge, Tag,
} from '../components/ui/primitives';

function formatCop(value: number) {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(value);
}

function formatDate(ts: string) {
  return new Date(ts).toLocaleString('es-CO', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function formatShortDate(ts: string) {
  return new Date(ts).toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

const eventTypeLabels: Record<string, string> = {
  created: 'Pedido creado',
  paid: 'Pago recibido',
  partially_paid: 'Pago parcial',
  processing: 'En procesamiento',
  shipped: 'Enviado',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
  refunded: 'Reembolsado',
  note_added: 'Nota agregada',
  tag_added: 'Etiqueta agregada',
  tag_removed: 'Etiqueta removida',
  edited: 'Pedido editado',
};

const eventTypeColors: Record<string, string> = {
  created: 'bg-blue-500',
  paid: 'bg-emerald-500',
  processing: 'bg-amber-500',
  shipped: 'bg-violet-500',
  delivered: 'bg-emerald-600',
  cancelled: 'bg-red-500',
  note_added: 'bg-slate-400',
  tag_added: 'bg-slate-400',
  tag_removed: 'bg-slate-400',
  edited: 'bg-slate-400',
};

export function OrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderApiItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [newTag, setNewTag] = useState('');
  const [trackingModal, setTrackingModal] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [cancelConfirm, setCancelConfirm] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!orderId) return;
    try {
      const data = await api.getOrder(orderId);
      setOrder(data);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => { loadOrder(); }, [loadOrder]);

  const doAction = async (fn: () => Promise<unknown>) => {
    setActionLoading(true);
    try {
      await fn();
      await loadOrder();
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="page-shell">
        <div className="page-stack text-center py-20">
          <p className="text-ink-400">Pedido no encontrado.</p>
          <button onClick={() => navigate('/orders')} className="mt-4 text-brand-600 text-sm font-semibold hover:underline">
            Volver a pedidos
          </button>
        </div>
      </div>
    );
  }

  const lineItems = order.line_items ?? [];
  const events = order.events ?? [];

  return (
    <div className="page-shell">
      <div className="page-stack">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/orders')} className="rounded-lg p-2 text-ink-400 hover:bg-ink-100 transition">
              <ArrowLeft size={18} />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-ink-900">Pedido {order.display_order_number}</h1>
                <OrderStatusBadge status={order.status} />
                <PaymentStatusBadge status={order.payment_status} />
                <FulfillmentStatusBadge status={order.fulfillment_status} />
              </div>
              <p className="text-xs text-ink-400 mt-0.5">{formatDate(order.created_at)}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {order.status === 'new' && (
              <button
                disabled={actionLoading}
                onClick={() => doAction(() => api.markOrderPaid(order.id))}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-600 transition disabled:opacity-50"
              >
                <Check size={14} /> Marcar pagado
              </button>
            )}
            {order.status === 'paid' && (
              <button
                disabled={actionLoading}
                onClick={() => doAction(() => api.markOrderProcessing(order.id))}
                className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-600 transition disabled:opacity-50"
              >
                <Package size={14} /> Iniciar procesamiento
              </button>
            )}
            {(order.status === 'paid' || order.status === 'processing') && (
              <button
                disabled={actionLoading}
                onClick={() => setTrackingModal(true)}
                className="flex items-center gap-1.5 rounded-xl bg-violet-500 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-600 transition disabled:opacity-50"
              >
                <Truck size={14} /> Marcar enviado
              </button>
            )}
            {order.status === 'shipped' && (
              <button
                disabled={actionLoading}
                onClick={() => doAction(() => api.markOrderDelivered(order.id))}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition disabled:opacity-50"
              >
                <Check size={14} /> Marcar entregado
              </button>
            )}
            {!['cancelled', 'delivered'].includes(order.status) && (
              <button
                disabled={actionLoading}
                onClick={() => setCancelConfirm(true)}
                className="flex items-center gap-1.5 rounded-xl bg-red-50 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-100 transition disabled:opacity-50"
              >
                <XCircle size={14} /> Cancelar
              </button>
            )}
          </div>
        </div>

        {/* Body: Two columns */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Line items */}
            <Card className="overflow-hidden">
              <div className="p-4 border-b border-[rgba(17,17,16,0.06)]">
                <h2 className="text-sm font-bold text-ink-900">Productos</h2>
              </div>
              {lineItems.length > 0 ? (
                <table className="w-full text-sm">
                  <thead className="bg-[rgba(17,17,16,0.025)] text-xs uppercase tracking-wide text-ink-400">
                    <tr>
                      <th className="px-4 py-2 text-left">Producto</th>
                      <th className="px-4 py-2 text-left">SKU</th>
                      <th className="px-4 py-2 text-right">Cant.</th>
                      <th className="px-4 py-2 text-right">Precio</th>
                      <th className="px-4 py-2 text-right">Desc.</th>
                      <th className="px-4 py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lineItems.map((li) => (
                      <tr key={li.id} className="border-t border-[rgba(17,17,16,0.06)]">
                        <td className="px-4 py-3 font-medium text-ink-800">{li.title}</td>
                        <td className="px-4 py-3 text-ink-500">{li.sku || '-'}</td>
                        <td className="px-4 py-3 text-right text-ink-700">{li.quantity}</td>
                        <td className="px-4 py-3 text-right text-ink-700">{formatCop(li.unit_price)}</td>
                        <td className="px-4 py-3 text-right text-ink-500">{li.discount > 0 ? `-${formatCop(li.discount)}` : '-'}</td>
                        <td className="px-4 py-3 text-right font-semibold text-ink-900">
                          {formatCop(li.unit_price * li.quantity - li.discount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : order.items.length > 0 ? (
                <table className="w-full text-sm">
                  <thead className="bg-[rgba(17,17,16,0.025)] text-xs uppercase tracking-wide text-ink-400">
                    <tr>
                      <th className="px-4 py-2 text-left">Producto</th>
                      <th className="px-4 py-2 text-left">SKU</th>
                      <th className="px-4 py-2 text-right">Cant.</th>
                      <th className="px-4 py-2 text-right">Precio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item, i) => (
                      <tr key={i} className="border-t border-[rgba(17,17,16,0.06)]">
                        <td className="px-4 py-3 font-medium text-ink-800">{item.title}</td>
                        <td className="px-4 py-3 text-ink-500">{item.sku}</td>
                        <td className="px-4 py-3 text-right text-ink-700">{item.qty}</td>
                        <td className="px-4 py-3 text-right text-ink-700">{formatCop(Number(item.unitPrice) || 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="p-4 text-sm text-ink-400">Sin productos.</p>
              )}
            </Card>

            {/* Financial summary */}
            <Card className="p-4">
              <h2 className="text-sm font-bold text-ink-900 mb-3">Resumen financiero</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-ink-500">Subtotal</span><span className="text-ink-700">{formatCop(order.subtotal)}</span></div>
                {order.discount_total > 0 && (
                  <div className="flex justify-between"><span className="text-ink-500">Descuentos</span><span className="text-red-600">-{formatCop(order.discount_total)}</span></div>
                )}
                {order.tax_amount > 0 && (
                  <div className="flex justify-between"><span className="text-ink-500">Impuestos</span><span className="text-ink-700">{formatCop(order.tax_amount)}</span></div>
                )}
                {order.shipping_cost > 0 && (
                  <div className="flex justify-between"><span className="text-ink-500">Envio</span><span className="text-ink-700">{formatCop(order.shipping_cost)}</span></div>
                )}
                <div className="flex justify-between border-t border-[rgba(17,17,16,0.1)] pt-2">
                  <span className="font-bold text-ink-900">Total</span>
                  <span className="font-bold text-ink-900 text-lg">{formatCop(order.total)}</span>
                </div>
              </div>
            </Card>

            {/* Timeline */}
            <Card className="p-4">
              <h2 className="text-sm font-bold text-ink-900 mb-4">Timeline</h2>
              <div className="space-y-0">
                {[...events].reverse().map((event) => (
                  <div key={event.id} className="flex gap-3 pb-4">
                    <div className="flex flex-col items-center">
                      <div className={`h-2.5 w-2.5 rounded-full ${eventTypeColors[event.event_type] || 'bg-slate-400'} mt-1.5`} />
                      <div className="w-px flex-1 bg-[rgba(17,17,16,0.08)]" />
                    </div>
                    <div className="flex-1 pb-1">
                      <p className="text-sm font-medium text-ink-800">{eventTypeLabels[event.event_type] || event.event_type}</p>
                      {event.message && <p className="text-xs text-ink-600 mt-0.5">{event.message}</p>}
                      <p className="text-xs text-ink-400 mt-0.5">
                        {formatShortDate(event.created_at)}
                        {event.actor_name && ` · ${event.actor_name}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add note */}
              <div className="mt-2 flex gap-2">
                <input
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Agregar nota..."
                  className="flex-1 rounded-lg border border-[rgba(17,17,16,0.1)] bg-white px-3 py-2 text-sm text-ink-700 outline-none focus:border-brand-400 placeholder:text-ink-400"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && noteText.trim()) {
                      doAction(async () => {
                        await api.addOrderNote(order.id, noteText.trim());
                        setNoteText('');
                      });
                    }
                  }}
                />
                <button
                  disabled={!noteText.trim() || actionLoading}
                  onClick={() => doAction(async () => {
                    await api.addOrderNote(order.id, noteText.trim());
                    setNoteText('');
                  })}
                  className="rounded-lg bg-brand-500 px-3 py-2 text-white hover:bg-brand-600 transition disabled:opacity-50"
                >
                  <Send size={14} />
                </button>
              </div>
            </Card>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            {/* Customer */}
            <Card className="p-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-ink-400 mb-3">
                <User size={12} className="inline mr-1" /> Cliente
              </h3>
              <p className="text-sm font-semibold text-ink-900">{order.contact_name || order.customer_name || 'Sin nombre'}</p>
              {order.payment_method && (
                <p className="text-xs text-ink-500 mt-1">Metodo de pago: {order.payment_method}</p>
              )}
              {order.channel && (
                <div className="mt-2">
                  <Tag text={order.channel} color="bg-slate-100 text-slate-700" />
                </div>
              )}
            </Card>

            {/* Notes */}
            {order.notes && (
              <Card className="p-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-ink-400 mb-2">Notas</h3>
                <p className="text-sm text-ink-700 whitespace-pre-wrap">{order.notes}</p>
              </Card>
            )}

            {/* Shipping address */}
            {order.shipping_address && Object.keys(order.shipping_address).length > 0 && (
              <Card className="p-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-ink-400 mb-2">
                  <MapPin size={12} className="inline mr-1" /> Direccion de envio
                </h3>
                <div className="text-sm text-ink-700 space-y-0.5">
                  {order.shipping_address.name && <p className="font-medium">{order.shipping_address.name}</p>}
                  {order.shipping_address.address1 && <p>{order.shipping_address.address1}</p>}
                  {order.shipping_address.address2 && <p>{order.shipping_address.address2}</p>}
                  {(order.shipping_address.city || order.shipping_address.province) && (
                    <p>{[order.shipping_address.city, order.shipping_address.province].filter(Boolean).join(', ')}</p>
                  )}
                  {order.shipping_address.zip && <p>{order.shipping_address.zip}</p>}
                  {order.shipping_address.phone && <p>{order.shipping_address.phone}</p>}
                </div>
              </Card>
            )}

            {/* Fulfillment */}
            {(order.tracking_number || order.fulfillment_status !== 'unfulfilled') && (
              <Card className="p-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-ink-400 mb-2">
                  <Truck size={12} className="inline mr-1" /> Fulfillment
                </h3>
                <FulfillmentStatusBadge status={order.fulfillment_status} />
                {order.tracking_number && (
                  <p className="text-sm text-ink-700 mt-2">Tracking: <span className="font-mono font-semibold">{order.tracking_number}</span></p>
                )}
              </Card>
            )}

            {/* Booking info */}
            {order.order_kind === 'booking' && order.scheduled_for && (
              <Card className="p-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-ink-400 mb-2">
                  <Clock size={12} className="inline mr-1" /> Reserva
                </h3>
                <p className="text-sm text-ink-700">Fecha: <span className="font-semibold">{formatDate(order.scheduled_for)}</span></p>
                {order.service_location && <p className="text-sm text-ink-700 mt-1">Ubicacion: {order.service_location}</p>}
              </Card>
            )}

            {/* Tags */}
            <Card className="p-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-ink-400 mb-2">
                <TagIcon size={12} className="inline mr-1" /> Etiquetas
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(order.tags || []).map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                    {tag}
                    <button
                      onClick={() => doAction(() => api.removeOrderTag(order.id, tag))}
                      className="text-slate-400 hover:text-red-500 transition"
                    >
                      <X size={10} />
                    </button>
                  </span>
                ))}
              </div>
              <div className="mt-2 flex gap-1.5">
                <input
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder="Nueva etiqueta..."
                  className="flex-1 rounded-lg border border-[rgba(17,17,16,0.1)] bg-white px-2.5 py-1.5 text-xs text-ink-700 outline-none focus:border-brand-400 placeholder:text-ink-400"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newTag.trim()) {
                      doAction(async () => {
                        await api.addOrderTag(order.id, newTag.trim());
                        setNewTag('');
                      });
                    }
                  }}
                />
                <button
                  disabled={!newTag.trim() || actionLoading}
                  onClick={() => doAction(async () => {
                    await api.addOrderTag(order.id, newTag.trim());
                    setNewTag('');
                  })}
                  className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200 transition disabled:opacity-50"
                >
                  <Plus size={12} />
                </button>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Tracking modal */}
      {trackingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <Card className="w-full max-w-sm p-6">
            <h3 className="text-lg font-bold text-ink-900 mb-4">Marcar como enviado</h3>
            <label className="block text-xs font-semibold text-ink-500 mb-1">Numero de tracking (opcional)</label>
            <input
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="Ej: 123456789"
              className="w-full rounded-lg border border-[rgba(17,17,16,0.1)] bg-white px-3 py-2 text-sm text-ink-700 outline-none focus:border-brand-400 placeholder:text-ink-400"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => { setTrackingModal(false); setTrackingNumber(''); }}
                className="rounded-lg px-4 py-2 text-sm text-ink-600 hover:bg-ink-100 transition"
              >
                Cancelar
              </button>
              <button
                disabled={actionLoading}
                onClick={() => {
                  doAction(async () => {
                    await api.markOrderShipped(order.id, trackingNumber ? { tracking_number: trackingNumber } : undefined);
                    setTrackingModal(false);
                    setTrackingNumber('');
                  });
                }}
                className="rounded-lg bg-violet-500 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-600 transition disabled:opacity-50"
              >
                Confirmar envio
              </button>
            </div>
          </Card>
        </div>
      )}

      {/* Cancel confirmation */}
      {cancelConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <Card className="w-full max-w-sm p-6">
            <h3 className="text-lg font-bold text-ink-900 mb-2">Cancelar pedido</h3>
            <p className="text-sm text-ink-600 mb-4">Esta accion no se puede deshacer. El pedido {order.display_order_number} sera cancelado.</p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setCancelConfirm(false)}
                className="rounded-lg px-4 py-2 text-sm text-ink-600 hover:bg-ink-100 transition"
              >
                Volver
              </button>
              <button
                disabled={actionLoading}
                onClick={() => {
                  doAction(async () => {
                    await api.cancelOrder(order.id);
                    setCancelConfirm(false);
                  });
                }}
                className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 transition disabled:opacity-50"
              >
                Si, cancelar
              </button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
