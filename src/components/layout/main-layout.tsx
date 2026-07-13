import { useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import {
  LayoutDashboard,
  MessageSquare,
  BookOpen,
  Plug,
  Package,
  ShoppingCart,
  Ticket,
  TrendingUp,
  Users,
  UserCheck,
  Building2,
  LogOut,
  Wifi,
  WifiOff,
  ChevronRight,
  Menu,
  X,
  CreditCard,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useWebSocket } from '../../hooks/useWebSocket';
import { NotificationBell } from '../ui/NotificationBell';
import { ZeloraLogo } from '../brand/zelora-logo';

const ICON_MAP: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  LayoutDashboard, MessageSquare, BookOpen, Plug, Package,
  ShoppingCart, Ticket,
  TrendingUp, Users, UserCheck, Building2,
};

const NAV_SECTIONS = [
  { label: 'Sales Agent', paths: ['/', '/inbox', '/knowledge-base', '/analytics'] },
  { label: 'Comercio', paths: ['/products', '/orders', '/promotions'] },
  { label: 'Canales', paths: ['/integrations', '/app-chat'] },
];

interface NavDef {
  label: string;
  path: string;
  icon: string;
  audience: 'all' | 'admin';
  /** When set, the entry is only shown while that channel is active. */
  channel?: 'app';
}

const ALL_NAV: NavDef[] = [
  { label: 'Sales Agent',         path: '/dashboard',     icon: 'LayoutDashboard', audience: 'all' },
  { label: 'Inbox',               path: '/inbox',         icon: 'MessageSquare',   audience: 'all' },
  { label: 'Base de conocimiento',path: '/knowledge-base',icon: 'BookOpen',        audience: 'all' },
  { label: 'Analytics',           path: '/analytics',     icon: 'TrendingUp',      audience: 'all' },
  { label: 'Catálogo',            path: '/products',      icon: 'Package',         audience: 'all' },
  { label: 'Pedidos',             path: '/orders',        icon: 'ShoppingCart',    audience: 'all' },
  { label: 'Promociones',         path: '/promotions',    icon: 'Ticket',          audience: 'all' },
  { label: 'App Chat',            path: '/app-chat',      icon: 'MessageSquare',   audience: 'all', channel: 'app' },
  { label: 'Canales',             path: '/integrations',  icon: 'Plug',            audience: 'all' },
  { label: 'Agentes',             path: '/admin/agents',  icon: 'Users',           audience: 'admin' },
  { label: 'Contactos',           path: '/admin/contacts',icon: 'UserCheck',       audience: 'admin' },
  { label: 'Organizacion',        path: '/admin/organizations', icon: 'Building2', audience: 'admin' },
];

const MOBILE_PRIMARY_NAV = [
  { label: 'Agente',   path: '/dashboard',     icon: 'LayoutDashboard' },
  { label: 'Inbox',    path: '/inbox',         icon: 'MessageSquare' },
  { label: 'Catálogo', path: '/products',      icon: 'Package' },
  { label: 'Base',     path: '/knowledge-base',icon: 'BookOpen' },
];

type NavEntry = (typeof ALL_NAV)[0];

function NavItem({ item, onClose }: { item: NavEntry; onClose?: () => void }) {
  const Icon = ICON_MAP[item.icon];
  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      className={({ isActive }) =>
        `group flex items-center gap-2.5 rounded-xl px-3 py-[7px] text-[13px] font-medium transition-all duration-150 ${
          isActive
            ? 'font-semibold'
            : ''
        }`
      }
      style={({ isActive }) => isActive
        ? { background: 'rgba(139,92,246,0.20)', color: '#ffffff' }
        : { color: 'rgba(255,255,255,0.58)' }
      }
      onMouseEnter={(e) => {
        const el = e.currentTarget;
        if (!el.classList.contains('font-semibold')) {
          el.style.background = 'rgba(255,255,255,0.07)';
          el.style.color = 'rgba(255,255,255,0.90)';
        }
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget;
        if (!el.classList.contains('font-semibold')) {
          el.style.background = '';
          el.style.color = 'rgba(255,255,255,0.58)';
        }
      }}
      onClick={onClose}
    >
      {Icon && <Icon size={14} className="shrink-0 opacity-80" />}
      <span className="truncate">{item.label}</span>
    </NavLink>
  );
}

