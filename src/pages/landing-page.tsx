import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Brain,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Fingerprint,
  Globe,
  History,
  Instagram,
  LifeBuoy,
  Link2,
  MessageCircle,
  MessageCircleMore,
  Package,
  Palette,
  Repeat,
  RotateCcw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Target,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { ZeloraLogo } from '../components/brand/zelora-logo';
import { VIOLET, VIOLET_LIGHT, PINK, GRADIENT, GLASS, BRAND_FX_CSS } from '../components/brand/brand-styles';
import ownerCalm from '../assets/landing-owner-calm.webp';
import ownerWin from '../assets/landing-owner-win.webp';
import shotCatalog from '../assets/landing-catalog.webp';
import shotInbox from '../assets/landing-inbox-real.webp';
import shotAnalytics from '../assets/landing-analytics.webp';

/* ─────────────────────────────────────────────────────────────
   Zelora landing — public "/" route. v4 ("la tienda que vende sola").
   The product = a shareable mini-store with an AI seller inside that
   talks like your brand, never invents and closes in COP. Instagram
   & WhatsApp are still coming; the bio link is the channel today.
   Signature: a dual-face phone (Tienda ⇄ Chat) that closes a sale,
   a kinetic headline, a superpowers marquee, an interactive
   robot→brand voice morph and a bento of AI capabilities.
   ───────────────────────────────────────────────────────────── */

const FX_CSS = `
${BRAND_FX_CSS}
@media (prefers-reduced-motion: no-preference) {
  @keyframes zl-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
  @keyframes zl-glow-pulse { 0%,100%{opacity:.55} 50%{opacity:.85} }
  @keyframes zl-marquee { from{transform:translateX(0)} to{transform:translateX(-50%)} }
  @keyframes zl-ping { 0%{transform:scale(1);opacity:.7} 80%,100%{transform:scale(2.4);opacity:0} }
  .zl-phone { animation: zl-float 7s ease-in-out infinite; }
  .zl-glow  { animation: zl-glow-pulse 5s ease-in-out infinite; }
  .zl-marquee { animation: zl-marquee 32s linear infinite; }
  .zl-ping { animation: zl-ping 1.8s ease-out infinite; }
}
.zl-card { transition: transform .35s cubic-bezier(.22,1,.36,1), box-shadow .35s ease; }
.zl-card:hover { transform: translateY(-5px); box-shadow: 0 20px 55px rgba(124,58,237,.22), inset 0 0 0 1px rgba(167,139,250,.30); }
.zl-faq > summary { list-style:none; cursor:pointer; }
.zl-faq > summary::-webkit-details-marker { display:none; }
.zl-chev { transition: transform .25s ease; }
.zl-faq[open] .zl-chev { transform: rotate(180deg); }
.zl-marquee-track { display:flex; width:max-content; }
.zl-marquee-wrap:hover .zl-marquee { animation-play-state: paused; }
`;

const heroStagger = { hidden: {}, show: { transition: { staggerChildren: 0.1, delayChildren: 0.08 } } };
const heroItem = {
  hidden: { opacity: 0, y: 22, filter: 'blur(8px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } },
};

/* ─── Chat primitives ───────────────────────────────────────── */

type ChatStep = { from: 'customer' | 'agent' | 'system' | 'divider'; text: string };

function renderChatText(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') ? (
      <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

function TypingDots() {
  return (
    <div className="flex w-fit items-center gap-1 rounded-2xl rounded-tl-md bg-white px-3.5 py-3 shadow-sm">
      {[0, 1, 2].map((i) => (
        <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#9a93a8]"
          style={{ animationDelay: `${i * 0.15}s`, animationDuration: '0.9s' }} />
      ))}
    </div>
  );
}

function ChatBubble({ step, animate = true, delay = 0 }: { step: ChatStep; animate?: boolean; delay?: number }) {
  const base = animate ? { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 } } : {};

  if (step.from === 'divider') {
    return (
      <motion.div {...base} transition={{ duration: 0.28, ease: 'easeOut', delay }}
        className="mx-auto my-1 rounded-full bg-black/10 px-3 py-1 text-[11px] font-medium text-[#6b6478]">
        {step.text}
      </motion.div>
    );
  }
  if (step.from === 'system') {
    return (
      <motion.div
        initial={animate ? { opacity: 0, scale: 0.85 } : undefined}
        animate={animate ? { opacity: 1, scale: 1 } : undefined}
        transition={{ type: 'spring', stiffness: 320, damping: 22, delay }}
        className="mx-auto my-1 flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-semibold text-white shadow-lg"
        style={{ background: GRADIENT }}>
        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/25">
          <Check size={11} strokeWidth={3} />
        </span>
        {step.text}
      </motion.div>
    );
  }
  const isCustomer = step.from === 'customer';
  return (
    <motion.div {...base} transition={{ duration: 0.28, ease: 'easeOut', delay }}
      className={`flex ${isCustomer ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] px-3.5 py-2 text-[13px] leading-snug text-[#1f1a2e] shadow-sm ${
        isCustomer ? 'rounded-2xl rounded-tr-md bg-[#d9fdd3]' : 'rounded-2xl rounded-tl-md bg-white'}`}>
        <p>{renderChatText(step.text)}</p>
      </div>
    </motion.div>
  );
}

/* ─── Dual-face hero phone: Tienda ⇄ Chat ───────────────────── */

const HERO_SCRIPT: ChatStep[] = [
  { from: 'customer', text: 'Hola, ¿tienen leggings de talle alto?' },
  { from: 'agent', text: 'Sí. El **Legging Pulse** de alta compresión: talle alto y no se transparenta. Está en **$149.900**. ¿Qué talla usas?' },
  { from: 'customer', text: 'M, pero me parece caro.' },
  { from: 'agent', text: 'Hoy tiene envío gratis. Con el **Top Pulse** el conjunto queda en **$189.900** — ahorras $32.000. ¿Te lo reservo en talla M?' },
  { from: 'customer', text: 'Listo, de una.' },
  { from: 'system', text: 'Pedido #1042 creado · $189.900 COP' },
];

const STORE_TILES = [
  { name: 'Legging Pulse', price: '$149.900', from: '#7c3aed', to: '#4f2aa8' },
  { name: 'Top Pulse', price: '$79.900', from: '#ec4899', to: '#a21caf' },
  { name: 'Conjunto Flow', price: '$189.900', from: '#6d28d9', to: '#9333ea' },
  { name: 'Short Move', price: '$69.900', from: '#c026d3', to: '#7c3aed' },
];

function StoreFace() {
  return (
    <div className="flex h-[430px] flex-col">
      <div className="px-4 pb-3 pt-4" style={{ background: GRADIENT }}>
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-[13px] font-bold text-white">LF</div>
          <div>
            <p className="text-[13px] font-bold text-white">Luna Fit</p>
            <p className="text-[10.5px] text-white/75">Ropa deportiva · Bogotá</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 rounded-full bg-black/20 px-3 py-1.5">
          <Link2 size={11} className="text-white/80" />
          <span className="truncate text-[10.5px] font-medium text-white/90">zelora.shop/luna-fit</span>
        </div>
      </div>
      <div className="grid flex-1 grid-cols-2 gap-2 p-3">
        {STORE_TILES.map((t) => (
          <div key={t.name} className="overflow-hidden rounded-xl bg-white shadow-sm">
            <div className="h-[64px]" style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }} />
            <div className="px-2 py-1.5">
              <p className="truncate text-[10.5px] font-semibold text-[#1f1a2e]">{t.name}</p>
              <p className="text-[11px] font-bold" style={{ color: VIOLET }}>{t.price}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="px-3 pb-3">
        <div className="flex items-center justify-center gap-2 rounded-full py-2.5 text-[12px] font-bold text-white shadow-md" style={{ background: '#111110' }}>
          <MessageCircleMore size={14} /> Hablar con la tienda
        </div>
      </div>
    </div>
  );
}

function ChatFace({ active, onDone }: { active: boolean; onDone?: () => void }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? HERO_SCRIPT.length : 0);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (reduced) { setShown(HERO_SCRIPT.length); onDone?.(); return; }
    if (!active) return;
    setShown(0);
    setTyping(false);
    let cancelled = false;
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(() => { if (!cancelled) fn(); }, ms));
    let clock = 500;
    HERO_SCRIPT.forEach((step, i) => {
      if (step.from === 'agent') { at(clock, () => setTyping(true)); clock += 1300; }
      at(clock, () => { setTyping(false); setShown(i + 1); });
      clock += step.from === 'system' ? 500 : 900;
    });
    at(clock + 200, () => onDone?.());
    return () => { cancelled = true; timers.forEach(clearTimeout); };
  }, [reduced, active, onDone]);

  return (
    <div className="flex h-[430px] flex-col">
      <div className="flex items-center gap-2.5 border-b border-black/5 bg-white/90 px-4 py-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white" style={{ background: GRADIENT }}>LF</div>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold text-[#1f1a2e]">Luna Fit</p>
          <p className="flex items-center gap-1 text-[11px] text-[#6b6478]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#25d366]" /> en línea · 2:13 a. m.
          </p>
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-end gap-2 px-3 py-3.5">
        {HERO_SCRIPT.slice(0, shown).map((step, i) => (<ChatBubble key={i} step={step} />))}
        {typing && <TypingDots />}
      </div>
    </div>
  );
}

