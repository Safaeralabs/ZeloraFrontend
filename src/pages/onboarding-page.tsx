import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Loader2, MessageSquare, Send, SkipForward, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import type { OnboardingProfileApiItem, OnboardingProfilePayload } from '../services/api';
import { useNotification } from '../contexts/NotificationContext';

type ActivationStep = 1 | 2 | 3;

const STEPS: Array<{ id: ActivationStep; title: string; description: string }> = [
  { id: 1, title: 'Contexto', description: 'Qué vendes y a quién le vendes' },
  { id: 2, title: 'Tu asistente', description: 'Personalidad y tono de respuesta' },
  { id: 3, title: 'Pruébalo', description: 'Chatea con tu agente antes de entrar' },
];

const SELL_PLACEHOLDERS = [
  'Ej: Ropa deportiva para mujeres que compran por Instagram',
  'Ej: Servicios de contabilidad para pymes en Colombia',
  'Ej: Suplementos deportivos al por mayor para gimnasios',
  'Ej: Seguros de vida y salud para empleados de empresas',
];

const TO_PLACEHOLDERS = [
  'Ej: Mujeres de 20-35 años que compran desde WhatsApp o Instagram',
  'Ej: Dueños de negocios pequeños que necesitan llevar sus cuentas',
  'Ej: Gerentes de gimnasios que compran al por mayor cada mes',
  'Ej: Directores de RRHH que buscan beneficios para sus empleados',
];

function useCyclePlaceholder(items: string[], active: boolean, interval = 3000) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % items.length), interval);
    return () => clearInterval(id);
  }, [items.length, interval, active]);
  return items[index];
}

type FormLevel = 'formal' | 'balanced' | 'casual';

function emptyProfile(): OnboardingProfileApiItem {
  return {
    organization_name: '',
    website: '',
    timezone: 'America/Bogota',
    tax_id: '',
    contact_email: '',
    contact_phone: '',
    payment_methods: [],
    payment_settings: {},
    what_you_sell: '',
    who_you_sell_to: '',
    sales_agent_name: 'Sales Agent',
    sales_agent_profile: {
      agent_persona: '',
      mission_statement: '',
      greeting_message: '',
      response_language: 'auto',
      competitor_response: '',
      brand_profile: {},
      sales_playbook: {},
      buyer_model: {},
      commerce_rules: {},
    },
    quick_knowledge_text: '',
    quick_knowledge_links: [],
    quick_knowledge_files: [],
    activation_tasks: {
      knowledge_status: 'pending',
      channels_status: 'pending',
      agent_test_status: 'pending',
      agent_tested_at: null,
    },
    initial_onboarding_completed: false,
    brand_profile: {
      tone_of_voice: '',
      formality_level: 'balanced',
      brand_personality: '',
      value_proposition: '',
      key_differentiators: [],
      preferred_closing_style: '',
      urgency_style: 'soft',
      recommended_phrases: [],
      avoid_phrases: [],
      voice_examples: [],
    },
    sales_playbook: {},
    buyer_model: {},
    commerce_rules: {},
    locale_settings: {
      language: 'es',
      date_format: 'DD/MM/YYYY',
      default_response_language: true,
      session_timeout_minutes: 480,
    },
    notification_settings: { items: [] },
    ai_preferences: {
      provider: 'gpt4',
      copilot_model: 'gpt-4o',
      summary_model: 'gpt-4.1-nano',
      temperature: 0.55,
      max_tokens: 350,
      confidence_threshold: 75,
      copilot_suggestions: 3,
      sentiment_analysis: true,
      auto_summary: true,
      qa_scoring: true,
    },
    optimization_profile: { status: 'not_started', last_updated_at: null },
    onboarding_status: 'draft',
    completed_step: 1,
  };
}

// ── Test chat: the merchant plays customer against their own live agent ──────

interface TestChatMessage {
  id: string;
  role: 'user' | 'bot';
  content: string;
}

const TEST_CHAT_SUGGESTIONS = ['Hola, ¿qué venden?', '¿Cuánto cuesta?', 'Me interesa, ¿cómo pago?'];

