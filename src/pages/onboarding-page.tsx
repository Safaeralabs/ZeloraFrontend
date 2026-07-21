import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Camera, CheckCircle2, ChevronLeft, ChevronRight, Loader2, Send, SkipForward, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import type { OnboardingProfileApiItem, OnboardingProfilePayload } from '../services/api';
import { useNotification } from '../contexts/NotificationContext';
import { ZeloraLogo } from '../components/brand/zelora-logo';
import { VoiceImportWizard } from '../components/voice/voice-import-wizard';
import { BrandBackground } from '../components/brand/brand-background';
import { VIOLET, GRADIENT, GLASS, INPUT_DARK, PAGE_BG, BRAND_FX_CSS } from '../components/brand/brand-styles';

type ActivationStep = 1 | 2 | 3;

const STEPS: Array<{ id: ActivationStep; title: string; description: string }> = [
  { id: 1, title: 'Contexto', description: 'Qué vendes y a quién le vendes' },
  { id: 2, title: 'Tu asistente', description: 'Personalidad y tono de respuesta' },
  { id: 3, title: 'Pruébalo', description: 'Chatea con tu agente antes de entrar' },
];

const SELL_PLACEHOLDERS = [
  'Ej: Ropa deportiva para mujeres que compran por Instagram',
  'Ej: Zapatillas urbanas para hombres de 18 a 30 años',
  'Ej: Suplementos deportivos al por mayor para gimnasios',
  'Ej: Accesorios de celular y tecnología para tiendas físicas',
];

const TO_PLACEHOLDERS = [
  'Ej: Mujeres de 20-35 años que compran desde WhatsApp o Instagram',
  'Ej: Jóvenes que buscan tenis originales a buen precio',
  'Ej: Gerentes de gimnasios que compran al por mayor cada mes',
  'Ej: Dueños de tiendas que buscan productos para revender',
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

const STAR_CURRENCIES = ['COP', 'USD', 'EUR', 'MXN', 'ARS', 'CLP', 'PEN', 'BRL', 'GBP'];

function formatStarPrice(raw: string, currency: string): string {
  const value = Number(raw.replace(/[.,\s]/g, ''));
  if (!Number.isFinite(value) || value <= 0) return '';
  try {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency,
      maximumFractionDigits: ['COP', 'CLP', 'ARS'].includes(currency) ? 0 : 2,
    }).format(value);
  } catch {
    return `${value.toLocaleString('es-CO')} ${currency}`;
  }
}

