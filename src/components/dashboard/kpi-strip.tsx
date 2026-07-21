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
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5 xl:gap-2.5">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-2xl border border-[rgba(17,17,16,0.08)] bg-white px-3 py-3 xl:px-4 xl:py-4"
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p
                className="text-[9px] font-semibold uppercase"
                style={{ color: 'rgba(17,17,16,0.42)', letterSpacing: '0.12em' }}
              >
                {item.label}
              </p>
              <p
                className="mt-1.5 text-[21px] font-bold leading-none text-ink-900 xl:mt-2 xl:text-[28px]"
                style={{ letterSpacing: '-0.03em' }}
              >
                {item.value}
              </p>
              {item.sub && (
                <p className="mt-1 text-[10.5px] leading-snug text-ink-400 xl:mt-1.5 xl:text-[11px]">{item.sub}</p>
              )}
            </div>
            <div
              className="mt-0.5 hidden shrink-0 rounded-xl p-1.5 xl:flex"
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