function AgentTestChat({ agentName, onFirstReply }: { agentName: string; onFirstReply: () => void }) {
  const [orgSlug, setOrgSlug] = useState('');
  const [sessionId] = useState(() => `onboarding-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`);
  const [sessionToken, setSessionToken] = useState('');
  const [messages, setMessages] = useState<TestChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [setupError, setSetupError] = useState('');
  const gotFirstReply = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    async function setup() {
      try {
        const access = await api.createAppChatSandboxSession(sessionId);
        if (cancelled) return;
        setOrgSlug(access.organization_slug);
        setSessionToken(access.session_token);
      } catch {
        if (!cancelled) setSetupError('No se pudo preparar el chat de prueba. Puedes probar tu agente después desde el inbox.');
      }
    }
    void setup();
    return () => { cancelled = true; };
  }, [sessionId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  const ready = !!orgSlug && !!sessionToken;

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || !ready || sending) return;
    setInput('');
    setSending(true);
    setMessages((prev) => [...prev, { id: `local-${Date.now()}`, role: 'user', content: trimmed }]);
    try {
      const response = await api.sendAppChatMessage({
        organization_slug: orgSlug,
        session_id: sessionId,
        session_token: sessionToken,
        message: trimmed,
        platform: 'unknown',
        nombre: 'Cliente de prueba',
      });
      const botMessages = (response.messages || []).filter((item) => item.role !== 'user');
      if (botMessages.length > 0) {
        setMessages((prev) => [
          ...prev,
          ...botMessages.map((item) => ({ id: item.id, role: 'bot' as const, content: item.content })),
        ]);
        if (!gotFirstReply.current) {
          gotFirstReply.current = true;
          onFirstReply();
        }
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `err-${Date.now()}`, role: 'bot', content: 'Ups, no pude responder ahora mismo. Intenta de nuevo en unos segundos.' },
      ]);
    } finally {
      setSending(false);
    }
  }

  if (setupError) {
    return (
      <div className="rounded-2xl px-4 py-4 text-sm" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.20)', color: 'rgba(255,255,255,0.65)' }}>
        {setupError}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[24px]" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.10)' }}>
      <div className="flex items-center gap-2.5 px-4 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex h-8 w-8 items-center justify-center rounded-xl text-white" style={{ background: '#7c3aed' }}>
          <MessageSquare size={15} />
        </div>
        <div>
          <p className="text-sm font-semibold text-white">{agentName || 'Tu agente'}</p>
          <p className="text-[11px]" style={{ color: 'rgba(255,255,255,0.40)' }}>
            Haz de cliente — respuestas reales con tu configuración
          </p>
        </div>
      </div>

      <div ref={scrollRef} className="h-64 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-3">
            <p className="text-center text-sm" style={{ color: 'rgba(255,255,255,0.40)' }}>
              {ready ? 'Escríbele como lo haría un cliente:' : 'Preparando tu agente…'}
            </p>
            {ready && (
              <div className="flex flex-wrap justify-center gap-2">
                {TEST_CHAT_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void send(suggestion)}
                    className="rounded-full px-3 py-1.5 text-xs font-medium transition hover:opacity-80"
                    style={{ background: 'rgba(124,58,237,0.18)', border: '1px solid rgba(124,58,237,0.35)', color: 'rgba(255,255,255,0.80)' }}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {messages.map((message) => (
          <div key={message.id} className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
            <div
              className="max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed"
              style={
                message.role === 'user'
                  ? { background: '#7c3aed', color: 'white' }
                  : { background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.10)', color: 'rgba(255,255,255,0.85)' }
              }
            >
              {message.content}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-sm" style={{ background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.50)' }}>
              <Loader2 size={13} className="animate-spin" />
              escribiendo…
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); void send(input); }}
        className="flex items-center gap-2 px-3 py-3"
        style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={!ready || sending}
          placeholder={ready ? 'Escribe como cliente…' : 'Preparando…'}
          className="w-full rounded-xl px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-white/30 disabled:opacity-50"
          style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}
        />
        <button
          type="submit"
          disabled={!ready || sending || !input.trim()}
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-white transition hover:opacity-90 disabled:opacity-40"
          style={{ background: '#7c3aed' }}
        >
          <Send size={15} />
        </button>
      </form>
    </div>
  );
}

const DARK_BG = {
  background: '#17103a',
  backgroundImage: 'radial-gradient(circle, rgba(139,92,246,0.10) 1px, transparent 1px)',
  backgroundSize: '28px 28px',
} as const;

