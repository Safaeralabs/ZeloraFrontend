import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../services/api';
import type { OrderApiItem } from '../services/api';
import { Button, Card, OrderStatusBadge, PaymentStatusBadge, Tag } from '../components/ui/primitives';
import { PageHeader } from '../components/ui/page-header';
import type { OrderKind, OrderStatus, PaymentStatus } from '../types';

function formatCop(value: number) {
  if (value <= 0) return 'Pendiente';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(ts: string) {
  return new Date(ts).toLocaleString('es-CO', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getOrderKindLabel(kind: string) {
  if (kind === 'purchase') return 'Compra';
  if (kind === 'booking') return 'Reserva';
  return 'Cotizacion';
}

function getOrderKindColor(kind: string) {
  if (kind === 'purchase') return 'bg-blue-100 text-blue-700';
  if (kind === 'booking') return 'bg-violet-100 text-violet-700';
  return 'bg-amber-100 text-amber-700';
}

function getStatusLabel(status: OrderStatus | 'all') {
  if (status === 'all') return 'Todos';
  if (status === 'new') return 'Nuevo';
  if (status === 'paid') return 'Pagado';
  if (status === 'processing') return 'Procesando';
  if (status === 'shipped') return 'Enviado';
  if (status === 'delivered') return 'Entregado';
  return 'Cancelado';
}

function getPaymentStatusLabel(status: PaymentStatus | 'all') {
  if (status === 'all') return 'Todos';
  if (status === 'pending') return 'Pendiente';
  if (status === 'paid') return 'Pagado';
  if (status === 'partially_paid') return 'Parcial';
  if (status === 'refunded') return 'Reembolsado';
  return 'Anulado';
}

const channelColors: Record<string, string> = {
  ecommerce: 'bg-violet-100 text-violet-800',
  whatsapp: 'bg-emerald-100 text-emerald-800',
  instagram: 'bg-pink-100 text-pink-800',
  web: 'bg-blue-100 text-blue-800',
  app: 'bg-slate-100 text-slate-800',
};

export function OrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderApiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [kindFilter, setKindFilter] = useState<'all' | OrderKind>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentStatus>('all');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (kindFilter !== 'all') params.order_kind = kindFilter;
      if (paymentFilter !== 'all') params.payment_status = paymentFilter;
      if (search.trim()) params.search = search.trim();
      const data = await api.getOrders(params);
      setOrders(data);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [kindFilter, paymentFilter, search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(loadOrders, search ? 320 : 0);
    return () => clearTimeout(timer);
  }, [loadOrders, search]);

  const [showFilters, setShowFilters] = useState(false);
  const activeFilterCount = [kindFilter, statusFilter, paymentFilter].filter((v) => v !== 'all').length;

  return (
    <div className="page-shell overflow-hidden">
      <div className="page-stack overflow-hidden">
        <PageHeader
          eyebrow="Comercio"
          title="Pedidos"
          description="Gestiona compras, reservas y cotizaciones en un solo flujo operativo."
          actions={
            <Button variant="primary" onClick={() => navigate('/orders/new')}>
              <Plus size={14} /> Nuevo pedido
            </Button>
          }
        />

        <Card className="shrink-0 p-2.5 xl:p-3">
          <div className="flex items-center gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl border border-[rgba(17,17,16,0.10)] bg-white px-3 py-2">
              <Search size={13} className="shrink-0 text-ink-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por cliente o notas..."
                className="w-full min-w-0 bg-transparent text-[13px] text-ink-700 outline-none placeholder:text-ink-300"
              />
              {search ? (
                <button onClick={() => setSearch('')} className="shrink-0 text-ink-300 hover:text-ink-600">
                  <X size={13} />
                </button>
              ) : null}
            </div>
            <button
              onClick={() => setShowFilters((v) => !v)}
              className={`relative flex shrink-0 items-center gap-1.5 rounded-2xl border px-3 py-2 text-[12px] font-semibold transition ${
                showFilters || activeFilterCount > 0
                  ? 'border-brand-300 bg-brand-50 text-brand-700'
                  : 'border-[rgba(17,17,16,0.10)] bg-white text-ink-600 hover:bg-[rgba(17,17,16,0.03)]'
              }`}
            >
              <SlidersHorizontal size={13} />
              <span className="hidden sm:inline">Filtros</span>
              {activeFilterCount > 0 ? (
                <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-500 px-1 text-[9px] font-bold text-white">
                  {activeFilterCount}
                </span>
              ) : null}
            </button>
          </div>
          <p className="mt-1.5 text-[10.5px] text-ink-400">{orders.length} resultados</p>

          {showFilters ? (
            <div className="mt-2 grid gap-2 border-t border-[rgba(17,17,16,0.07)] pt-2.5">
              <div>
                <p className="mb-1 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">Tipo</p>
                <div className="-mx-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <div className="flex w-max gap-1.5">
                    {(['all', 'purchase', 'booking', 'quote_request'] as const).map((item) => (
                      <button
                        key={item}
                        onClick={() => setKindFilter(item)}
                        className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                          kindFilter === item ? 'bg-brand-500 text-white' : 'bg-[rgba(17,17,16,0.06)] text-ink-600 hover:bg-[rgba(17,17,16,0.09)]'
                        }`}
                      >
                        {item === 'all' ? 'Todos' : getOrderKindLabel(item)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <p className="mb-1 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">Estado</p>
                <div className="-mx-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <div className="flex w-max gap-1.5">
                    {(['all', 'new', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'] as const).map((item) => (
                      <button
                        key={item}
                        onClick={() => setStatusFilter(item)}
                        className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                          statusFilter === item ? 'bg-[#111110] text-white' : 'bg-[rgba(17,17,16,0.06)] text-ink-600 hover:bg-[rgba(17,17,16,0.09)]'
                        }`}
                      >
                        {getStatusLabel(item)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <p className="mb-1 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">Pago</p>
                <div className="-mx-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <div className="flex w-max gap-1.5">
                    {(['all', 'pending', 'paid', 'partially_paid', 'refunded', 'voided'] as const).map((item) => (
                      <button
                        key={item}
                        onClick={() => setPaymentFilter(item)}
                        className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                          paymentFilter === item ? 'bg-violet-500 text-white' : 'bg-[rgba(17,17,16,0.06)] text-ink-600 hover:bg-[rgba(17,17,16,0.09)]'
                        }`}
                      >
                        {getPaymentStatusLabel(item)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('all');
                    setKindFilter('all');
                    setPaymentFilter('all');
                  }}
                  className="rounded-full border border-[rgba(17,17,16,0.08)] px-3 py-1.5 text-[11px] font-semibold text-ink-500 transition hover:bg-[rgba(17,17,16,0.04)]"
                >
                  Limpiar filtros
                </button>
              </div>
            </div>
          ) : null}
        </Card>

        <Card className="min-h-0 flex-1 overflow-auto p-0">
          {loading ? (
            <div className="p-4 text-[13px] text-ink-400">Cargando pedidos...</div>
          ) : orders.length === 0 ? (
            <div className="p-8 text-center text-[13px] text-ink-500">
              No hay pedidos con los filtros actuales.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-left text-sm">
                <thead className="bg-[rgba(17,17,16,0.025)] text-[11px] uppercase tracking-[0.08em] text-ink-400">
                  <tr>
                    <th className="px-4 py-3">Pedido</th>
                    <th className="px-4 py-3">Cliente</th>
                    <th className="px-4 py-3">Tipo</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Canal</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Pago</th>
                    <th className="px-4 py-3">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-t border-[rgba(17,17,16,0.06)] align-top transition hover:bg-[rgba(17,17,16,0.015)]"
                    >
                      <td className="px-4 py-3">
                        <Link to={`/orders/${order.id}`} className="block">
                          <p className="font-semibold text-brand-600">{order.display_order_number}</p>
                          <p className="text-xs text-ink-400">{formatDate(order.created_at)}</p>
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <Link to={`/orders/${order.id}`} className="text-ink-700">
                          {order.customer_name || 'Sin nombre'}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <Tag text={getOrderKindLabel(order.order_kind)} color={getOrderKindColor(order.order_kind)} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-0.5">
                          {(order.items || []).slice(0, 3).map((item, index) => (
                            <p key={`${order.id}-${index}`} className="text-xs text-ink-600">
                              {item.title} x{item.qty}
                            </p>
                          ))}
                          {(order.items || []).length > 3 ? (
                            <p className="text-xs text-ink-400">+{order.items.length - 3} mas</p>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Tag
                          text={order.channel}
                          color={channelColors[order.channel] || 'bg-slate-100 text-slate-700'}
                        />
                      </td>
                      <td className="px-4 py-3 font-semibold text-ink-900">{formatCop(order.total)}</td>
                      <td className="px-4 py-3">
                        <PaymentStatusBadge status={order.payment_status} />
                      </td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge status={order.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

