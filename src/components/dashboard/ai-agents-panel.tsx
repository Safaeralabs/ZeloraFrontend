import { ShoppingCart, Megaphone, Settings2, Zap, Clock, TrendingUp, Lock } from 'lucide-react';

interface AgentStat {
  label: string;
  value: string;
}

interface AIAgentCardProps {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
  bgColor: string;
  name: string;
  role: string;
  description: string;
  status: 'active' | 'soon';
  stats: AgentStat[];
  badge?: string;
}

function AIAgentCard({ icon: Icon, color, bgColor, name, role, description, status, stats, badge }: AIAgentCardProps) {
  const isActive = status === 'active';

  return (
    <div
      className={`relative flex flex-col rounded-3xl border p-3.5 transition-all duration-200 xl:p-5 ${
        isActive
          ? 'border-[rgba(17,17,16,0.10)] border-b-[rgba(17,17,16,0.08)] bg-white shadow-card'
          : 'border-[rgba(17,17,16,0.07)] border-b-[rgba(17,17,16,0.05)] bg-[rgba(17,17,16,0.015)]'
      }`}
    >
      {!isActive && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-3xl" style={{ background: 'rgba(236,234,228,0.85)' }}>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-200/60">
            <Lock size={14} className="text-ink-400" />
          </div>
          <p className="mt-2 text-[12px] font-bold text-ink-500">Proximamente</p>
          <p className="mt-0.5 text-[11px] text-ink-400">En desarrollo</p>
        </div>
      )}

      <div className="flex items-start gap-2.5 xl:gap-3">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl shadow-card xl:h-10 xl:w-10"
          style={{ background: bgColor }}
        >
          <Icon size={14} className={color} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-[12.5px] font-bold text-ink-900 xl:text-[13px]">{name}</p>
            {badge && (
              <span className="rounded-full bg-brand-100/80 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-brand-600">
                {badge}
              </span>
            )}
          </div>
          <p className="text-[11px] text-ink-400">{role}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className={`h-2 w-2 rounded-full ${isActive ? 'bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.15)]' : 'bg-ink-300'}`}
          />
          <span className={`text-[10px] font-semibold ${isActive ? 'text-emerald-600' : 'text-ink-400'}`}>
            {isActive ? 'Activo' : 'Inactivo'}
          </span>
        </div>
      </div>

      <p className="mt-2.5 text-[11.5px] leading-relaxed text-ink-400 xl:mt-3 xl:text-[12px]">{description}</p>

      <div className="mt-3 grid grid-cols-2 gap-1.5 xl:mt-4 xl:gap-2">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl px-2.5 py-2 xl:px-3 xl:py-2.5"
            style={{ background: 'rgba(17,17,16,0.03)', border: '1px solid rgba(17,17,16,0.06)' }}
          >
            <p className="text-[15px] font-bold leading-none tracking-tight text-ink-900 xl:text-[18px]" style={{ letterSpacing: '-0.02em' }}>
              {stat.value}
            </p>
            <p className="mt-1 text-[9.5px] leading-snug text-ink-400 xl:text-[10px]">{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

interface AIAgentsPanelProps {
  activeSessions: number;
  opportunitiesDetected: number;
  checkoutSessions: number;
  avgResponseTime: string;
  funnel: {
    discovery: number;
    considering: number;
    checkout: number;
    closed: number;
  };
}

export function AIAgentsPanel({
  activeSessions,
  opportunitiesDetected,
  checkoutSessions,
  avgResponseTime,
  funnel,
}: AIAgentsPanelProps) {
  const agents: AIAgentCardProps[] = [
    {
      icon: ShoppingCart,
      color: 'text-brand-600',
      bgColor: '#ede9fe',
      name: 'Sales Agent',
      role: 'Agente de ventas',
      description: 'Detecta intencion de compra, responde objeciones, mueve conversaciones por el funnel y acompana hasta cierre.',
      status: 'active',
      badge: 'Live',
      stats: [
        { label: 'Conversaciones', value: activeSessions > 0 ? String(activeSessions) : '-' },
        { label: 'Oportunidades', value: opportunitiesDetected > 0 ? String(opportunitiesDetected) : '-' },
        { label: 'En checkout', value: checkoutSessions > 0 ? String(checkoutSessions) : '-' },
        { label: 'T. respuesta', value: avgResponseTime },
      ],
    },
    {
      icon: Megaphone,
      color: 'text-amber-600',
      bgColor: '#fef3c7',
      name: 'Marketing Agent',
      role: 'Agente de marketing',
      description: 'Lanza campanas, segmenta audiencias, califica leads y optimiza mensajes para maximizar conversion.',
      status: 'soon',
      stats: [
        { label: 'Campanas', value: '-' },
        { label: 'Leads calificados', value: '-' },
        { label: 'Tasa apertura', value: '-' },
        { label: 'Conversiones', value: '-' },
      ],
    },
    {
      icon: Settings2,
      color: 'text-sky-600',
      bgColor: '#e0f2fe',
      name: 'Operations Agent',
      role: 'Agente de operaciones',
      description: 'Procesa pedidos, controla stock, gestiona incidencias y coordina el fulfillment sin intervencion manual.',
      status: 'soon',
      stats: [
        { label: 'Pedidos procesados', value: '-' },
        { label: 'Alertas de stock', value: '-' },
        { label: 'Incidencias', value: '-' },
        { label: 'SLA cumplido', value: '-' },
      ],
    },
  ];

  return (
    <div
      className="rounded-3xl border p-3.5 xl:p-5"
      style={{ border: '1px solid rgba(17,17,16,0.08)', background: '#ffffff' }}
    >
      <div className="mb-3 flex items-center justify-between gap-3 xl:mb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-brand-100/80">
            <Zap size={13} className="text-brand-600" />
          </div>
          <div>
            <p className="text-[12.5px] font-bold text-ink-900 xl:text-[13px]" style={{ letterSpacing: '-0.01em' }}>
              Tus agentes de IA
            </p>
            <p className="text-[11px] text-ink-400">Sales Agent activo con visibilidad real del funnel</p>
          </div>
        </div>
        <div className="hidden shrink-0 items-center gap-1.5 rounded-full bg-brand-50/80 px-3 py-1 xl:flex">
          <Clock size={10} className="text-brand-500" />
          <span className="text-[10px] font-semibold text-brand-600">Trabajando ahora</span>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3 xl:gap-3">
        {agents.map((agent) => (
          <AIAgentCard key={agent.name} {...agent} />
        ))}
      </div>

      <div className="mt-3 rounded-2xl border border-[rgba(17,17,16,0.06)] bg-[rgba(17,17,16,0.02)] p-2.5 xl:mt-4 xl:p-3">
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-500 xl:text-[11px] xl:tracking-[0.12em]">Funnel comercial</p>
          <p className="text-[10.5px] text-ink-400 xl:text-[11px]">Discovery a cierre</p>
        </div>
        <div className="grid grid-cols-2 gap-1.5 xl:grid-cols-4 xl:gap-2">
          {[
            { label: 'Discovery', value: funnel.discovery },
            { label: 'Considering', value: funnel.considering },
            { label: 'Checkout', value: funnel.checkout },
            { label: 'Cerrado', value: funnel.closed },
          ].map((step) => (
            <div
              key={step.label}
              className="rounded-2xl bg-white px-2.5 py-2 xl:px-3 xl:py-2.5"
              style={{ border: '1px solid rgba(17,17,16,0.06)' }}
            >
              <p className="text-[15px] font-bold leading-none tracking-tight text-ink-900 xl:text-[18px]">{step.value}</p>
              <p className="mt-1 text-[9.5px] text-ink-400 xl:text-[10px]">{step.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-1.5 border-t border-[rgba(17,17,16,0.05)] pt-3 xl:mt-4">
        <TrendingUp size={11} className="shrink-0 text-ink-400" />
        <p className="text-[11px] leading-snug text-ink-400">
          Sales Agent trabaja en paralelo con tu equipo humano, activo en tu inbox.
        </p>
      </div>
    </div>
  );
}