const GLOW_ORBS = [
  'radial-gradient(ellipse 60% 50% at 80% 10%, rgba(139,92,246,0.18) 0%, transparent 65%)',
  'radial-gradient(ellipse 50% 45% at 15% 80%, rgba(109,40,217,0.14) 0%, transparent 60%)',
].join(',');

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { showError, showInfo, showSuccess } = useNotification();
  const [step, setStep] = useState<ActivationStep>(1);
  const [profile, setProfile] = useState<OnboardingProfileApiItem>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [agentName, setAgentName] = useState('');
  const [formality, setFormality] = useState<FormLevel>('balanced');
  const [greeting, setGreeting] = useState('');

  const [starTitle, setStarTitle] = useState('');
  const [starPrice, setStarPrice] = useState('');
  const [starDescription, setStarDescription] = useState('');
  const [hasProducts, setHasProducts] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.getProducts()
      .then((items) => { if (!cancelled && items.length > 0) setHasProducts(true); })
      .catch(() => { /* catalog check is best-effort */ });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadProfile() {
      try {
        const data = await api.getOnboardingProfile();
        if (cancelled) return;
        const nextProfile = { ...emptyProfile(), ...data };
        setProfile(nextProfile);
        setAgentName(nextProfile.sales_agent_name || 'Sales Agent');
        setFormality((nextProfile.brand_profile?.formality_level as FormLevel) || 'balanced');
        setGreeting(nextProfile.sales_agent_profile?.greeting_message || '');
        if (nextProfile.initial_onboarding_completed) {
          setStep(3);
        } else {
          setStep((Math.min(nextProfile.completed_step || 1, 3) as ActivationStep) || 1);
        }
      } catch (error) {
        if (!cancelled) showError('Activación', error instanceof Error ? error.message : 'No se pudo cargar la activación inicial.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadProfile();
    return () => { cancelled = true; };
  }, [showError]);

  const completionPct = useMemo(() => Math.round((step / STEPS.length) * 100), [step]);

  function updateProfile(patch: Partial<OnboardingProfileApiItem>) {
    setProfile((current) => ({ ...current, ...patch }));
  }

  async function persistProfile(patch?: OnboardingProfilePayload) {
    setSaving(true);
    try {
      const saved = await api.updateOnboardingProfile({ ...patch, completed_step: patch?.completed_step ?? step });
      setProfile((current) => ({ ...current, ...saved }));
      return saved;
    } catch (error) {
      showError('Activación', error instanceof Error ? error.message : 'No se pudo guardar.');
      return null;
    } finally {
      setSaving(false);
    }
  }

  function stepOneValid() {
    return (profile.what_you_sell || '').trim().length >= 6 && (profile.who_you_sell_to || '').trim().length >= 6;
  }

  async function createStarProduct(): Promise<boolean> {
    const title = starTitle.trim();
    const price = Number(starPrice.replace(/[.,\s]/g, ''));
    if (!title && !starPrice.trim()) return true; // optional — skip silently
    if (!title || !Number.isFinite(price) || price <= 0) {
      showInfo('Producto estrella', 'Dale un nombre y un precio válido a tu producto, o deja ambos campos vacíos para continuar sin él.');
      return false;
    }
    try {
      await api.createProduct({
        title,
        brand: '',
        category: '',
        description: starDescription.trim(),
        offer_type: 'physical',
        price_type: 'fixed',
        service_mode: 'not_applicable',
        requires_booking: false,
        requires_shipping: true,
        service_duration_minutes: 0,
        capacity: 0,
        fulfillment_notes: '',
        attributes: {},
        images: [],
        tags: [],
        status: 'active',
        is_active: true,
        variants: [{ sku: `star-${Date.now().toString(36)}`, name: 'Único', price, stock: 10 }],
      });
      setHasProducts(true);
      showSuccess('Producto creado', `"${title}" ya está en tu catálogo — tu agente podrá ofrecerlo en el chat de prueba.`);
      return true;
    } catch (error) {
      showError('Producto estrella', error instanceof Error ? error.message : 'No se pudo crear el producto. Puedes agregarlo después.');
      return false;
    }
  }

  async function handleNextFromStepOne() {
    if (!stepOneValid()) { showInfo('Activación', 'Cuéntanos brevemente qué vendes y a quién le vendes.'); return; }
    if (!hasProducts && !(await createStarProduct())) return;
    const saved = await persistProfile({ what_you_sell: (profile.what_you_sell || '').trim(), who_you_sell_to: (profile.who_you_sell_to || '').trim(), onboarding_status: 'in_progress', completed_step: 2 });
    if (saved) setStep(2);
  }

  function handleAgentTested() {
    const tasks = {
      ...profile.activation_tasks,
      agent_test_status: 'completed' as const,
      agent_tested_at: new Date().toISOString(),
    };
    updateProfile({ activation_tasks: tasks });
    void api.updateOnboardingProfile({ activation_tasks: tasks }).catch(() => { /* best-effort */ });
  }

  async function handleContinueFromBrand() {
    const saved = await persistProfile({
      sales_agent_name: agentName.trim() || 'Sales Agent',
      brand_profile: { ...(profile.brand_profile || {}), formality_level: formality },
      sales_agent_profile: { ...(profile.sales_agent_profile || {}), greeting_message: greeting.trim() },
      completed_step: 3,
    });
    if (saved) setStep(3);
  }

  async function handleSkipBrand() {
    const saved = await persistProfile({ completed_step: 3 });
    if (saved) setStep(3);
  }

  async function handleFinish() {
    const saved = await persistProfile({ initial_onboarding_completed: true, onboarding_status: 'completed', completed_step: 3 });
    if (saved) {
      showSuccess('Todo listo', 'Ya estás dentro. Empieza a activar valor desde el dashboard.');
      navigate('/dashboard');
    }
  }

  const sellPlaceholder = useCyclePlaceholder(SELL_PLACEHOLDERS, !profile.what_you_sell);
  const toPlaceholder = useCyclePlaceholder(TO_PLACEHOLDERS, !profile.who_you_sell_to);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={DARK_BG}>
        <div className="flex items-center gap-3 text-sm font-medium" style={{ color: 'rgba(255,255,255,0.55)' }}>
          <Loader2 size={18} className="animate-spin" />
          Preparando tu espacio...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen min-h-dvh px-3 py-4 sm:px-4 sm:py-8" style={DARK_BG}>
      <div aria-hidden style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0, background: GLOW_ORBS }} />

      <div className="relative z-10 mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32 }}
          className="rounded-[28px] p-5 sm:p-8"
          style={{
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.10)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.40), inset 0 1px 0 rgba(255,255,255,0.08)',
          }}
        >
          {/* Header */}
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: 'rgba(139,92,246,0.85)' }}>
              Tu espacio está activo
            </p>
            <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl" style={{ letterSpacing: '-0.02em' }}>
              Entra rápido y empieza a ver valor
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.45)' }}>
              Primero activamos tu cuenta. Después podrás ajustar cómo responde tu asistente con más detalle.
            </p>
          </div>

          {/* Step indicators */}
          <div className="mb-6 grid gap-2 sm:grid-cols-3">
            {STEPS.map((item) => {
              const active = step === item.id;
              const completed = step > item.id || profile.completed_step > item.id || (item.id === 3 && profile.initial_onboarding_completed);
              return (
                <button
                  key={item.id}
                  onClick={() => setStep(item.id)}
                  className="rounded-2xl px-4 py-3 text-left transition"
                  style={
                    active
                      ? { background: 'rgba(124,58,237,0.20)', border: '1px solid rgba(124,58,237,0.40)' }
                      : { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }
                  }
                >
                  <div
                    className="mb-2 inline-flex h-8 w-8 items-center justify-center rounded-xl"
                    style={
                      completed || active
                        ? { background: '#7c3aed', color: 'white' }
                        : { background: 'rgba(255,255,255,0.10)', color: 'rgba(255,255,255,0.40)' }
                    }
                  >
                    {completed ? <CheckCircle2 size={16} /> : <span className="text-sm font-bold">{item.id}</span>}
                  </div>
                  <p className="text-sm font-semibold text-white">{item.title}</p>
                  <p className="mt-1 text-xs" style={{ color: 'rgba(255,255,255,0.45)' }}>{item.description}</p>
                </button>
              );
            })}
          </div>

          {/* Progress bar */}
          <div className="mb-8 h-2 rounded-full" style={{ background: 'rgba(255,255,255,0.10)' }}>
            <div className="h-2 rounded-full transition-all" style={{ width: `${completionPct}%`, background: '#7c3aed' }} />
          </div>

          {/* Step 1: Contexto */}
          {step === 1 && (
            <div className="space-y-5">
              <label className="space-y-2">
                <span className="block text-sm font-semibold text-white">¿Qué vendes?</span>
                <textarea
                  value={profile.what_you_sell}
                  onChange={(e) => updateProfile({ what_you_sell: e.target.value })}
                  rows={3}
                  placeholder={sellPlaceholder}
                  className="w-full rounded-2xl px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/30"
                  style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', resize: 'none' }}
                />
              </label>

              <label className="space-y-2">
                <span className="block text-sm font-semibold text-white">¿A quién le vendes?</span>
                <textarea
                  value={profile.who_you_sell_to}
                  onChange={(e) => updateProfile({ who_you_sell_to: e.target.value })}
                  rows={3}
                  placeholder={toPlaceholder}
                  className="w-full rounded-2xl px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/30"
                  style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', resize: 'none' }}
                />
              </label>

              {!hasProducts ? (
                <div className="space-y-3 rounded-2xl px-4 py-4" style={{ background: 'rgba(124,58,237,0.10)', border: '1px solid rgba(124,58,237,0.25)' }}>
                  <div>
                    <span className="block text-sm font-semibold text-white">Tu producto estrella</span>
                    <p className="mt-1 text-xs" style={{ color: 'rgba(255,255,255,0.45)' }}>
                      El que más vendes. Con esto tu agente podrá ofrecerlo de verdad en el chat de prueba del último paso.
                    </p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
                    <input
                      value={starTitle}
                      onChange={(e) => setStarTitle(e.target.value)}
                      placeholder="Nombre — Ej: Leggings Push Up Negro"
                      className="w-full rounded-xl px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-white/30"
                      style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}
                    />
                    <input
                      value={starPrice}
                      onChange={(e) => setStarPrice(e.target.value)}
                      placeholder="Precio — Ej: 89000"
                      inputMode="numeric"
                      className="w-full rounded-xl px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-white/30"
                      style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}
                    />
                  </div>
                  <input
                    value={starDescription}
                    onChange={(e) => setStarDescription(e.target.value)}
                    placeholder="Una línea sobre el producto (opcional)"
                    className="w-full rounded-xl px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-white/30"
                    style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}
                  />
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-2xl px-4 py-3 text-sm" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.20)', color: 'rgba(255,255,255,0.65)' }}>
                  <CheckCircle2 size={15} style={{ color: '#34d399' }} />
                  Ya tienes productos en tu catálogo — tu agente los usará en el chat de prueba.
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
                <p className="text-xs" style={{ color: 'rgba(255,255,255,0.40)' }}>
                  Esto nos ayuda a empezar con el contexto correcto sin frenar tu entrada.
                </p>
                <button
                  onClick={() => void handleNextFromStepOne()}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
                  style={{ background: '#7c3aed' }}
                >
                  Continuar
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Tu asistente */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-bold text-white">Dale personalidad a tu asistente</h2>
                <p className="mt-1 text-sm" style={{ color: 'rgba(255,255,255,0.45)' }}>
                  Opcional — puedes ajustarlo después con más detalle.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-white">Nombre del asistente</label>
                <input
                  value={agentName}
                  onChange={(e) => setAgentName(e.target.value)}
                  placeholder="Ej: Sara, Max, Asistente Zelora"
                  className="w-full rounded-2xl px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/30"
                  style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}
                />
              </div>

              <div className="space-y-2">
                <span className="block text-sm font-semibold text-white">Tono de comunicación</span>
                <div className="flex gap-2">
                  {(['formal', 'balanced', 'casual'] as FormLevel[]).map((level) => {
                    const labels: Record<FormLevel, string> = { formal: 'Formal', balanced: 'Balanceado', casual: 'Cercano' };
                    const isActive = formality === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setFormality(level)}
                        className="flex-1 rounded-xl py-2.5 text-sm font-semibold transition"
                        style={
                          isActive
                            ? { background: 'rgba(124,58,237,0.25)', border: '1px solid rgba(124,58,237,0.50)', color: 'white' }
                            : { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.10)', color: 'rgba(255,255,255,0.60)' }
                        }
                      >
                        {labels[level]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-white">Mensaje de bienvenida</label>
                <textarea
                  value={greeting}
                  onChange={(e) => setGreeting(e.target.value)}
                  rows={3}
                  placeholder="Ej: Hola, soy Sara. Estoy aquí para ayudarte a encontrar lo que necesitas."
                  className="w-full rounded-2xl px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/30"
                  style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', resize: 'none' }}
                />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-2 text-sm font-semibold transition"
                  style={{ color: 'rgba(255,255,255,0.55)' }}
                >
                  <ChevronLeft size={16} />
                  Volver
                </button>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    onClick={() => void handleSkipBrand()}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition"
                    style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.10)', color: 'rgba(255,255,255,0.65)' }}
                  >
                    <SkipForward size={16} />
                    Omitir por ahora
                  </button>
                  <button
                    onClick={() => void handleContinueFromBrand()}
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
                    style={{ background: '#7c3aed' }}
                  >
                    Continuar
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Pruébalo */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-white">Conoce a tu vendedor</h2>
                <p className="mt-1 text-sm" style={{ color: 'rgba(255,255,255,0.55)' }}>
                  Este es el agente que atenderá a tus clientes, configurado con lo que acabas de contarnos.
                  Escríbele como si fueras un cliente y míralo vender.
                </p>
              </div>

              <AgentTestChat agentName={agentName} onFirstReply={handleAgentTested} />

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: 'rgba(255,255,255,0.40)' }}>
                  Qué sigue
                </p>
                <div className="mt-3 grid gap-3">
                  {[
                    { title: 'Carga conocimiento', description: 'Agrega información útil para responder mejor desde el primer día.', status: profile.activation_tasks.knowledge_status, actionLabel: 'Abrir conocimiento', href: '/knowledge-base' },
                    { title: 'Activa un canal', description: 'Conecta App Chat o Web Widget para empezar a recibir conversaciones.', status: profile.activation_tasks.channels_status, actionLabel: 'Abrir canales', href: '/integrations' },
                    { title: 'Prueba tu agente', description: 'Haz una prueba rápida para ver cómo se comporta dentro del producto.', status: profile.activation_tasks.agent_test_status, actionLabel: 'Abrir inbox', href: '/inbox' },
                  ].map((item) => {
                    const isCompleted = item.status === 'completed';
                    const isInProgress = item.status === 'in_progress';
                    const cardStyle = isCompleted
                      ? { background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.20)' }
                      : isInProgress
                      ? { background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.20)' }
                      : { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' };
                    const pillStyle = isCompleted
                      ? { background: 'rgba(16,185,129,0.15)', color: '#34d399', border: '1px solid rgba(16,185,129,0.25)' }
                      : isInProgress
                      ? { background: 'rgba(245,158,11,0.15)', color: '#fbbf24', border: '1px solid rgba(245,158,11,0.25)' }
                      : { background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.50)', border: '1px solid rgba(255,255,255,0.12)' };
                    const statusLabel = isCompleted ? 'Completado' : isInProgress ? 'En progreso' : 'Pendiente';
                    return (
                      <div key={item.title} className="rounded-2xl px-4 py-4" style={cardStyle}>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="text-sm font-semibold text-white">{item.title}</p>
                            <p className="mt-1 text-xs" style={{ color: 'rgba(255,255,255,0.45)' }}>{item.description}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wide" style={pillStyle}>
                              {statusLabel}
                            </span>
                            <Link
                              to={item.href}
                              className="rounded-xl px-3 py-2 text-xs font-semibold transition"
                              style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.75)' }}
                            >
                              {item.actionLabel}
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 text-sm font-semibold transition"
                  style={{ color: 'rgba(255,255,255,0.55)' }}
                >
                  <ChevronLeft size={16} />
                  Volver
                </button>
                <button
                  onClick={() => void handleFinish()}
                  disabled={saving}
                  className="group inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold text-white shadow-card transition hover:opacity-90 disabled:opacity-60"
                  style={{ background: '#7c3aed' }}
                >
                  <Sparkles size={16} className="transition group-hover:scale-110" />
                  Ir a mi espacio
                  <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
