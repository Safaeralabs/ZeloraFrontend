import { Package, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { OrderApiItem } from '../../services/api';

interface PendingShipmentsProps {
  orders: OrderApiItem[];
}

function formatCOP(amount: number) {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(amount);
}

const FULFILLMENT_LABEL: Record<string, string> = {
  unfulfilled: 'Sin enviar',
  partial:     'Parcial',
  fulfilled:   'Enviado',
  returned:    'Devuelto',
};

const FULFILLMENT_COLOR: Record<string, string> = {
  unfulfilled: '#d97706',
  partial:     '#2563eb',
  fulfilled:   '#059669',
  returned:    '#dc2626',
};

export function PendingShipments({ orders }: PendingShipmentsProps) {
  const pending = orders
    .filter((o) => o.fulfillment_status === 'unfulfilled' || o.fulfillment_status === 'partial')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 6);

  return (
    <div
      className="rounded-3xl p-5"
      style={{
        background: 'rgba(255,255,255,0.78)',
        border: '1px solid rgba(255,255,255,0.80)',
        borderBottomColor: 'rgba(17,17,16,0.06)',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 6px 18px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.80)',
      }}
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-xl"
            style={{ background: 'rgba(217,119,6,0.12)', color: '#d97706' }}
          >
            <Package size={14} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase text-ink-400" style={{ letterSpacing: '0.14em' }}>
              Envíos pendientes
            </p>
          </div>
        </div>
        <span
          className="rounded-full px-2.5 py-1 text-[10px] font-bold"
          style={{
            background: pending.length > 0 ? 'rgba(217,119,6,0.12)' : 'rgba(5,150,105,0.10)',
            color: pending.length > 0 ? '#d97706' : '#059669',
          }}
        >
          {pending.length} pedido{pending.length !== 1 ? 's' : ''}
        </span>
      </div>

      {pending.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-sm font-medium text-emerald-600">Todo al día</p>
          <p className="mt-1 text-[11px] text-ink-400">No hay pedidos pendientes de envío</p>
        </div>
      ) : (
        <div className="space-y-2">
          {pending.map((order) => {
            const fsColor = FULFILLMENT_COLOR[order.fulfillment_status] ?? '#d97706';
            const fsLabel = FULFILLMENT_LABEL[order.fulfillment_status] ?? order.fulfillment_status;
            return (
              <Link
                key={order.id}
                to={`/orders/${order.id}`}
                className="group flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 transition hover:bg-[rgba(17,17,16,0.03)]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-semibold text-ink-800">
                      {order.display_order_number || `#${order.order_number}`}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[9px] font-bold uppercase"
                      style={{ background: `${fsColor}15`, color: fsColor, letterSpacing: '0.08em' }}
                    >
                      {fsLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-ink-500">
                    {order.customer_name || 'Cliente'}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[12px] font-semibold text-ink-800">{formatCOP(order.total)}</p>
                  <ArrowRight size={11} className="mt-0.5 ml-auto text-ink-300 transition group-hover:text-ink-500" />
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <Link
        to="/orders"
        className="mt-3 inline-block text-[11px] font-semibold text-brand-600 hover:text-brand-500"
      >
        Ver todos los pedidos →
      </Link>
    </div>
  );
}