function toneExample(level: FormLevel, sell: string, to: string): string {
  const product = sell.trim() || 'lo que vendes';
  const audience = to.trim() || 'tus clientes';
  if (level === 'formal') {
    return `Buenas tardes, un gusto saludarle. Contamos con ${product}, pensado especialmente para ${audience}. ¿En qué puedo ayudarle hoy?`;
  }
  if (level === 'casual') {
    return `¡Ey, qué tal! 👋 Tenemos ${product}, ideal si eres de ${audience}. ¿Qué te muestro primero?`;
  }
  return `¡Hola! Soy tu asistente virtual. Tenemos ${product} pensado para ${audience}. Cuéntame qué buscas y te ayudo.`;
}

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
// Visually mirrors the real App Chat widget (light bubbles, rounded avatar,
// pill composer) so "Pruébalo" feels like the actual product, not a mockup.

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
  const agentInitials = (agentName || 'ZE').trim().slice(0, 2).toUpperCase();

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
      <div className="flex h-full items-center rounded-2xl px-4 py-4 text-sm" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.20)', color: 'rgba(255,255,255,0.65)' }}>
        {setupError}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-[20px] shadow-[0_10px_30px_rgba(0,0,0,0.25)]" style={{ border: '1px solid rgba(255,255,255,0.10)' }}>
      <div className="flex shrink-0 items-center gap-2.5 px-3.5 py-2.5" style={{ background: '#ffffff', borderBottom: '1px solid rgba(17,17,16,0.08)' }}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white" style={{ background: VIOLET }}>
          {agentInitials}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-bold text-[#171717]">{agentName || 'Tu agente'}</p>
          <p className="flex items-center gap-1 text-[10px] text-[#8a8a86]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            En línea — modo prueba
          </p>
        </div>
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-3" style={{ background: '#f6f6f4' }}>
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-3">
            <p className="text-center text-xs font-medium text-[#7a7a75]">
              {ready ? 'Escríbele como lo haría un cliente:' : 'Preparando tu agente…'}
            </p>
            {ready && (
              <div className="flex flex-wrap justify-center gap-1.5">
                {TEST_CHAT_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void send(suggestion)}
                    className="rounded-full px-2.5 py-1 text-[11px] font-semibold transition hover:opacity-80"
                    style={{ background: 'rgba(124,58,237,0.10)', border: '1px solid rgba(124,58,237,0.25)', color: VIOLET }}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {messages.map((message) => (
          <div key={message.id} className={message.role === 'user' ? 'flex justify-end' : 'flex items-end gap-1.5'}>
            {message.role === 'bot' && (
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white" style={{ background: VIOLET }}>
                {agentInitials}
              </div>
            )}
            <div
              className="max-w-[80%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed"
              style={
                message.role === 'user'
                  ? { background: VIOLET, color: 'white' }
                  : { background: '#ffffff', border: '1px solid rgba(17,17,16,0.07)', color: '#1f1f1d', boxShadow: '0 2px 8px rgba(15,23,42,0.04)' }
              }
            >
              {message.content}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex items-end gap-1.5">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white" style={{ background: VIOLET }}>
              {agentInitials}
            </div>
            <div className="flex items-center gap-1.5 rounded-2xl px-3.5 py-2.5" style={{ background: '#ffffff', border: '1px solid rgba(17,17,16,0.07)' }}>
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#adada8]" />
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#adada8] [animation-delay:120ms]" />
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#adada8] [animation-delay:240ms]" />
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); void send(input); }}
        className="flex shrink-0 items-center gap-2 px-3 py-2.5"
        style={{ background: '#ffffff', borderTop: '1px solid rgba(17,17,16,0.08)' }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={!ready || sending}
          placeholder={ready ? 'Escribe como cliente…' : 'Preparando…'}
          className="w-full rounded-full px-3.5 py-2 text-[13px] text-[#171717] outline-none placeholder:text-[#adada8] disabled:opacity-50"
          style={{ background: '#f6f6f4', border: '1px solid rgba(17,17,16,0.10)' }}
        />
        <button
          type="submit"
          disabled={!ready || sending || !input.trim()}
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-white transition hover:opacity-90 disabled:opacity-40"
          style={{ background: VIOLET }}
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
}

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { showError, showInfo, showSuccess } = useNotification();
  const [step, setStep] = useState<ActivationStep>(1);
  const [profile, setProfile] = useState<OnboardingProfileApiItem>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [agentName, setAgentName] = useState('');
  const [formality, setFormality] = useState<FormLevel>('balanced');
  const [showVoiceImport, setShowVoiceImport] = useState(false);
  const [greeting, setGreeting] = useState('');
  const [aiToneExample, setAiToneExample] = useState<string | null>(null);
  const toneRequestRef = useRef(0);

  const [starTitle, setStarTitle] = useState('');
  const [starPrice, setStarPrice] = useState('');
  const [starCurrency, setStarCurrency] = useState('COP');
  const [starDescription, setStarDescription] = useState('');
  const [starCategory, setStarCategory] = useState('');
  const [starImageUrl, setStarImageUrl] = useState('');
  const [hasProducts, setHasProducts] = useState(false);

  const [starMode, setStarMode] = useState<'manual' | 'photo'>('photo');
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [photoAnalyzed, setPhotoAnalyzed] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    api.getProducts()
      .then((items) => { if (!cancelled && items.length > 0) setHasProducts(true); })
      .catch(() => { /* catalog check is best-effort */ });
    return () => { cancelled = true; };
  }, []);

  // AI-generated tone example — debounced so it doesn't fire on every
  // keystroke, and never blocks the UI (the static toneExample() fallback
  // renders instantly while this resolves, and stays if it fails).
  useEffect(() => {
    if (step !== 2) return;
    const requestId = ++toneRequestRef.current;
    setAiToneExample(null);
    const timer = setTimeout(() => {
      api.getTonePreview({
        formality,
        what_you_sell: profile.what_you_sell,
        who_you_sell_to: profile.who_you_sell_to,
      })
        .then((res) => {
          if (toneRequestRef.current === requestId) setAiToneExample(res.example);
        })
        .catch(() => { /* static fallback stays visible */ });
    }, 450);
    return () => clearTimeout(timer);
  }, [step, formality, profile.what_you_sell, profile.who_you_sell_to]);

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

  // Gate direct step-jumping: a step is only reachable once the required
  // input from the previous one exists, so the top stepper can't be used to
  // skip past step 1 without telling the agent what/who it's selling to.
  function canReach(id: ActivationStep) {
    if (id === 1) return true;
    if (profile.initial_onboarding_completed || profile.completed_step >= id) return true;
    return stepOneValid();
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
        category: starCategory.trim(),
        description: starDescription.trim(),
        offer_type: 'physical',
        price_type: 'fixed',
        service_mode: 'not_applicable',
        requires_booking: false,
        requires_shipping: true,
        service_duration_minutes: 0,
        capacity: 0,
        fulfillment_notes: '',
        attributes: { currency: starCurrency },
        images: starImageUrl ? [starImageUrl] : [],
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

  async function handlePhotoSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setAnalyzingPhoto(true);
    try {
      const result = await api.analyzeProductPhoto(file);
      if (!result.ok) {
        showError('Foto de producto', result.message || 'No pudimos analizar la foto. Intenta con otra.');
        return;
      }
      setStarTitle(result.title || '');
      setStarDescription(result.description || '');
      setStarCategory(result.category || '');
      setStarImageUrl(result.image_url || '');
      setPhotoAnalyzed(true);
      showSuccess('Foto analizada', 'Revisa los datos antes de continuar — puedes editar cualquier campo.');
    } catch (error) {
      showError('Foto de producto', error instanceof Error ? error.message : 'No pudimos analizar la foto. Intenta con otra.');
    } finally {
      setAnalyzingPhoto(false);
    }
  }

  function resetPhotoCapture() {
    setPhotoAnalyzed(false);
    setStarImageUrl('');
    setStarCategory('');
    setStarTitle('');
    setStarDescription('');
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

  const nextStepsChips = useMemo(
    () => [
      { title: 'Conocimiento', status: profile.activation_tasks.knowledge_status, href: '/knowledge-base' },
      { title: 'Canales', status: profile.activation_tasks.channels_status, href: '/integrations' },
      { title: 'Prueba en inbox', status: profile.activation_tasks.agent_test_status, href: '/inbox' },
    ],
    [profile.activation_tasks]
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: PAGE_BG }}>
        <BrandBackground />
        <div className="relative z-10 flex items-center gap-3 text-sm font-medium" style={{ color: 'rgba(255,255,255,0.55)' }}>
          <Loader2 size={18} className="animate-spin" />
          Preparando tu espacio...
        </div>
      </div>
    );
  }

  return (
    <div className="h-dvh w-full overflow-y-auto px-3 py-2.5 sm:px-4 sm:py-4" style={{ background: PAGE_BG, fontFamily: '"Manrope", system-ui, sans-serif' }}>
      <style>{BRAND_FX_CSS}</style>
      <BrandBackground />

      <div className="relative z-10 mx-auto flex h-full w-full max-w-4xl flex-col sm:justify-center">
        {/* Compact header */}
        <div className="mb-2 flex shrink-0 items-center justify-between sm:mb-4">
          <ZeloraLogo size={22} textSize={14} />
          <p className="hidden text-[11px] font-semibold uppercase tracking-[0.18em] sm:block" style={{ color: 'rgba(139,92,246,0.85)' }}>
            Tu espacio está activo
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex min-h-0 flex-1 flex-col rounded-[22px] p-4 sm:flex-none sm:rounded-[28px] sm:p-7"
          style={{ ...GLASS, boxShadow: '0 8px 32px rgba(0,0,0,0.40)', maxHeight: 'min(85vh, 700px)' }}
        >
          {/* Title */}
          <div className="mb-3 shrink-0 sm:mb-5">
            <h1 className="text-lg font-bold text-white sm:text-2xl" style={{ letterSpacing: '-0.02em' }}>
              Entra rápido y empieza a ver valor
            </h1>
            <p className="mt-1 hidden text-sm leading-relaxed sm:block" style={{ color: 'rgba(255,255,255,0.45)' }}>
              Primero activamos tu cuenta. Después ajustas el detalle con más calma.
            </p>
          </div>

          {/* Slim stepper */}
          <div className="mb-3 flex shrink-0 items-center gap-1.5 sm:mb-6 sm:gap-2">
            {STEPS.map((item, idx) => {
              const active = step === item.id;
              const completed = step > item.id || profile.completed_step > item.id || (item.id === 3 && profile.initial_onboarding_completed);
              const reachable = canReach(item.id);
              return (
                <div key={item.id} className="flex flex-1 items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => reachable && setStep(item.id)}
                    disabled={!reachable}
                    className="flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-2.5 transition disabled:cursor-not-allowed disabled:opacity-40 sm:pr-3"
                    style={active ? { background: 'rgba(124,58,237,0.20)', border: '1px solid rgba(124,58,237,0.45)' } : { border: '1px solid transparent' }}
                  >
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                      style={completed || active ? { background: VIOLET, color: 'white' } : { background: 'rgba(255,255,255,0.10)', color: 'rgba(255,255,255,0.40)' }}
                    >
                      {completed ? <CheckCircle2 size={12} /> : item.id}
                    </span>
                    <span
                      className="hidden text-xs font-semibold sm:inline"
                      style={{ color: active ? 'white' : 'rgba(255,255,255,0.55)' }}
                    >
                      {item.title}
                    </span>
                  </button>
                  {idx < STEPS.length - 1 && (
                    <span className="h-px flex-1" style={{ background: step > item.id || completed ? VIOLET : 'rgba(255,255,255,0.12)' }} />
                  )}
                </div>
              );
            })}
          </div>

          {/* Step content — scrolls internally as a fallback so short viewports
              never clip content or force the user to zoom out. */}
          <div className="min-h-0 flex-1 overflow-y-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.24, ease: 'easeOut' }}
                className="flex h-full flex-col"
              >
                {/* Step 1: Contexto */}
                {step === 1 && (
                  <div className="flex h-full flex-col justify-between gap-3">
                    <div className="min-h-0 space-y-3">
                      <label className="block space-y-1.5">
                        <span className="block text-sm font-semibold text-white">¿Qué vendes?</span>
                        <textarea
                          value={profile.what_you_sell}
                          onChange={(e) => updateProfile({ what_you_sell: e.target.value })}
                          rows={2}
                          placeholder={sellPlaceholder}
                          className="w-full rounded-2xl px-4 py-2.5 text-sm text-white outline-none transition placeholder:text-white/30"
                          style={{ ...INPUT_DARK, resize: 'none' }}
                        />
                      </label>

                      <label className="block space-y-1.5">
                        <span className="block text-sm font-semibold text-white">¿A quién le vendes?</span>
                        <textarea
                          value={profile.who_you_sell_to}
                          onChange={(e) => updateProfile({ who_you_sell_to: e.target.value })}
                          rows={2}
                          placeholder={toPlaceholder}
                          className="w-full rounded-2xl px-4 py-2.5 text-sm text-white outline-none transition placeholder:text-white/30"
                          style={{ ...INPUT_DARK, resize: 'none' }}
                        />
                      </label>

                      {!hasProducts ? (
                        <div className="space-y-2.5 rounded-2xl px-3.5 py-3 sm:px-4 sm:py-3.5" style={{ background: 'rgba(124,58,237,0.10)', border: '1px solid rgba(124,58,237,0.25)' }}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="block text-sm font-semibold text-white">Tu producto estrella</span>
                            <div className="flex shrink-0 gap-1 rounded-full p-0.5" style={{ background: 'rgba(0,0,0,0.25)' }}>
                              <button
                                type="button"
                                onClick={() => setStarMode('photo')}
                                className="rounded-full px-2.5 py-1 text-[11px] font-semibold transition"
                                style={starMode === 'photo' ? { background: GRADIENT, color: 'white' } : { color: 'rgba(255,255,255,0.55)' }}
                              >
                                📸 Con foto
                              </button>
                              <button
                                type="button"
                                onClick={() => setStarMode('manual')}
                                className="rounded-full px-2.5 py-1 text-[11px] font-semibold transition"
                                style={starMode === 'manual' ? { background: GRADIENT, color: 'white' } : { color: 'rgba(255,255,255,0.55)' }}
                              >
                                Escribir
                              </button>
                            </div>
                          </div>

                          <input
                            ref={photoInputRef}
                            type="file"
                            accept="image/*"
                            capture="environment"
                            className="hidden"
                            onChange={(e) => void handlePhotoSelected(e)}
                          />

                          {starMode === 'photo' && !photoAnalyzed ? (
                            <button
                              type="button"
                              onClick={() => photoInputRef.current?.click()}
                              disabled={analyzingPhoto}
                              className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-6 text-center transition hover:bg-white/5 disabled:opacity-70"
                              style={{ borderColor: 'rgba(255,255,255,0.25)' }}
                            >
                              {analyzingPhoto ? (
                                <>
                                  <Loader2 size={22} className="animate-spin text-white/70" />
                                  <span className="text-sm font-semibold text-white">Analizando tu foto...</span>
                                  <span className="text-xs" style={{ color: 'rgba(255,255,255,0.45)' }}>Esto toma unos segundos</span>
                                </>
                              ) : (
                                <>
                                  <Camera size={22} className="text-white/80" />
                                  <span className="text-sm font-semibold text-white">Sácale una foto y deja que la IA la complete</span>
                                  <span className="text-xs" style={{ color: 'rgba(255,255,255,0.45)' }}>Título, categoría y descripción listos en segundos — tú los revisas</span>
                                </>
                              )}
                            </button>
                          ) : null}

                          {starMode === 'photo' && photoAnalyzed ? (
                            <div className="space-y-2.5">
                              <div className="flex items-center gap-2.5">
                                {starImageUrl ? (
                                  <img src={starImageUrl} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" style={{ border: '1px solid rgba(255,255,255,0.15)' }} />
                                ) : null}
                                <div className="min-w-0 flex-1">
                                  {starCategory ? (
                                    <span className="inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide" style={{ background: 'rgba(124,58,237,0.25)', color: '#d8b4fe' }}>
                                      {starCategory}
                                    </span>
                                  ) : null}
                                  <p className="mt-1 text-xs" style={{ color: 'rgba(255,255,255,0.45)' }}>Revisa y ajusta antes de continuar</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={resetPhotoCapture}
                                  className="shrink-0 text-xs font-semibold text-white/60 underline"
                                >
                                  Cambiar foto
                                </button>
                              </div>
                              <input
                                value={starTitle}
                                onChange={(e) => setStarTitle(e.target.value)}
                                placeholder="Nombre del producto"
                                className="w-full rounded-xl px-3.5 py-2 text-sm text-white outline-none placeholder:text-white/30"
                                style={INPUT_DARK}
                              />
                              <input
                                value={starDescription}
                                onChange={(e) => setStarDescription(e.target.value)}
                                placeholder="Descripción"
                                className="w-full rounded-xl px-3.5 py-2 text-sm text-white outline-none placeholder:text-white/30"
                                style={INPUT_DARK}
                              />
                              <div className="flex gap-1.5">
                                <input
                                  value={starPrice}
                                  onChange={(e) => setStarPrice(e.target.value)}
                                  placeholder="Precio — Ej: 89000"
                                  inputMode="numeric"
                                  className="w-full min-w-0 rounded-xl px-3.5 py-2 text-sm text-white outline-none placeholder:text-white/30"
                                  style={INPUT_DARK}
                                />
                                <select
                                  value={starCurrency}
                                  onChange={(e) => setStarCurrency(e.target.value)}
                                  className="shrink-0 rounded-xl px-2 text-xs font-semibold text-white outline-none"
                                  style={INPUT_DARK}
                                >
                                  {STAR_CURRENCIES.map((code) => (
                                    <option key={code} value={code} style={{ color: 'black' }}>{code}</option>
                                  ))}
                                </select>
                              </div>
                              {starPrice.trim() && !!formatStarPrice(starPrice, starCurrency) && (
                                <p className="text-xs" style={{ color: 'rgba(255,255,255,0.45)' }}>
                                  Se mostrará como: {formatStarPrice(starPrice, starCurrency)}
                                </p>
                              )}
                            </div>
                          ) : null}

                          {starMode === 'manual' ? (
                            <>
                              <div className="grid gap-2.5 sm:grid-cols-[2fr_1fr]">
                                <input
                                  value={starTitle}
                                  onChange={(e) => setStarTitle(e.target.value)}
                                  placeholder="Nombre — Ej: Leggings Push Up Negro"
                                  className="w-full rounded-xl px-3.5 py-2 text-sm text-white outline-none placeholder:text-white/30"
                                  style={INPUT_DARK}
                                />
                                <div className="flex gap-1.5">
                                  <input
                                    value={starPrice}
                                    onChange={(e) => setStarPrice(e.target.value)}
                                    placeholder="Precio — Ej: 89000"
                                    inputMode="numeric"
                                    className="w-full min-w-0 rounded-xl px-3.5 py-2 text-sm text-white outline-none placeholder:text-white/30"
                                    style={INPUT_DARK}
                                  />
                                  <select
                                    value={starCurrency}
                                    onChange={(e) => setStarCurrency(e.target.value)}
                                    className="shrink-0 rounded-xl px-2 text-xs font-semibold text-white outline-none"
                                    style={INPUT_DARK}
                                  >
                                    {STAR_CURRENCIES.map((code) => (
                                      <option key={code} value={code} style={{ color: 'black' }}>{code}</option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                              {starPrice.trim() && !!formatStarPrice(starPrice, starCurrency) && (
                                <p className="text-xs" style={{ color: 'rgba(255,255,255,0.45)' }}>
                                  Se mostrará como: {formatStarPrice(starPrice, starCurrency)}
                                </p>
                              )}
                              <input
                                value={starDescription}
                                onChange={(e) => setStarDescription(e.target.value)}
                                placeholder="Una línea sobre el producto (opcional)"
                                className="hidden w-full rounded-xl px-3.5 py-2 text-sm text-white outline-none placeholder:text-white/30 sm:block"
                                style={INPUT_DARK}
                              />
                            </>
                          ) : null}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.20)', color: 'rgba(255,255,255,0.65)' }}>
                          <CheckCircle2 size={14} style={{ color: '#34d399' }} />
                          Ya tienes productos en tu catálogo — tu agente los usará en el chat de prueba.
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <p className="hidden text-xs sm:block" style={{ color: 'rgba(255,255,255,0.40)' }}>
                        Esto nos ayuda a empezar con el contexto correcto sin frenar tu entrada.
                      </p>
                      <button
                        onClick={() => void handleNextFromStepOne()}
                        disabled={saving}
                        className="zl-btn inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
                        style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}
                      >
                        Continuar
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                )}

                {/* Step 2: Tu asistente */}
                {step === 2 && (
                  <div className="flex h-full flex-col justify-between gap-3">
                    <div className="min-h-0 space-y-3 overflow-y-auto">
                      <div>
                        <label className="mb-1.5 block text-sm font-semibold text-white">Nombre del asistente</label>
                        <input
                          value={agentName}
                          onChange={(e) => setAgentName(e.target.value)}
                          placeholder="Ej: Sara, Max, Asistente Zelora"
                          className="w-full rounded-2xl px-4 py-2.5 text-sm text-white outline-none transition placeholder:text-white/30"
                          style={INPUT_DARK}
                        />
                      </div>

                      {/* Voz real de la marca: clonar desde chats (recomendado) */}
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => setShowVoiceImport((prev) => !prev)}
                          className="flex w-full items-center justify-between rounded-2xl px-4 py-2.5 text-left transition"
                          style={
                            showVoiceImport
                              ? { background: 'rgba(124,58,237,0.18)', border: '1px solid rgba(124,58,237,0.45)' }
                              : { background: 'rgba(124,58,237,0.10)', border: '1px solid rgba(124,58,237,0.25)' }
                          }
                        >
                          <span className="flex items-center gap-2 text-sm font-semibold text-white">
                            <Sparkles size={15} style={{ color: VIOLET }} />
                            Clonar mi voz desde mis chats
                            <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: 'rgba(124,58,237,0.35)', color: 'white' }}>
                              Recomendado
                            </span>
                          </span>
                          <ChevronRight size={15} className={`text-white/50 transition-transform ${showVoiceImport ? 'rotate-90' : ''}`} />
                        </button>
                        {showVoiceImport && (
                          <VoiceImportWizard
                            variant="dark"
                            productHint={{ name: starTitle, price: starPrice }}
                            onApplied={() => showSuccess('Tu agente ya escribe con la voz de tu marca')}
                          />
                        )}
                      </div>

                      <div className="space-y-1.5">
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
                                className="flex-1 rounded-xl py-2 text-sm font-semibold transition"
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
                        <AnimatePresence mode="wait">
                          <motion.p
                            key={formality}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.2, ease: 'easeOut' }}
                            className="rounded-xl px-3.5 py-2.5 text-xs italic leading-relaxed"
                            style={{ background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.18)', color: 'rgba(255,255,255,0.65)' }}
                          >
                            "{aiToneExample || toneExample(formality, profile.what_you_sell || '', profile.who_you_sell_to || '')}"
                          </motion.p>
                        </AnimatePresence>
                      </div>

                      <div className="hidden sm:block">
                        <label className="mb-1.5 block text-sm font-semibold text-white">Mensaje de bienvenida</label>
                        <textarea
                          value={greeting}
                          onChange={(e) => setGreeting(e.target.value)}
                          rows={2}
                          placeholder="Ej: Hola, soy Sara. Estoy aquí para ayudarte a encontrar lo que necesitas."
                          className="w-full rounded-2xl px-4 py-2.5 text-sm text-white outline-none transition placeholder:text-white/30"
                          style={{ ...INPUT_DARK, resize: 'none' }}
                        />
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <button
                        onClick={() => setStep(1)}
                        className="inline-flex items-center justify-center gap-2 text-sm font-semibold transition"
                        style={{ color: 'rgba(255,255,255,0.55)' }}
                      >
                        <ChevronLeft size={16} />
                        Volver
                      </button>
                      <div className="flex gap-2">
                        <button
                          onClick={() => void handleSkipBrand()}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition sm:flex-none"
                          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.10)', color: 'rgba(255,255,255,0.65)' }}
                        >
                          <SkipForward size={16} />
                          Omitir
                        </button>
                        <button
                          onClick={() => void handleContinueFromBrand()}
                          disabled={saving}
                          className="zl-btn inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100 sm:flex-none"
                          style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}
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
                  <div className="flex h-full min-h-0 flex-col gap-2.5">
                    <div className="shrink-0">
                      <h2 className="text-base font-bold text-white">Conoce a tu vendedor</h2>
                      <p className="mt-0.5 text-xs" style={{ color: 'rgba(255,255,255,0.55)' }}>
                        Escríbele como si fueras un cliente y míralo vender.
                      </p>
                    </div>

                    <div className="min-h-0 flex-1 sm:h-[min(360px,42vh)] sm:flex-none">
                      <AgentTestChat agentName={agentName} onFirstReply={handleAgentTested} />
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-1.5">
                      {nextStepsChips.map((item) => {
                        const isCompleted = item.status === 'completed';
                        const isInProgress = item.status === 'in_progress';
                        const dotColor = isCompleted ? '#34d399' : isInProgress ? '#fbbf24' : 'rgba(255,255,255,0.30)';
                        return (
                          <Link
                            key={item.title}
                            to={item.href}
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition hover:opacity-80"
                            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.10)', color: 'rgba(255,255,255,0.70)' }}
                          >
                            <span className="h-1.5 w-1.5 rounded-full" style={{ background: dotColor }} />
                            {item.title}
                          </Link>
                        );
                      })}
                    </div>

                    <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <button
                        onClick={() => setStep(2)}
                        className="inline-flex items-center justify-center gap-2 text-sm font-semibold transition"
                        style={{ color: 'rgba(255,255,255,0.55)' }}
                      >
                        <ChevronLeft size={16} />
                        Volver
                      </button>
                      <button
                        onClick={() => void handleFinish()}
                        disabled={saving}
                        className="zl-btn group inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
                        style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}
                      >
                        <Sparkles size={16} className="transition group-hover:scale-110" />
                        Ir a mi espacio
                        <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
