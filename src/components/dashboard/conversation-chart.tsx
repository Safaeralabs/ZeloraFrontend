import { Link } from 'react-router-dom';

interface ConversationChartProps {
  conversations: { channel: string; status: string }[];
}

const CHANNEL_LABELS: Record<string, string> = {
  whatsapp: 'WhatsApp',
  web: 'Web Chat',
  app: 'App Chat',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  telegram: 'Telegram',
};

const CHANNEL_COLORS: Record<string, string> = {
  whatsapp:  '#059669',
  web:       '#2563eb',
  app:       '#7c3aed',
  instagram: '#c026d3',
  tiktok:    '#111110',
  telegram:  '#0284c7',
};

const STATUS_COLORS: Record<string, string> = {
  resuelto:   '#059669',
  nuevo:      '#2563eb',
  escalado:   '#d97706',
  en_proceso: '#7c3aed',
};

export function ConversationChart({ conversations }: ConversationChartProps) {
  const total = conversations.length;

  // By channel
  const channelCounts: Record<string, number> = {};
  for (const c of conversations) {
    const ch = c.channel || 'web';
    channelCounts[ch] = (channelCounts[ch] || 0) + 1;
  }
  const channels = Object.entries(channelCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  // By status
  const statusCounts: Record<string, number> = {};
  for (const c of conversations) {
    const st = c.status || 'nuevo';
    statusCounts[st] = (statusCounts[st] || 0) + 1;
  }
  const statuses = Object.entries(statusCounts).sort(([, a], [, b]) => b - a);

  if (total === 0) {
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
        <p className="text-[11px] font-semibold uppercase text-ink-400" style={{ letterSpacing: '0.14em' }}>
          Conversaciones por canal
        </p>
        <p className="mt-8 text-center text-sm text-ink-400">Sin datos aún</p>
      </div>
    );
  }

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
      <div className="mb-4 flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase text-ink-400" style={{ letterSpacing: '0.14em' }}>
          Conversaciones por canal
        </p>
        <span className="text-[11px] text-ink-400">{total} total</span>
      </div>

      {/* Channel bars */}
      <div className="space-y-2.5">
        {channels.map(([channel, count]) => {
          const pct = Math.round((count / total) * 100);
          const color = CHANNEL_COLORS[channel] ?? '#7c3aed';
          return (
            <div key={channel}>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[12px] font-medium text-ink-700">
                  {CHANNEL_LABELS[channel] ?? channel}
                </span>
                <span className="text-[11px] font-semibold text-ink-500">{count}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-ink-100">
                <div
                  className="h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, background: color }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Status distribution pills */}
      {statuses.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {statuses.map(([status, count]) => (
            <span
              key={status}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold"
              style={{
                background: `${STATUS_COLORS[status] ?? '#9a9789'}15`,
                color: STATUS_COLORS[status] ?? '#9a9789',
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: STATUS_COLORS[status] ?? '#9a9789' }}
              />
              {status} · {count}
            </span>
          ))}
        </div>
      )}

      <Link
        to="/inbox"
        className="mt-4 inline-block text-[11px] font-semibold text-brand-600 hover:text-brand-500"
      >
        Ver inbox →
      </Link>
    </div>
  );
}
