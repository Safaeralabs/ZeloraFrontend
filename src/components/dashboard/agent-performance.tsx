import { Bot, ShoppingCart, Zap, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SalesAgentMetricsApiItem } from '../../services/api';

interface AgentPerformanceProps {
  salesMetrics: SalesAgentMetricsApiItem | null;
  avgResponseTime: string;
  activeConversations: number;
}

const STAGE_LABELS: Record<string, string> = {
  discovery:    'Descubrimiento',
  considering:  'Considerando',
  checkout:     'Checkout',
  handoff:      'Derivado',
  closed:       'Cerrado',
};

const STAGE_COLORS: Record<string, string> = {
  discovery:   '#7c3aed',
  considering: '#2563eb',
  checkout:    '#d97706',
  handoff:     '#c026d3',
  closed:      '#059669',
};

export function AgentPerformance({ salesMetrics, avgResponseTime, activeConversations }: AgentPerformanceProps) {
  const stageCounts = salesMetrics?.stage_counts ?? {
    discovery: 0,
    considering: 0,
    checkout: 0,
    closed: 0,
  };
  const totalStages = Object.values(stageCounts).reduce((a, b) => a + b, 0);

  const topSituations = salesMetrics?.top_situations?.slice(0, 3) ?? [];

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
            style={{ background: 'rgba(124,58,237,0.12)', color: '#7c3aed' }}
          >
            <Bot size={14} />
          </div>
          <p className="text-[11px] font-semibold uppercase text-ink-400" style={{ letterSpacing: '0.14em' }}>
            Rendimiento del agente
          </p>
        </div>
        <Link to="/analytics" className="text-[11px] font-semibold text-brand-600 hover:text-brand-500">
          Analytics →
        </Link>
      </div>

      {/* Quick stats */}
      <div className="mb-4 grid grid-cols-3 gap-2">
        {[
          { label: 'Sesiones activas', value: salesMetrics?.active_sessions ?? activeConversations, icon: <Zap size={12} /> },
          { label: 'Oportunidades', value: salesMetrics?.opportunities ?? 0, icon: <Target size={12} /> },
          { label: 'En checkout', value: salesMetrics?.checkout_sessions ?? 0, icon: <ShoppingCart size={12} /> },
        ].map(({ label, value, icon }) => (
          <div
            key={label}
            className="rounded-2xl px-3 py-3 text-center"
            style={{ background: 'rgba(17,17,16,0.03)', border: '1px solid rgba(17,17,16,0.06)' }}
          >
            <div className="mb-1 flex justify-center text-ink-400">{icon}</div>
            <p className="text-[20px] font-bold leading-none text-ink-900" style={{ letterSpacing: '-0.02em' }}>
              {value}
            </p>
            <p className="mt-1 text-[9px] font-semibold uppercase text-ink-400" style={{ letterSpacing: '0.10em' }}>
              {label}
            </p>
          </div>
        ))}
      </div>

      {/* Stage funnel */}
      {totalStages > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-semibold uppercase text-ink-400" style={{ letterSpacing: '0.12em' }}>
            Etapas de conversación
          </p>
          {Object.entries(stageCounts).map(([stage, count]) => {
            if (!count) return null;
            const pct = totalStages > 0 ? Math.round((count / totalStages) * 100) : 0;
            const color = STAGE_COLORS[stage] ?? '#9a9789';
            return (
              <div key={stage} className="flex items-center gap-2">
                <span className="w-24 shrink-0 text-[11px] text-ink-600">
                  {STAGE_LABELS[stage] ?? stage}
                </span>
                <div className="flex-1 h-1.5 rounded-full bg-ink-100">
                  <div className="h-1.5 rounded-full" style={{ width: `${pct}%`, background: color }} />
                </div>
                <span className="w-5 shrink-0 text-right text-[11px] font-semibold text-ink-700">{count}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Top situations */}
      {topSituations.length > 0 && (
        <div className="mt-3 space-y-1">
          <p className="text-[10px] font-semibold uppercase text-ink-400" style={{ letterSpacing: '0.12em' }}>
            Situaciones frecuentes
          </p>
          {topSituations.map(({ situation, count }) => (
            <div key={situation} className="flex items-center justify-between">
              <span className="max-w-[160px] truncate text-[11px] text-ink-600">{situation}</span>
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                style={{ background: 'rgba(124,58,237,0.10)', color: '#7c3aed' }}
              >
                {count}
              </span>
            </div>
          ))}
        </div>
      )}

      <p className="mt-3 text-[10px] text-ink-400">
        Tiempo prom. respuesta: <span className="font-semibold text-ink-600">{avgResponseTime}</span>
      </p>
    </div>
  );
}
