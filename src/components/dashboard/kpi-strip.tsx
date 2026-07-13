import { MessageSquare, Clock, CheckCircle2, AlertCircle, TrendingUp } from 'lucide-react';

interface KpiItem {
  label: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  accent?: string;
}

interface KpiStripProps {
  totalConversations: number;
  activeConversations: number;
  pendingConversations: number;
  resolvedConversations: number;
  avgResponseTime: string;
}

export function KpiStrip({
  totalConversations,
  activeConversations,
  pendingConversations,
  resolvedConversations,
  avgResponseTime,
}: KpiStripProps) {
  const items: KpiItem[] = [
    {
      label: 'Total conversaciones',
      value: String(totalConversations),
      sub: 'período actual',
      icon: <MessageSquare size={15} />,
      accent: '#7c3aed',
    },
    {
      label: 'Activas ahora',
      value: String(activeConversations),
      sub: activeConversations > 0 ? 'en curso' : 'sin actividad',
      icon: <TrendingUp size={15} />,
      accent: activeConversations > 0 ? '#059669' : '#9a9789',
    },
    {
      label: 'Sin responder',
      value: String(pendingConversations),
      sub: pendingConversations > 0 ? 'requieren atención' : 'al día',
      icon: <AlertCircle size={15} />,
      accent: pendingConversations > 0 ? '#d97706' : '#059669',
    },
    {
      label: 'Resueltas',
      value: String(resolvedConversations),
      sub: 'cerradas',
      icon: <CheckCircle2 size={15} />,
      accent: '#059669',
    },
    {
      label: 'Tiempo promedio',
      value: avgResponseTime,
      sub: 'de respuesta',
      icon: <Clock size={15} />,
      accent: '#7c3aed',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-2xl px-4 py-4"
          style={{
            background: 'rgba(255,255,255,0.78)',
            border: '1px solid rgba(255,255,255,0.80)',
            borderBottomColor: 'rgba(17,17,16,0.06)',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 6px 18px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.80)',
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p
                className="text-[9px] font-semibold uppercase"
                style={{ color: 'rgba(17,17,16,0.42)', letterSpacing: '0.14em' }}
              >
                {item.label}
              </p>
              <p
                className="mt-2 text-[28px] font-bold leading-none text-ink-900"
                style={{ letterSpacing: '-0.03em' }}
              >
                {item.value}
              </p>
              {item.sub && (
                <p className="mt-1.5 text-[11px] text-ink-400">{item.sub}</p>
              )}
            </div>
            <div
              className="mt-0.5 shrink-0 rounded-xl p-1.5"
              style={{ background: `${item.accent}18`, color: item.accent }}
            >
              {item.icon}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