function PhoneShowcase() {
  const reduced = useReducedMotion();
  const [face, setFace] = useState<'tienda' | 'chat'>('tienda');
  const [touched, setTouched] = useState(false);
  const [chatDone, setChatDone] = useState(false);

  useEffect(() => {
    if (reduced) { setFace('chat'); return; }
    if (touched) return;
    const t = window.setTimeout(() => setFace('chat'), 4500);
    return () => window.clearTimeout(t);
  }, [reduced, touched]);

  useEffect(() => { if (face !== 'chat') setChatDone(false); }, [face]);

  const pick = (f: 'tienda' | 'chat') => { setTouched(true); setFace(f); };

  return (
    <div className="relative mx-auto w-full max-w-[380px]">
      <div aria-hidden className="zl-glow absolute -inset-10 rounded-full opacity-70 blur-3xl"
        style={{ background: `radial-gradient(circle, ${VIOLET}55, ${PINK}22, transparent 70%)` }} />

      {/* face toggle */}
      <div className="relative z-10 mx-auto mb-4 flex w-max items-center gap-1 rounded-full p-1" style={GLASS}>
        {(['tienda', 'chat'] as const).map((f) => (
          <button key={f} onClick={() => pick(f)}
            className="rounded-full px-4 py-1.5 text-[12px] font-bold capitalize transition-all"
            style={face === f ? { background: GRADIENT, color: '#fff' } : { color: 'rgba(255,255,255,0.6)' }}>
            {f === 'tienda' ? 'Tienda' : 'Chat'}
          </button>
        ))}
      </div>

      <div className="zl-phone relative rounded-[2.4rem] border border-white/10 bg-[#0b0716] p-2 shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
        <div className="overflow-hidden rounded-[1.9rem] bg-[#efe9e2]">
          <AnimatePresence mode="wait">
            <motion.div key={face}
              initial={{ opacity: 0, x: face === 'chat' ? 24 : -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: face === 'chat' ? -24 : 24 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
              {face === 'tienda' ? <StoreFace /> : <ChatFace active={face === 'chat'} onDone={() => setChatDone(true)} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {face === 'chat' && chatDone && (
          <motion.div initial={{ opacity: 0, y: 12, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 240, damping: 20 }}
            className="absolute -bottom-6 left-1 z-20 w-max max-w-full">
            <div className="flex items-center gap-3 rounded-2xl px-4 py-3 shadow-[0_18px_50px_rgba(0,0,0,0.5)]"
              style={{ background: 'rgba(20,12,46,0.92)', border: '1px solid rgba(255,255,255,0.14)', backdropFilter: 'blur(14px)' }}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[16px]" style={{ background: GRADIENT }}>💰</span>
              <span>
                <span className="block text-[13px] font-semibold text-white">Venta cerrada sola</span>
                <span className="block text-[12px] text-white/55">Pedido #1042 · $189.900 COP · 2:15 a. m.</span>
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Superpowers marquee ───────────────────────────────────── */

const MARQUEE = [
  'Habla como tu marca', 'Nunca inventa', 'Cierra la venta', 'Sube el ticket',
  'Hace seguimiento', 'Sabe tu stock', 'Recuerda al cliente', 'Lee fotos de producto',
  'Aprende con cada venta', 'Sabe cuándo llamarte', 'Atiende a toda hora', 'Todo en COP',
];

function Marquee() {
  return (
    <div className="zl-marquee-wrap relative overflow-hidden border-y border-white/[0.07] py-4"
      style={{ maskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)' }}>
      <div className="zl-marquee zl-marquee-track">
        {[0, 1].map((dup) => (
          <div key={dup} className="flex shrink-0 items-center" aria-hidden={dup === 1}>
            {MARQUEE.map((m) => (
              <span key={m} className="flex items-center gap-3 whitespace-nowrap px-6 text-[14px] font-semibold text-white/75">
                <Sparkles size={13} style={{ color: VIOLET_LIGHT }} />
                {m}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Mini-store: the link in your bio ──────────────────────── */

const STORE_FEATURES = [
  { icon: Link2, title: 'Un link para tu bio', body: 'Compártelo en Instagram, TikTok o WhatsApp. Tu tienda, sin apps ni página web.' },
  { icon: Palette, title: 'Con tu marca', body: 'Colores, logo y estilo. Se ve tuya, no un formulario genérico.' },
  { icon: ShoppingBag, title: 'Productos y carrito', body: 'Fotos, precio en COP, ficha y carrito — todo dentro del link.' },
  { icon: MessageCircleMore, title: 'El vendedor adentro', body: 'El chat con IA vive en la misma tienda: asesora, arma el carrito y cierra.' },
];

/** Instagram-style bio mock highlighting the store link. */
function IgBioMock() {
  return (
    <div className="relative mx-auto w-full max-w-[320px]">
      <div aria-hidden className="absolute -inset-8 rounded-full opacity-55 blur-3xl"
        style={{ background: `radial-gradient(circle, ${PINK}33, ${VIOLET}22, transparent 70%)` }} />
      <div className="relative overflow-hidden rounded-[24px] border border-white/10 bg-[#0d0a17] p-5 shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full text-[18px] font-bold text-white"
            style={{ background: GRADIENT, boxShadow: '0 0 0 3px #0d0a17, 0 0 0 5px rgba(167,139,250,0.5)' }}>LF</div>
          <div className="flex flex-1 justify-around text-center">
            {[['1.2k', 'posts'], ['48k', 'seguidores'], ['312', 'seguidos']].map(([n, l]) => (
              <div key={l}><p className="text-[15px] font-bold text-white">{n}</p><p className="text-[10.5px] text-white/50">{l}</p></div>
            ))}
          </div>
        </div>
        <p className="mt-3 text-[13px] font-bold text-white">Luna Fit <span className="font-normal text-white/60">· @luna.fit</span></p>
        <p className="text-[12px] leading-relaxed text-white/60">Ropa deportiva 🏃‍♀️ Envíos a todo el país 📦</p>
        <div className="relative mt-3 flex items-center gap-2 rounded-xl px-3 py-2.5"
          style={{ background: 'rgba(124,58,237,0.16)', border: '1px solid rgba(167,139,250,0.4)' }}>
          <Link2 size={14} style={{ color: VIOLET_LIGHT }} />
          <span className="text-[12.5px] font-semibold text-white">zelora.shop/luna-fit</span>
          <span className="relative ml-auto flex h-2.5 w-2.5">
            <span className="zl-ping absolute inline-flex h-full w-full rounded-full" style={{ background: VIOLET_LIGHT }} />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full" style={{ background: VIOLET_LIGHT }} />
          </span>
        </div>
        <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-white/45">
          <ArrowRight size={12} style={{ color: VIOLET_LIGHT }} /> Toca el link y se abre tu tienda con el vendedor listo
        </p>
      </div>
    </div>
  );
}

function MiniStoreSection() {
  return (
    <section id="tienda" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24">
      <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div>
          <SectionHeading eyebrow="Tu mini-tienda"
            title="El link de tu bio, ahora vende"
            lead="Tus clientes tocan un link, ven tus productos con precio en COP y el vendedor con IA los atiende ahí mismo. Sin página web, sin apps, sin código."
            center={false} />
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {STORE_FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={i * 0.07}>
                <div className="flex h-full flex-col gap-2 rounded-2xl p-5" style={GLASS}>
                  <f.icon size={19} style={{ color: VIOLET_LIGHT }} />
                  <p className="font-sans text-[15px] font-bold text-white">{f.title}</p>
                  <p className="text-[13px] leading-relaxed text-white/60">{f.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
        <Reveal delay={0.1}><IgBioMock /></Reveal>
      </div>
    </section>
  );
}

/* ─── "Watch it sell" skill switcher ────────────────────────── */

type Skill = { id: string; label: string; title: string; blurb: string; points: string[]; chat: ChatStep[] };

const SKILLS: Skill[] = [
  {
    id: 'asesora', label: 'Asesora',
    title: 'Recomienda como quien se sabe el catálogo de memoria',
    blurb: 'Entiende qué busca el cliente y ofrece el producto correcto — solo de tu catálogo real, nunca inventado.',
    points: ['Busca por talla, color, uso y disponibilidad real', 'Si algo está agotado, ofrece la alternativa más cercana'],
    chat: [
      { from: 'customer', text: 'Busco algo para entrenar que no se transparente' },
      { from: 'agent', text: 'El **Legging Pulse** de alta compresión es ideal: squat-proof y talle alto. ¿Lo quieres en negro o en vino?' },
      { from: 'customer', text: 'En vino' },
    ],
  },
  {
    id: 'cierra', label: 'Cierra',
    title: 'Maneja el «está caro» y termina en pedido',
    blurb: 'No se rinde en la primera objeción: usa tus promociones y arma el pedido sin sacar al cliente del chat.',
    points: ['Responde objeciones con tus promociones vigentes', 'Crea el pedido en COP dentro de la misma conversación'],
    chat: [
      { from: 'customer', text: 'Uy no, muy caro' },
      { from: 'agent', text: 'Hoy tiene envío gratis, y con el **Top Pulse** el conjunto queda en **$189.900** — ahorras $32.000. ¿Te lo reservo?' },
      { from: 'customer', text: 'Bueno ya, convénceme jaja' },
      { from: 'system', text: 'Pedido #1043 creado · $189.900 COP' },
    ],
  },
  {
    id: 'seguimiento', label: 'Hace seguimiento',
    title: 'Vuelve por la venta que quedó pensándose',
    blurb: 'Si alguien dijo «déjame pensarlo», regresa con un mensaje oportuno antes de que la venta se enfríe.',
    points: ['Recuerda qué producto y talla quedaron en pausa', 'Tú defines cuándo y cuántas veces insiste'],
    chat: [
      { from: 'customer', text: 'Déjame pensarlo y te aviso' },
      { from: 'divider', text: '18 horas después' },
      { from: 'agent', text: 'Te guardé el conjunto Pulse en talla M. Hoy sigue con envío gratis, ¿te lo mando?' },
      { from: 'customer', text: 'Bueno sí, de una' },
    ],
  },
  {
    id: 'ayuda', label: 'Pide ayuda',
    title: 'Detecta cuándo hace falta una persona',
    blurb: 'Cuando el caso lo amerita, te pasa la conversación con todo el contexto. Tú siempre tienes el control.',
    points: ['Escala facturación, garantías y casos sensibles', 'Te avisa con un resumen para que sigas sin releer todo'],
    chat: [
      { from: 'customer', text: '¿Me pueden facturar a nombre de mi empresa?' },
      { from: 'agent', text: 'Claro. Eso lo coordina mejor alguien del equipo: le paso tu chat a Andrés con todo el contexto.' },
      { from: 'system', text: 'Conversación asignada a Andrés' },
    ],
  },
];

const TYPING_MS = 850;
const STEP_GAP_MS = 620;

function SkillShowcase() {
  const [active, setActive] = useState(0);
  const [played, setPlayed] = useState(0);
  const [typing, setTyping] = useState(false);
  const reduced = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const inView = useInView(panelRef, { once: true, amount: 0.35 });
  const timers = useRef<number[]>([]);
  const skill = SKILLS[active];

  const play = (idx: number) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const steps = SKILLS[idx].chat;
    if (reduced) { setPlayed(steps.length); setTyping(false); return; }
    setPlayed(0); setTyping(false);
    let i = 0;
    const next = () => {
      const step = steps[i];
      if (!step) { setTyping(false); return; }
      if (step.from === 'agent') {
        setTyping(true);
        timers.current.push(window.setTimeout(() => {
          i += 1; setPlayed(i); setTyping(false);
          timers.current.push(window.setTimeout(next, STEP_GAP_MS));
        }, TYPING_MS));
      } else {
        i += 1; setPlayed(i);
        timers.current.push(window.setTimeout(next, STEP_GAP_MS));
      }
    };
    timers.current.push(window.setTimeout(next, 300));
  };

  useEffect(() => {
    if (inView) play(0);
    return () => { timers.current.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  const selectSkill = (idx: number) => { setActive(idx); play(idx); };
  const visibleChat = skill.chat.slice(0, played);

  return (
    <div className="mt-9">
      <div className="flex flex-wrap gap-2">
        {SKILLS.map((s, i) => {
          const isActive = i === active;
          return (
            <button key={s.id} onClick={() => selectSkill(i)}
              className="rounded-full px-5 py-2.5 text-[13px] font-bold transition-all"
              style={isActive
                ? { background: GRADIENT, color: '#fff', boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }
                : { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.10)', color: 'rgba(255,255,255,0.65)' }}>
              {s.label}
            </button>
          );
        })}
      </div>
      <div ref={panelRef} className="mt-9 grid items-center gap-9 rounded-[28px] p-6 sm:p-10 lg:grid-cols-[1fr_1.05fr]" style={GLASS}>
        <div>
          <h3 className="font-sans text-[21px] font-bold leading-snug tracking-[-0.015em] text-white sm:text-[26px]">{skill.title}</h3>
          <p className="mt-4 text-[15.5px] leading-relaxed text-white/68">{skill.blurb}</p>
          <div className="mt-6 flex flex-col gap-3">
            {skill.points.map((pt) => (
              <span key={pt} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-white/60">
                <CheckCircle2 size={16} className="relative top-0.5 shrink-0" style={{ color: VIOLET_LIGHT }} />
                <span>{pt}</span>
              </span>
            ))}
          </div>
          <button onClick={() => play(active)}
            className="mt-6 inline-flex items-center gap-2 rounded-full px-[18px] py-2.5 text-[12.5px] font-bold text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)' }}>
            <RotateCcw size={14} /> Repetir jugada
          </button>
        </div>
        <div className="flex min-h-[280px] flex-col justify-center gap-2 rounded-[22px] bg-[#efe9e2] p-4 shadow-[0_20px_60px_rgba(0,0,0,0.4)]">
          <AnimatePresence mode="popLayout">
            {visibleChat.map((step, i) => (<ChatBubble key={`${skill.id}-${i}`} step={step} />))}
          </AnimatePresence>
          {typing && <TypingDots />}
        </div>
      </div>
    </div>
  );
}

/* ─── "Suena a ti" — interactive robot → brand voice morph ──── */

const VOICE_ROBOT: ChatStep[] = [
  { from: 'customer', text: 'Holaa tienen las pulseras de perlas?' },
  { from: 'agent', text: 'Hola. Gracias por contactarnos. ¿En qué puedo ayudarle el día de hoy?' },
];
const VOICE_BRAND: ChatStep[] = [
  { from: 'customer', text: 'Holaa tienen las pulseras de perlas?' },
  { from: 'agent', text: 'Holaa cómo vas 🫶🏻' },
  { from: 'agent', text: 'Claro! Esas te las hago personalizadas' },
  { from: 'agent', text: 'Están en 35mil ✨ De qué color las quieres ?' },
];
const VOICE_CHIPS = ['«35mil», no «$35.000»', 'ráfagas de mensajes cortos', 'tus emojis 🫶🏻✨', 'cero «estimado cliente»'];

function VoiceMorph() {
  const reduced = useReducedMotion();
  const [brand, setBrand] = useState(true);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (reduced || touched) return;
    const t = window.setInterval(() => setBrand((b) => !b), 3600);
    return () => window.clearInterval(t);
  }, [reduced, touched]);

  const steps = brand ? VOICE_BRAND : VOICE_ROBOT;

  return (
    <div className="rounded-[28px] p-6 sm:p-8" style={GLASS}>
      {/* switch */}
      <div className="mx-auto flex w-max items-center gap-1 rounded-full p-1" style={{ background: 'rgba(11,7,22,0.5)', border: '1px solid rgba(255,255,255,0.12)' }}>
        {[['robot', 'Un bot cualquiera'], ['brand', 'Tu voz']].map(([key, label]) => {
          const isOn = (key === 'brand') === brand;
          return (
            <button key={key} onClick={() => { setTouched(true); setBrand(key === 'brand'); }}
              className="rounded-full px-4 py-1.5 text-[12.5px] font-bold transition-all"
              style={isOn ? { background: GRADIENT, color: '#fff' } : { color: 'rgba(255,255,255,0.55)' }}>
              {label}
            </button>
          );
        })}
      </div>

      <div className="mx-auto mt-6 flex min-h-[220px] max-w-[420px] flex-col justify-end gap-2 rounded-[20px] bg-[#efe9e2] p-4 shadow-[0_20px_60px_rgba(0,0,0,0.4)]">
        <AnimatePresence mode="wait">
          <motion.div key={brand ? 'brand' : 'robot'}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col gap-2">
            {steps.map((step, i) => (<ChatBubble key={i} step={step} animate={false} />))}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {VOICE_CHIPS.map((c) => (
          <span key={c} className="rounded-full px-3 py-1.5 text-[12px] font-semibold transition-opacity"
            style={{ color: brand ? '#c4b5fd' : 'rgba(255,255,255,0.35)', background: brand ? 'rgba(124,58,237,0.18)' : 'rgba(255,255,255,0.04)', border: `1px solid ${brand ? 'rgba(167,139,250,0.3)' : 'rgba(255,255,255,0.08)'}` }}>
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}

function VoiceSection() {
  return (
    <section id="voz" className="mx-auto max-w-5xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24">
      <SectionHeading eyebrow="Suena a ti"
        title={<>No suena a bot. <span style={{ background: `linear-gradient(135deg, ${VIOLET_LIGHT}, ${PINK})`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>Suena a ti.</span></>}
        lead="Sube tus chats de WhatsApp o Instagram — o contesta una mini-entrevista de 2 minutos — y tu vendedor aprende tu estilo. Cambia el interruptor y escucha la diferencia." />
      <div className="mt-9"><VoiceMorph /></div>
      <p className="mt-5 text-center text-[12.5px] text-white/45">
        Tus chats se analizan para aprender tu estilo y se descartan. Nunca guardamos las conversaciones de tus clientes.
      </p>
    </section>
  );
}

/* ─── Superpowers bento ─────────────────────────────────────── */

type Feat = { icon: typeof ShieldCheck; title: string; body: string; span?: string; big?: boolean };

const AI_FEATURES: Feat[] = [
  { icon: Fingerprint, title: 'Habla con tu voz', body: 'Aprende tu estilo de tus chats reales: saludo, «35mil», muletillas, emojis y hasta tu ritmo de mensajes.', span: 'sm:col-span-2 lg:row-span-2', big: true },
  { icon: ShieldCheck, title: 'Nunca inventa', body: 'Solo tu catálogo, tus precios y tus promos reales. No promete lo que no vendes.', span: 'lg:col-span-2' },
  { icon: Target, title: 'Cierra la venta', body: 'Responde el «está caro» y arma el pedido en COP sin sacar al cliente del chat.' },
  { icon: TrendingUp, title: 'Sube el ticket', body: 'Sabe qué combina con qué: ofrece el combo o la alternativa premium.' },
  { icon: Brain, title: 'Aprende sola', body: 'Con cada pedido cerrado y cada corrección humana, vende un poco mejor.', span: 'lg:col-span-2' },
  { icon: Repeat, title: 'Hace seguimiento', body: 'Vuelve por el «déjame pensarlo» en tu voz, cuando tú decidas.' },
  { icon: Package, title: 'Sabe tu stock', body: 'No vende lo agotado; descuenta al confirmar el pedido.' },
  { icon: History, title: 'Recuerda al cliente', body: 'Reconoce a quien ya compró y su historial entre conversaciones.' },
  { icon: Camera, title: 'Lee fotos de producto', body: 'Subes una foto y arma la ficha: nombre, categoría y detalles. Cargar tu catálogo en segundos.', span: 'lg:col-span-2' },
  { icon: LifeBuoy, title: 'Sabe cuándo pedir ayuda', body: 'Detecta casos sensibles y te pasa el chat con todo el contexto.' },
];

function AIFeaturesSection() {
  return (
    <section id="ia" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24">
      <SectionHeading eyebrow="No es un bot de respuestas"
        title="Los superpoderes de tu vendedor"
        lead="Cada uno responde un miedo o desbloquea una venta. Todo esto ya viene incluido." center={false} />
      <div className="mt-9 grid grid-flow-row-dense auto-rows-[1fr] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {AI_FEATURES.map((f, i) => (
          <Reveal key={f.title} delay={(i % 4) * 0.05} className={f.span}>
            <div className={`zl-card relative flex h-full flex-col gap-2.5 overflow-hidden rounded-[22px] p-6 ${f.big ? '' : ''}`}
              style={f.big
                ? { background: `linear-gradient(150deg, rgba(124,58,237,0.28), rgba(236,72,153,0.14)), rgba(255,255,255,0.03)`, border: '1px solid rgba(167,139,250,0.28)', backdropFilter: 'blur(12px)' }
                : GLASS}>
              {!f.big && <span aria-hidden className="absolute inset-x-0 top-0 h-[3px]" style={{ background: GRADIENT, opacity: f.span ? 1 : 0.35 }} />}
              <span className="flex h-11 w-11 items-center justify-center rounded-xl"
                style={{ background: 'rgba(124,58,237,0.16)', border: '1px solid rgba(167,139,250,0.28)' }}>
                <f.icon size={20} style={{ color: VIOLET_LIGHT }} />
              </span>
              <h3 className={`font-sans font-extrabold text-white ${f.big ? 'text-[22px]' : 'text-[16px]'}`}>{f.title}</h3>
              <p className={`leading-relaxed text-white/62 ${f.big ? 'text-[15px]' : 'text-[13.5px]'}`}>{f.body}</p>
              {f.big && (
                <div className="mt-auto flex flex-col gap-2 rounded-2xl bg-[#efe9e2] p-3">
                  <ChatBubble step={{ from: 'agent', text: 'Holaa cómo vas 🫶🏻' }} animate={false} />
                  <ChatBubble step={{ from: 'agent', text: 'Están en **35mil** ✨ De qué color las quieres ?' }} animate={false} />
                </div>
              )}
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ─── "Cómo empiezas" — 3 pasos ─────────────────────────────── */

const STEPS = [
  { icon: Upload, title: 'Sube tus productos', body: 'A mano o con una foto — la IA arma la ficha por ti. Precios en COP.' },
  { icon: Fingerprint, title: 'Enséñale tu voz', body: 'Sube tus chats o contesta la mini-entrevista. Aprende a hablar como tú.' },
  { icon: Share2, title: 'Comparte tu link', body: 'Pon tu tienda en la bio y empieza a recibir pedidos. Tú revisas todo desde tu inbox.' },
];

function HowItWorksSection() {
  return (
    <section id="empezar" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24">
      <SectionHeading eyebrow="Cómo empiezas" title="Listo para vender en 3 pasos" center={false} />
      <div className="mt-9 grid gap-5 sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <Reveal key={s.title} delay={i * 0.09}>
            <div className="relative flex h-full flex-col gap-3 rounded-[22px] p-6" style={GLASS}>
              <span aria-hidden className="absolute right-5 top-4 font-sans text-[44px] font-black leading-none text-white/[0.06]">{i + 1}</span>
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl font-sans text-[14px] font-extrabold text-white" style={{ background: GRADIENT }}>{i + 1}</span>
                <s.icon size={18} style={{ color: VIOLET_LIGHT }} />
              </div>
              <h3 className="font-sans text-[16px] font-extrabold text-white">{s.title}</h3>
              <p className="text-[13.5px] leading-relaxed text-white/60">{s.body}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ─── Precios ────────────────────────────────────────────────── */

type PlanRow = {
  id: string; name: string; who: string; monthly: number; annual: number;
  conv: string; seats: string; products: string; overage: string;
  popular: boolean; cta: string; features: string[];
};

const PLANS: PlanRow[] = [
  {
    id: 'emprende', name: 'Emprende', who: 'Para empezar a vender por chat, tú solo.',
    monthly: 69900, annual: 699000, conv: '200', seats: '1', products: '50', overage: '$200',
    popular: false, cta: 'Todo lo esencial para vender',
    features: ['Mini-tienda + link para bio', 'Widget para tu web', 'Voz de tu marca', 'Nunca inventa · cierra en COP', 'Foto-IA de producto', 'Un inbox + handoff a humano', 'Soporte por correo'],
  },
  {
    id: 'crece', name: 'Crece', who: 'Para vender más y en piloto automático.',
    monthly: 169900, annual: 1699000, conv: '1.000', seats: '3', products: '500', overage: '$150',
    popular: true, cta: 'Todo lo de Emprende, y además',
    features: ['Seguimiento proactivo', 'Aprende sola con cada venta', 'Recomienda y sube el ticket', 'Analítica completa', 'Promociones', 'Soporte prioritario', 'WhatsApp e Instagram: acceso temprano'],
  },
  {
    id: 'negocio', name: 'Negocio', who: 'Para escalar con equipo y todos los canales.',
    monthly: 399900, annual: 3999000, conv: '3.000', seats: '10', products: 'Ilimitados', overage: '$120',
    popular: false, cta: 'Todo lo de Crece, y además',
    features: ['WhatsApp + Instagram prioritarios', 'API y webhooks', 'Onboarding dedicado', 'Base de conocimiento a medida', 'SLA y soporte prioritario'],
  },
];

const fmtCop = (n: number) => n.toLocaleString('es-CO');

function PlanCard({ plan, cycle }: { plan: PlanRow; cycle: 'mensual' | 'anual' }) {
  const annualMonthly = Math.round(plan.annual / 12);
  const metrics: [string, string][] = [
    ['Conversaciones', `${plan.conv}/mes`],
    ['Asientos', plan.seats],
    ['Productos', plan.products],
    ['Pasado el cupo', `${plan.overage}/conv`],
  ];
  return (
    <div
      className="relative flex h-full flex-col rounded-[26px] p-7"
      style={
        plan.popular
          ? { background: 'linear-gradient(160deg, rgba(124,58,237,0.28), rgba(236,72,153,0.12)), rgba(255,255,255,0.04)', border: '1px solid rgba(167,139,250,0.4)', backdropFilter: 'blur(12px)', boxShadow: '0 22px 60px rgba(124,58,237,0.25)' }
          : GLASS
      }
    >
      {plan.popular && (
        <span className="absolute -top-3 left-7 rounded-full px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.08em] text-white" style={{ background: GRADIENT }}>
          ★ Más popular
        </span>
      )}
      <p className="text-[12px] font-bold uppercase tracking-[0.1em]" style={{ color: VIOLET_LIGHT }}>{plan.name}</p>
      <p className="mt-1.5 min-h-[38px] text-[13px] leading-snug text-white/55">{plan.who}</p>

      <div className="mt-3">
        {cycle === 'mensual' ? (
          <>
            <p className="font-sans text-[32px] font-extrabold tracking-[-0.02em] text-white">
              ${fmtCop(plan.monthly)} <span className="text-[14px] font-semibold text-white/50">/mes</span>
            </p>
            <p className="mt-1 text-[12px] text-white/45">en pesos colombianos</p>
          </>
        ) : (
          <>
            <p className="font-sans text-[32px] font-extrabold tracking-[-0.02em] text-white">
              ${fmtCop(plan.annual)} <span className="text-[14px] font-semibold text-white/50">/año</span>
            </p>
            <p className="mt-1 text-[12px]" style={{ color: VIOLET_LIGHT }}>≈ ${fmtCop(annualMonthly)}/mes · 2 meses gratis</p>
          </>
        )}
      </div>

      <Link
        to="/signup"
        className={`zl-btn mt-5 rounded-full py-3 text-center text-[14px] font-bold transition-transform hover:scale-[1.03] ${plan.popular ? 'text-white' : 'text-white/85'}`}
        style={plan.popular ? { background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' } : { background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.14)' }}
      >
        Empezar gratis
      </Link>
      <p className="mt-2 text-center text-[11.5px] text-white/40">7 días gratis · sin tarjeta</p>

      <div className="mt-5 flex flex-col gap-2 rounded-2xl p-3" style={{ background: 'rgba(11,7,22,0.3)', border: '1px solid rgba(255,255,255,0.07)' }}>
        {metrics.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between text-[12.5px]">
            <span className="text-white/55">{k}</span>
            <span className="font-mono font-semibold text-white">{v}</span>
          </div>
        ))}
      </div>

      <p className="mt-5 text-[12px] font-semibold text-white/70">{plan.cta}:</p>
      <ul className="mt-3 flex flex-col gap-2.5">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-2.5 text-[13px] leading-snug text-white/70">
            <CheckCircle2 size={15} className="relative top-0.5 shrink-0" style={{ color: VIOLET_LIGHT }} />
            <span>{f}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PricingSection() {
  const [cycle, setCycle] = useState<'mensual' | 'anual'>('mensual');
  return (
    <section id="precios" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24">
      <SectionHeading
        eyebrow="Precios"
        title="Un plan para cada momento de tu tienda"
        lead="Todos incluyen tu vendedor con IA completo: voz de tu marca, cierre y carrito en COP. Empieza con 7 días gratis, sin tarjeta." />

      <div className="mt-8 flex justify-center">
        <div className="flex items-center gap-1 rounded-full p-1" style={GLASS}>
          {(['mensual', 'anual'] as const).map((c) => (
            <button key={c} onClick={() => setCycle(c)}
              className="flex items-center gap-1.5 rounded-full px-5 py-2 text-[13px] font-bold capitalize transition-all"
              style={cycle === c ? { background: GRADIENT, color: '#fff' } : { color: 'rgba(255,255,255,0.6)' }}>
              {c === 'mensual' ? 'Mensual' : 'Anual'}
              {c === 'anual' && (
                <span className="rounded-full px-1.5 py-0.5 text-[10px] font-bold"
                  style={cycle === 'anual' ? { background: 'rgba(255,255,255,0.22)', color: '#fff' } : { background: 'rgba(34,197,94,0.16)', color: '#86efac' }}>
                  −17%
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-4 text-center text-[12.5px] text-white/45">Precios en COP · IVA incluido</p>

      <div className="mt-10 grid items-stretch gap-5 lg:grid-cols-3">
        {PLANS.map((p, i) => (
          <Reveal key={p.id} delay={i * 0.08}>
            <PlanCard plan={p} cycle={cycle} />
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.1}>
        <div className="mx-auto mt-8 flex max-w-2xl items-start gap-3 rounded-2xl px-5 py-4" style={GLASS}>
          <TrendingUp size={18} className="relative top-0.5 shrink-0" style={{ color: VIOLET_LIGHT }} />
          <p className="text-[13.5px] leading-relaxed text-white/65">
            <span className="font-semibold text-white">¿Vendes más de lo que incluye tu plan?</span> No te cortamos.
            Sigues vendiendo y solo pagas las conversaciones extra — el <span className="font-semibold text-white">pay as you go</span> se cobra al final del mes.
          </p>
        </div>
      </Reveal>
    </section>
  );
}

/* ─── FAQ ────────────────────────────────────────────────────── */

const FAQS = [
  { q: '¿Cómo venden mis clientes si no tengo página web?', a: 'Con tu mini-tienda: un link que pones en tu bio de Instagram, TikTok o en tu WhatsApp. Tus clientes entran, ven tus productos y el vendedor con IA los atiende y cierra el pedido. Sin apps, sin código.' },
  { q: '¿Se conecta directo con mi Instagram y mi WhatsApp?', a: 'La conexión directa con Instagram y WhatsApp llega muy pronto. Hoy vendes compartiendo el link de tu tienda en tu bio y tus chats — que es justo como ya mueves clientes desde esas redes.' },
  { q: '¿Va a inventar productos o precios?', a: 'No. Solo habla de lo que está en tu catálogo real: tus productos, tus precios, tus promociones. Si no lo vendes, no lo promete. Y nunca inventa un descuento que no autorizaste.' },
  { q: '¿Va a sonar como robot?', a: 'No, y eso nos diferencia. Aprende a escribir de tus propios chats — tu saludo, tu forma de dar precios, tus emojis. Tus clientes sienten que les escribes tú.' },
  { q: '¿Necesito saber de tecnología?', a: 'Para nada. Lo armas chateando con él, como si entrenaras a un empleado nuevo. En minutos lo tienes vendiendo en tu link.' },
];

function FaqSection() {
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24">
      <SectionHeading eyebrow="Preguntas frecuentes" title="Lo que todo el mundo pregunta" />
      <div className="mt-9 flex flex-col gap-3">
        {FAQS.map((f, i) => (
          <Reveal key={f.q} delay={i * 0.05}>
            <details className="zl-faq overflow-hidden rounded-2xl px-5" style={GLASS}>
              <summary className="flex items-center justify-between gap-4 py-4">
                <span className="text-[15px] font-semibold text-white">{f.q}</span>
                <ChevronDown size={18} className="zl-chev shrink-0" style={{ color: VIOLET_LIGHT }} />
              </summary>
              <p className="pb-4 text-[14px] leading-relaxed text-white/62">{f.a}</p>
            </details>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ─── Shared bits ───────────────────────────────────────────── */

function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div className={className}
      initial={reduced ? false : { opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-70px' }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}

function ShotFrame({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="relative" style={{ background: 'rgba(0,0,0,0.14)' }}>
      <div className="flex items-center gap-1.5 px-4 py-2.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        {[0, 1, 2].map((i) => (<span key={i} className="h-2.5 w-2.5 rounded-full" style={{ background: 'rgba(255,255,255,0.14)' }} />))}
      </div>
      <div className="h-[168px] overflow-hidden sm:h-[184px]">
        <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover object-top" />
      </div>
    </div>
  );
}

function SectionHeading({ eyebrow, title, lead, center = true }: { eyebrow: string; title: ReactNode; lead?: string; center?: boolean }) {
  return (
    <Reveal className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <p className="text-[13px] font-bold uppercase tracking-[0.16em]" style={{ color: VIOLET_LIGHT }}>{eyebrow}</p>
      <h2 className="font-sans mt-3 text-3xl font-bold leading-tight tracking-[-0.02em] text-white sm:text-[42px]">{title}</h2>
      {lead && <p className="mt-4 text-[16px] leading-relaxed text-white/72">{lead}</p>}
    </Reveal>
  );
}

/* ─── Kinetic headline ──────────────────────────────────────── */

const HEADLINE_VERBS = ['vende sola.', 'cierra ventas.', 'habla como tú.', 'nunca cierra.'];

function KineticHeadline() {
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const t = window.setInterval(() => setI((x) => (x + 1) % HEADLINE_VERBS.length), 2800);
    return () => window.clearInterval(t);
  }, [reduced]);
  const gradStyle = { background: `linear-gradient(135deg, ${VIOLET_LIGHT}, ${PINK})`, WebkitBackgroundClip: 'text' as const, backgroundClip: 'text' as const, color: 'transparent' };
  // A relative box sized by an invisible copy of the longest phrase, so the
  // rotating word never wraps and never shifts the layout below (zero CLS).
  return (
    <span className="relative block">
      <span aria-hidden className="invisible whitespace-nowrap">habla como tú.</span>
      <span className="sr-only">vende sola.</span>
      <AnimatePresence mode="wait">
        <motion.span key={i} aria-hidden
          initial={reduced ? false : { opacity: 0, y: 18, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={reduced ? undefined : { opacity: 0, y: -18, filter: 'blur(6px)' }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 whitespace-nowrap"
          style={gradStyle}>
          {HEADLINE_VERBS[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** The bio link, copyable — a small delightful moment. */
function BioLinkPill() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText('zelora.shop/tu-marca');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch { /* clipboard unavailable — no-op */ }
  };
  return (
    <motion.div variants={heroItem} className="mt-7">
      <button type="button" onClick={copy} aria-label="Copiar el link de tu tienda"
        className="flex w-max max-w-full items-center gap-2.5 rounded-full py-2 pl-3.5 pr-2 transition-transform hover:scale-[1.02]" style={GLASS}>
        <Link2 size={15} style={{ color: VIOLET_LIGHT }} />
        <span className="truncate text-[13px] font-semibold text-white/85">zelora.shop/tu-marca</span>
        <span className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-white" style={{ background: 'rgba(124,58,237,0.35)' }}>
          {copied ? (<><Check size={11} strokeWidth={3} /> ¡copiado!</>) : (<><Copy size={11} /> el link de tu bio</>)}
        </span>
      </button>
    </motion.div>
  );
}

/* ─── Content data ──────────────────────────────────────────── */

const CONTROL_CARDS = [
  { src: shotCatalog, alt: 'Catálogo real de Zelora con productos, stock y precios', title: 'Nunca inventa', body: 'Solo ofrece productos, precios y promociones de tu catálogo real. Si no lo vendes, no lo promete.' },
  { src: shotInbox, alt: 'Inbox real de Zelora con los botones para tomar la conversación', title: 'Un solo inbox', body: 'Todas las conversaciones en un lugar: entras a cualquier chat y tomas el mando cuando quieras.' },
  { src: shotAnalytics, alt: 'Panel de analytics de Zelora con conversaciones, CVR y automatización', title: 'Todo queda medido', body: 'Conversaciones, pedidos creados desde el chat y costos de IA. Sabes qué vendió mientras no estabas.' },
];

const CHANNELS = [
  { icon: Store, iconColor: VIOLET_LIGHT, label: 'Mini-tienda con link para tu bio', badge: 'Disponible' },
  { icon: Globe, iconColor: VIOLET_LIGHT, label: 'Widget para tu página web', badge: 'Disponible' },
  { icon: Instagram, iconColor: '#e1306c', label: 'Instagram', badge: 'Muy pronto' },
  { icon: MessageCircle, iconColor: '#25d366', label: 'WhatsApp', badge: 'Muy pronto' },
];

const HERO_TRAITS = ['7 días gratis, sin tarjeta', 'En COP', 'Sin código'];

/* ─── Page ──────────────────────────────────────────────────── */

export default function LandingPage() {
  useEffect(() => {
    const prev = document.title;
    document.title = 'Zelora — Tu tienda con vendedor de IA incluido';
    return () => { document.title = prev; };
  }, []);

  return (
    <div className="min-h-screen overflow-x-clip text-white"
      style={{
        fontFamily: '"Manrope", system-ui, sans-serif',
        background: `radial-gradient(1100px 700px at 85% -5%, #2c1b6b 0%, transparent 55%), radial-gradient(900px 600px at -10% 30%, #24104f 0%, transparent 50%), radial-gradient(1000px 600px at 50% 115%, #1c0f3e 0%, transparent 60%), #0b0716`,
      }}>
      <style>{FX_CSS}</style>

      <div aria-hidden className="pointer-events-none fixed inset-0"
        style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.045) 1px, transparent 1px)', backgroundSize: '28px 28px' }} />

      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="zl-orb-a absolute -top-32 right-[8%] h-[420px] w-[420px] rounded-full blur-3xl" style={{ background: `radial-gradient(circle, ${VIOLET}40, transparent 65%)` }} />
        <div className="zl-orb-b absolute left-[-6%] top-[42%] h-[380px] w-[380px] rounded-full blur-3xl" style={{ background: `radial-gradient(circle, ${PINK}26, transparent 65%)` }} />
      </div>

      <div className="relative">
        {/* ═══ Nav ═══ */}
        <nav className="sticky top-0 z-50 flex items-center gap-6 px-5 py-3.5 sm:px-8"
          style={{ background: 'rgba(11,7,22,0.72)', backdropFilter: 'blur(16px)', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <span className="mr-auto"><ZeloraLogo /></span>
          <a href="#tienda" className="hidden text-[13.5px] font-semibold text-white/70 transition-colors hover:text-white sm:inline">Tu tienda</a>
          <a href="#vende" className="hidden text-[13.5px] font-semibold text-white/70 transition-colors hover:text-white sm:inline">Cómo vende</a>
          <a href="#ia" className="hidden text-[13.5px] font-semibold text-white/70 transition-colors hover:text-white sm:inline">Su IA</a>
          <a href="#precios" className="hidden text-[13.5px] font-semibold text-white/70 transition-colors hover:text-white sm:inline">Precios</a>
          <Link to="/login" className="hidden text-[13.5px] font-semibold text-white/70 transition-colors hover:text-white sm:inline">Iniciar sesión</Link>
          <Link to="/signup" className="rounded-full px-[18px] py-2.5 text-[13.5px] font-bold text-white transition-transform hover:scale-[1.04]"
            style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}>Crear mi tienda</Link>
        </nav>

        {/* ═══ Hero ═══ */}
        <header className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-12 pt-12 sm:px-8 sm:pt-16 sm:pb-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
          <div>
            <motion.div variants={heroStagger} initial="hidden" animate="show">
              <motion.h1 variants={heroItem} className="font-sans text-[42px] font-bold leading-[1.05] tracking-[-0.025em] text-white sm:text-[58px] lg:text-[64px]">
                <span className="block">Tu tienda que</span>
                <KineticHeadline />
              </motion.h1>

              <motion.p variants={heroItem} className="mt-7 max-w-[46ch] text-[16px] leading-relaxed text-white/72 sm:text-[17.5px]">
                Zelora te arma una mini-tienda para tu bio: tus clientes ven tus productos
                y un vendedor con IA que habla como tu marca los asesora, responde el
                «está caro» y arma el pedido en pesos. Sin apps, sin código.
              </motion.p>

              {/* live bio link */}
              <BioLinkPill />

              <motion.div variants={heroItem} className="mt-[26px] flex flex-wrap items-center gap-3">
                <Link to="/signup" className="zl-btn inline-flex items-center gap-2 rounded-full px-[26px] py-3.5 text-[14.5px] font-bold text-white transition-transform hover:scale-[1.04]"
                  style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}>Crear mi tienda</Link>
                <a href="#vende" className="inline-flex items-center gap-2 rounded-full px-[22px] py-3.5 text-[14.5px] font-semibold text-white/80 transition-colors hover:bg-white/[0.09] hover:text-white" style={GLASS}>Míralo vender</a>
              </motion.div>

              <motion.ul variants={heroItem} className="mt-8 flex flex-wrap gap-x-5 gap-y-2.5">
                {HERO_TRAITS.map((item) => (
                  <li key={item} className="flex items-center gap-2 text-[13px] text-white/55">
                    <CheckCircle2 size={15} style={{ color: VIOLET_LIGHT }} /> {item}
                  </li>
                ))}
              </motion.ul>
            </motion.div>
          </div>

          <PhoneShowcase />
        </header>

        {/* ═══ Superpowers marquee ═══ */}
        <Marquee />

        {/* ═══ Tu mini-tienda ═══ */}
        <MiniStoreSection />

        {/* ═══ Cómo vende ═══ */}
        <section id="vende" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24">
          <SectionHeading eyebrow="Cómo vende" title="Un vendedor, no un bot de respuestas"
            lead="Su trabajo no es contestar rápido: es avanzar cada conversación hacia una venta. Elige una jugada y mírala en un chat real." center={false} />
          <SkillShowcase />
        </section>

        {/* ═══ Suena a ti ═══ */}
        <VoiceSection />

        {/* ═══ Superpoderes de IA ═══ */}
        <AIFeaturesSection />

        {/* ═══ Tú tienes el control ═══ */}
        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
          <SectionHeading eyebrow="Tu marca al mando" title="Tú tienes el control" center={false} />
          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CONTROL_CARDS.map((card, i) => (
              <Reveal key={card.title} delay={i * 0.09}>
                <div className="zl-card flex h-full flex-col overflow-hidden rounded-[26px]" style={GLASS}>
                  <ShotFrame src={card.src} alt={card.alt} />
                  <div className="p-6 pt-5">
                    <h3 className="font-sans text-[17px] font-extrabold text-white">{card.title}</h3>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-white/60">{card.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ═══ Mientras tanto, tú ═══ */}
        <section id="control" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <Reveal delay={0.12} className="relative">
              <div aria-hidden className="absolute -inset-9 rounded-full opacity-60 blur-3xl" style={{ background: `radial-gradient(circle, ${VIOLET}45, transparent 70%)` }} />
              <div className="relative overflow-hidden rounded-[26px] border border-white/10 shadow-[0_30px_80px_rgba(0,0,0,0.5)]">
                <img src={ownerCalm} alt="Dueña de tienda trabajando tranquila en su laptop" loading="lazy" className="h-[340px] w-full object-cover sm:h-[420px]" />
                <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(11,7,22,0.55), transparent 45%)' }} />
              </div>
              <div className="absolute bottom-[18px] left-[18px] flex items-center gap-2.5 rounded-2xl px-4 py-2.5"
                style={{ background: 'rgba(20,12,46,0.92)', border: '1px solid rgba(255,255,255,0.14)', backdropFilter: 'blur(14px)', boxShadow: '0 18px 50px rgba(0,0,0,0.5)' }}>
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#25d366]" />
                <span className="text-[12.5px] font-semibold text-white/85">Zelora atendiendo · 3 chats activos</span>
              </div>
            </Reveal>

            <div>
              <Reveal><p className="mb-3 text-[13px] font-bold uppercase tracking-[0.16em]" style={{ color: VIOLET_LIGHT }}>Mientras tanto, tú</p></Reveal>
              <Reveal delay={0.08}><h2 className="font-sans text-3xl font-bold leading-tight tracking-[-0.02em] text-white sm:text-[40px]">A lo tuyo, sin el celular en la mano</h2></Reveal>
              <Reveal delay={0.16}><p className="mt-5 max-w-[46ch] text-[15.5px] leading-relaxed text-white/72">
                Tu tienda vende y tú a lo tuyo. Compártela donde ya tienes a tus clientes — y muy pronto, también por Instagram y WhatsApp directo:
              </p></Reveal>
              <div className="mt-6 flex max-w-[460px] flex-col">
                {CHANNELS.map((ch, i) => (
                  <Reveal key={ch.label} delay={0.22 + i * 0.07}>
                    <div className="flex items-center gap-3.5 border-b border-white/[0.08] py-3.5 last:border-0">
                      <ch.icon size={19} className="shrink-0" style={{ color: ch.iconColor }} />
                      <span className="text-[14.5px] text-white/85">{ch.label}</span>
                      <span className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold"
                        style={ch.badge === 'Disponible'
                          ? { color: '#86efac', background: 'rgba(34,197,94,0.14)', border: '1px solid rgba(134,239,172,0.3)' }
                          : { color: '#c4b5fd', background: 'rgba(124,58,237,0.18)', border: '1px solid rgba(167,139,250,0.3)' }}>
                        {ch.badge}
                      </span>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ═══ Cómo empiezas ═══ */}
        <HowItWorksSection />

        {/* ═══ Precios ═══ */}
        <PricingSection />

        {/* ═══ FAQ ═══ */}
        <FaqSection />

        {/* ═══ Cierre ═══ */}
        <section id="cierre" className="mx-auto max-w-6xl scroll-mt-8 px-5 pb-24 sm:px-8">
          <Reveal>
            <div className="grid overflow-hidden rounded-[32px] lg:grid-cols-[1.05fr_0.95fr]"
              style={{ background: `linear-gradient(135deg, rgba(124,58,237,0.22), rgba(236,72,153,0.12)), rgba(255,255,255,0.03)`, border: '1px solid rgba(255,255,255,0.10)', backdropFilter: 'blur(12px)' }}>
              <div className="px-6 py-10 sm:px-10 sm:py-14 lg:px-14">
                <h2 className="font-sans max-w-lg text-3xl font-bold leading-tight tracking-[-0.02em] text-white sm:text-[42px]">Arma tu tienda. Ponla a vender hoy.</h2>
                <p className="mt-[18px] max-w-[44ch] text-[15.5px] leading-relaxed text-white/72">
                  Crea tu mini-tienda, enséñale tu voz al vendedor y comparte tu link. Lo pruebas chateando con él antes de mostrarlo a un solo cliente.
                </p>
                <form className="mt-7 flex max-w-[480px] flex-wrap items-center gap-2.5" onSubmit={(e) => e.preventDefault()}>
                  <input type="email" placeholder="tu@correo.com" aria-label="Correo electrónico"
                    className="min-w-[200px] flex-1 rounded-full px-[18px] py-3.5 text-[14px] text-white outline-none transition-colors"
                    style={{ background: 'rgba(11,7,22,0.5)', border: '1px solid rgba(255,255,255,0.14)' }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = VIOLET_LIGHT)}
                    onBlur={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.14)')} />
                  <Link to="/signup" className="zl-btn shrink-0 whitespace-nowrap rounded-full px-6 py-3.5 text-[14px] font-bold text-white transition-transform hover:scale-[1.04]"
                    style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}>Crear mi tienda</Link>
                </form>
                <p className="mt-[22px] text-[12.5px] text-white/45">7 días gratis · Sin tarjeta de crédito · Cancela cuando quieras</p>
              </div>
              <div className="relative min-h-[280px]">
                <img src={ownerWin} alt="Dueña de tienda celebrando una venta frente a su laptop" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                <div aria-hidden className="pointer-events-none absolute inset-0"
                  style={{ background: 'linear-gradient(to right, #1a1030, transparent 55%), linear-gradient(to top, rgba(11,7,22,0.35), transparent 40%)' }} />
              </div>
            </div>
          </Reveal>
        </section>

        {/* ═══ Footer ═══ */}
        <footer style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
            <div className="grid gap-10 sm:grid-cols-[1.4fr_1fr_1fr]">
              <div>
                <ZeloraLogo />
                <p className="mt-4 max-w-xs text-[13.5px] leading-relaxed text-white/45">
                  Tu tienda con un vendedor de IA que cierra ventas por chat con la voz de tu marca, hecho para ecommerce en Colombia.
                </p>
              </div>
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-white/35">Producto</p>
                <ul className="mt-4 space-y-3 text-[13.5px] font-medium text-white/55">
                  <li><a href="#tienda" className="transition-colors hover:text-white">Tu tienda</a></li>
                  <li><a href="#vende" className="transition-colors hover:text-white">Cómo vende</a></li>
                  <li><a href="#ia" className="transition-colors hover:text-white">Su IA</a></li>
                  <li><a href="#precios" className="transition-colors hover:text-white">Precios</a></li>
                  <li><Link to="/signup" className="transition-colors hover:text-white">Crear mi tienda</Link></li>
                </ul>
              </div>
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-white/35">Cuenta</p>
                <ul className="mt-4 space-y-3 text-[13.5px] font-medium">
                  <li><Link to="/login" className="text-white/55 transition-colors hover:text-white">Iniciar sesión</Link></li>
                  <li><Link to="/signup" style={{ color: VIOLET_LIGHT }} className="transition-colors hover:brightness-125">Crear cuenta</Link></li>
                </ul>
              </div>
            </div>
            <div className="mt-12 flex flex-col items-center justify-between gap-3 pt-6 text-[13px] text-white/45 sm:flex-row" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <p>© 2026 Zelora · Hecho para vender en LatAm</p>
              <p>Bogotá, Colombia</p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