export default function MainLayout() {
  const { agent, isAdmin, logout, orgName } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { connected } = useWebSocket('/ws/inbox/', 'subprotocol');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const organizationName = orgName || 'organizacion';
  const currentPath = location.pathname;

  // ── Channel visibility: hide channel-specific entries while inactive and
  // prompt once per login when the org has no active channel at all. Payment
  // gets the same once-per-login popup treatment, shown only after the
  // channel prompt has been resolved so we never stack two modals. ─────────
  const [activeChannels, setActiveChannels] = useState<Record<'app', boolean>>({ app: false });
  const [activePrompt, setActivePrompt] = useState<'channel' | 'payment' | null>(null);
  const [channelsRefreshKey, setChannelsRefreshKey] = useState(0);
  const prevPathRef = useRef(currentPath);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([
      api.getAppChatConnection(),
      api.getWebWidgetConnection(),
      api.getWhatsAppConnection(),
      api.getOnboardingProfile(),
    ]).then(([appResult, webResult, waResult, profileResult]) => {
      if (cancelled) return;
      const appActive = appResult.status === 'fulfilled' ? (appResult.value.is_active ?? false) : false;
      const webActive = webResult.status === 'fulfilled' ? (webResult.value.is_active ?? false) : false;
      const waActive = waResult.status === 'fulfilled' ? (waResult.value.is_active ?? false) : false;
      setActiveChannels({ app: appActive });
      const anyChannelActive = appActive || webActive || waActive;
      const hasPaymentMethod = profileResult.status === 'fulfilled'
        ? (profileResult.value.payment_methods || []).length > 0
        : true; // unknown → don't nag on a failed fetch

      if (!anyChannelActive && !sessionStorage.getItem('zelora_channel_prompt_shown')) {
        sessionStorage.setItem('zelora_channel_prompt_shown', '1');
        setActivePrompt('channel');
      } else if (!hasPaymentMethod && !sessionStorage.getItem('zelora_payment_prompt_shown')) {
        sessionStorage.setItem('zelora_payment_prompt_shown', '1');
        setActivePrompt('payment');
      }
    });
    return () => { cancelled = true; };
  }, [channelsRefreshKey]);

  // Re-check when leaving the integrations or organizations page — the user
  // may have just activated a channel or configured a payment method.
  useEffect(() => {
    const leftIntegrations = prevPathRef.current.startsWith('/integrations') && !currentPath.startsWith('/integrations');
    const leftOrganizations = prevPathRef.current.startsWith('/admin/organizations') && !currentPath.startsWith('/admin/organizations');
    if (leftIntegrations || leftOrganizations) {
      setChannelsRefreshKey((k) => k + 1);
    }
    prevPathRef.current = currentPath;
  }, [currentPath]);

  const sectionItems = NAV_SECTIONS.map((section) => ({
    ...section,
    items: ALL_NAV.filter(
      (n) =>
        section.paths.includes(n.path)
        && n.audience !== 'admin'
        && (!n.channel || activeChannels[n.channel]),
    ),
  }));
  const adminItems = ALL_NAV.filter((n) => n.audience === 'admin');
  const mobilePrimaryItems = useMemo(
    () => MOBILE_PRIMARY_NAV.map((item) => ({ ...item, icon: ICON_MAP[item.icon] })),
    [],
  );

  /* ── Sidebar (dark violet) ───────────────────────────────── */
  const sidebar = (
    <div
      className="flex h-full flex-col"
      style={{ background: '#17103a', borderRight: '1px solid rgba(124,58,237,0.18)' }}
    >
      {/* Logo */}
      <div
        className="flex items-center justify-between px-4 pb-4 pt-5"
        style={{ borderBottom: '1px solid rgba(124,58,237,0.14)' }}
      >
        <ZeloraLogo size={28} textSize={15} />
        <button
          className="rounded-xl p-1.5 transition-colors lg:hidden"
          style={{ color: 'rgba(255,255,255,0.40)' }}
          onClick={() => setSidebarOpen(false)}
        >
          <X size={14} />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {sectionItems.map((section) => (
          <div key={section.label}>
            <p
              className="px-3 pb-1.5 text-[9px] font-semibold uppercase"
              style={{ color: 'rgba(255,255,255,0.28)', letterSpacing: '0.18em' }}
            >
              {section.label}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavItem key={item.path} item={item} onClose={() => setSidebarOpen(false)} />
              ))}
            </div>
          </div>
        ))}

        {isAdmin && (
          <div>
            <p
              className="px-3 pb-1.5 text-[9px] font-semibold uppercase"
              style={{ color: 'rgba(255,255,255,0.28)', letterSpacing: '0.18em' }}
            >
              Admin
            </p>
            <div className="space-y-0.5">
              {adminItems.map((item) => (
                <NavItem key={item.path} item={item} onClose={() => setSidebarOpen(false)} />
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* Profile footer */}
      <div style={{ borderTop: '1px solid rgba(124,58,237,0.14)' }} className="p-3">
        <button
          onClick={() => { navigate('/profile'); setSidebarOpen(false); }}
          className="group flex w-full items-center gap-3 rounded-xl p-2 transition-colors"
          style={{ color: 'rgba(255,255,255,0.70)' }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.07)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = ''; }}
        >
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
            style={{ background: 'rgba(139,92,246,0.28)', color: '#c4b5fd' }}
          >
            {agent?.nombre?.split(' ').map((n) => n[0]).join('').slice(0, 2) || 'AG'}
          </div>
          <div className="min-w-0 flex-1 text-left">
            <p className="truncate text-[12px] font-semibold text-white">
              {agent?.nombre || 'Agente'}
            </p>
            <p className="truncate text-[11px] capitalize" style={{ color: 'rgba(255,255,255,0.40)' }}>
              {agent?.rol || 'asesor'}
            </p>
          </div>
          <ChevronRight size={12} style={{ color: 'rgba(255,255,255,0.25)' }} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh overflow-hidden" style={{ background: '#17103a' }}>
      {/* Desktop sidebar */}
      <div className="hidden w-52 shrink-0 flex-col lg:flex">{sidebar}</div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0"
            style={{ background: 'rgba(17,8,40,0.60)', backdropFilter: 'blur(4px)' }}
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative h-full w-[84vw] max-w-[300px] shadow-float">
            {sidebar}
          </div>
        </div>
      )}

      {/* Main area — cream + dot grid */}
      <div
        className="flex flex-1 flex-col overflow-hidden"
        style={{
          background: '#f7f4ef',
          backgroundImage: 'radial-gradient(circle, rgba(17,17,16,0.08) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          borderRadius: '16px 0 0 16px',
        }}
      >
        {/* Top bar */}
        <header
          className="sticky top-0 z-30 flex h-11 shrink-0 items-center gap-2.5 px-3 sm:px-4"
          style={{
            background: 'rgba(247,244,239,0.90)',
            borderBottom: '1px solid rgba(17,17,16,0.07)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
          }}
        >
          <button
            className="rounded-xl p-1.5 text-ink-500 transition-colors hover:bg-[rgba(17,17,16,0.06)] hover:text-ink-800 lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={17} />
          </button>

          {/* Org pill */}
          <div
            className="flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px]"
            style={{
              background: 'rgba(255,255,255,0.80)',
              border: '1px solid rgba(17,17,16,0.09)',
            }}
          >
            <div
              className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full"
              style={{ background: '#7c3aed' }}
            >
              <Building2 size={8} className="text-white" />
            </div>
            <span className="max-w-[110px] truncate font-semibold capitalize text-ink-700 sm:max-w-none">
              {organizationName}
            </span>
          </div>

          <div className="flex-1" />

          {/* Status + actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                connected
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-red-50/80 text-red-500'
              }`}
            >
              {connected ? <Wifi size={10} /> : <WifiOff size={10} />}
              <span className="hidden md:block">
                {connected ? 'En vivo' : 'Offline'}
              </span>
            </div>

            <NotificationBell />

            <button
              onClick={logout}
              className="rounded-full p-1.5 text-ink-400 transition-colors hover:bg-[rgba(17,17,16,0.06)] hover:text-red-500"
              title="Cerrar sesion"
            >
              <LogOut size={15} />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-hidden pb-20 lg:pb-0">
          <Outlet />
        </main>

        {/* Mobile bottom nav */}
        <nav
          className="fixed inset-x-0 bottom-0 z-30 px-2 pb-[calc(env(safe-area-inset-bottom,0px)+0.4rem)] pt-2 lg:hidden"
          style={{
            background: 'rgba(23,16,58,0.97)',
            borderTop: '1px solid rgba(124,58,237,0.20)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
          }}
        >
          <div className="grid grid-cols-5 gap-1">
            {mobilePrimaryItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.path === '/'
                  ? currentPath === '/'
                  : currentPath === item.path ||
                    currentPath.startsWith(`${item.path}/`);
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className="flex min-h-[52px] flex-col items-center justify-center rounded-xl px-1 py-2 text-[10px] font-semibold transition-all duration-150"
                  style={isActive
                    ? { background: 'rgba(139,92,246,0.22)', color: '#ffffff' }
                    : { color: 'rgba(255,255,255,0.45)' }
                  }
                >
                  <Icon size={16} />
                  <span className="mt-1">{item.label}</span>
                </NavLink>
              );
            })}

            <button
              onClick={() => setSidebarOpen(true)}
              className="flex min-h-[52px] flex-col items-center justify-center rounded-xl px-1 py-2 text-[10px] font-semibold transition-colors"
              style={{ color: 'rgba(255,255,255,0.40)' }}
            >
              <Menu size={16} />
              <span className="mt-1">Mas</span>
            </button>
          </div>
        </nav>
      </div>

      {/* No-active-channel prompt (once per login) */}
      {activePrompt === 'channel' && !currentPath.startsWith('/integrations') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="absolute inset-0"
            style={{ background: 'rgba(17,8,40,0.55)', backdropFilter: 'blur(4px)' }}
            onClick={() => setActivePrompt(null)}
          />
          <div
            className="relative w-full max-w-sm rounded-3xl bg-white px-6 py-7 text-center shadow-float"
            style={{ border: '1px solid rgba(17,17,16,0.08)' }}
          >
            <div
              className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl text-white"
              style={{ background: '#7c3aed' }}
            >
              <Plug size={20} />
            </div>
            <h2 className="text-lg font-bold text-ink-900">Activa un canal para vender</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-500">
              Tu agente está listo, pero aún no tiene por dónde recibir clientes.
              Activa App Chat o Web Widget para empezar a recibir conversaciones reales.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                onClick={() => { setActivePrompt(null); navigate('/integrations'); }}
                className="inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
                style={{ background: '#7c3aed' }}
              >
                Ir a canales
                <ChevronRight size={15} />
              </button>
              <button
                onClick={() => setActivePrompt(null)}
                className="rounded-2xl px-5 py-2.5 text-sm font-semibold text-ink-400 transition hover:text-ink-600"
              >
                Después
              </button>
            </div>
          </div>
        </div>
      )}

      {/* No-payment-method prompt (once per login, after the channel prompt) */}
      {activePrompt === 'payment' && !currentPath.startsWith('/admin/organizations') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="absolute inset-0"
            style={{ background: 'rgba(17,8,40,0.55)', backdropFilter: 'blur(4px)' }}
            onClick={() => setActivePrompt(null)}
          />
          <div
            className="relative w-full max-w-sm rounded-3xl bg-white px-6 py-7 text-center shadow-float"
            style={{ border: '1px solid rgba(17,17,16,0.08)' }}
          >
            <div
              className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl text-white"
              style={{ background: '#7c3aed' }}
            >
              <CreditCard size={20} />
            </div>
            <h2 className="text-lg font-bold text-ink-900">Configura un metodo de pago</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-500">
              Tu agente aun no puede cerrar ventas — activa Nequi, transferencia o efectivo
              con los datos reales para que pueda cobrarle a tus clientes.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                onClick={() => { setActivePrompt(null); navigate('/admin/organizations'); }}
                className="inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
                style={{ background: '#7c3aed' }}
              >
                Configurar pago
                <ChevronRight size={15} />
              </button>
              <button
                onClick={() => setActivePrompt(null)}
                className="rounded-2xl px-5 py-2.5 text-sm font-semibold text-ink-400 transition hover:text-ink-600"
              >
                Después
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
