import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Globe,
  Link2,
  MessageCircle,
  MessageCircleMore,
  Moon,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Sunrise,
} from 'lucide-react';
import { ZeloraLogo } from '../components/brand/zelora-logo';
import { VIOLET, VIOLET_LIGHT, PINK, GRADIENT, GLASS, BRAND_FX_CSS } from '../components/brand/brand-styles';
import ownerCalm from '../assets/landing-owner-calm.webp';
import ownerWin from '../assets/landing-owner-win.webp';
import shotCatalog from '../assets/landing-catalog.webp';
import shotInbox from '../assets/landing-inbox.webp';
import shotAnalytics from '../assets/landing-analytics.webp';

/* ─────────────────────────────────────────────────────────────
   Zelora landing — public "/" route. v2 ("más humana").
   Full dark ink-violet canvas, glass cards, violet→pink accent.
   Signature: a phone where the agent closes a sale at 2 a.m.
   while the owner sleeps, a "night timeline", and an interactive
   "watch it sell" skill switcher with real mini-conversations.
   ───────────────────────────────────────────────────────────── */

/** Page-scoped keyframes + hover effects (respect reduced motion), on top of the shared brand FX. */
const FX_CSS = `
${BRAND_FX_CSS}
@media (prefers-reduced-motion: no-preference) {
  @keyframes zl-float {
    0%, 100% { transform: translateY(0); }
    50%      { transform: translateY(-10px); }
  }
  @keyframes zl-glow-pulse {
    0%, 100% { opacity: 0.55; }
    50%      { opacity: 0.85; }
  }
  .zl-phone { animation: zl-float 7s ease-in-out infinite; }
  .zl-glow  { animation: zl-glow-pulse 5s ease-in-out infinite; }
}
.zl-card {
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.35s ease;
}
.zl-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 20px 55px rgba(124, 58, 237, 0.22), inset 0 0 0 1px rgba(167, 139, 250, 0.30);
}
`;

/** Staggered entrance for the hero column. */
const heroStagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};
const heroItem = {
  hidden: { opacity: 0, y: 22, filter: 'blur(8px)' },
  show: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] as const },
  },
};


/* ─── Chat primitives ───────────────────────────────────────── */

type ChatStep = {
  from: 'customer' | 'agent' | 'system' | 'divider';
  text: string;
};

/** Renders **bold** spans inside chat copy. */
function renderChatText(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') ? (
      <strong key={i} className="font-semibold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

function TypingDots() {
  return (
    <div className="flex w-fit items-center gap-1 rounded-2xl rounded-tl-md bg-white px-3.5 py-3 shadow-sm">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#9a93a8]"
          style={{ animationDelay: `${i * 0.15}s`, animationDuration: '0.9s' }}
        />
      ))}
    </div>
  );
}

function ChatBubble({ step, animate = true, delay = 0 }: { step: ChatStep; animate?: boolean; delay?: number }) {
  const base = animate
    ? { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 } }
    : {};

  if (step.from === 'divider') {
    return (
      <motion.div {...base} transition={{ duration: 0.28, ease: 'easeOut', delay }} className="mx-auto my-1 rounded-full bg-black/10 px-3 py-1 text-[11px] font-medium text-[#6b6478]">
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
        style={{ background: GRADIENT }}
      >
        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/25">
          <Check size={11} strokeWidth={3} />
        </span>
        {step.text}
      </motion.div>
    );
  }

  const isCustomer = step.from === 'customer';
  return (
    <motion.div
      {...base}
      transition={{ duration: 0.28, ease: 'easeOut', delay }}
      className={`flex ${isCustomer ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={`max-w-[85%] px-3.5 py-2 text-[13px] leading-snug text-[#1f1a2e] shadow-sm ${
          isCustomer
            ? 'rounded-2xl rounded-tr-md bg-[#d9fdd3]'
            : 'rounded-2xl rounded-tl-md bg-white'
        }`}
      >
        <p>{renderChatText(step.text)}</p>
      </div>
    </motion.div>
  );
}

/** "New sale while you slept" chip — shown over the hero phone. */
function SaleToast() {
  return (
    <div
      className="flex w-max max-w-full items-center gap-3 rounded-2xl px-4 py-3 shadow-[0_18px_50px_rgba(0,0,0,0.5)]"
      style={{ background: 'rgba(20,12,46,0.92)', border: '1px solid rgba(255,255,255,0.14)', backdropFilter: 'blur(14px)' }}
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[16px]"
        style={{ background: GRADIENT }}
      >
        💰
      </span>
      <span>
        <span className="block text-[13px] font-semibold text-white">Nueva venta mientras dormías</span>
        <span className="block text-[12px] text-white/55">Pedido #1042 · $189.900 COP · 2:15 a. m.</span>
      </span>
    </div>
  );
}

/* ─── Hero chat demo ────────────────────────────────────────── */

const HERO_SCRIPT: ChatStep[] = [
  { from: 'customer', text: 'Hola, ¿tienen leggings de talle alto?' },
  {
    from: 'agent',
    text: 'Sí. El **Legging Pulse** de alta compresión: talle alto y no se transparenta. Está en **$149.900**. ¿Qué talla usas?',
  },
  { from: 'customer', text: 'M, pero me parece caro.' },
  {
    from: 'agent',
    text: 'Hoy tiene envío gratis. Con el **Top Pulse** el conjunto queda en **$189.900** — ahorras $32.000. ¿Te lo reservo en talla M?',
  },
  { from: 'customer', text: 'Listo, de una.' },
  { from: 'system', text: 'Pedido #1042 creado · $189.900 COP' },
];

/** The signature element: Zelora closes a sale at 2 a.m. on its own. */
function ChatDemo() {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? HERO_SCRIPT.length : 0);
  const [typing, setTyping] = useState(false);
  const done = shown === HERO_SCRIPT.length;

  useEffect(() => {
    if (reduced) return;
    let cancelled = false;
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(() => { if (!cancelled) fn(); }, ms));
    };

    let clock = 900;
    HERO_SCRIPT.forEach((step, i) => {
      if (step.from === 'agent') {
        at(clock, () => setTyping(true));
        clock += 1400;
      }
      at(clock, () => {
        setTyping(false);
        setShown(i + 1);
      });
      clock += step.from === 'system' ? 500 : 950;
    });

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [reduced]);

  return (
    <div className="relative mx-auto w-full max-w-[380px]">
      {/* Glow */}
      <div
        aria-hidden
        className="zl-glow absolute -inset-10 rounded-full opacity-70 blur-3xl"
        style={{ background: `radial-gradient(circle, ${VIOLET}55, ${PINK}22, transparent 70%)` }}
      />

      {/* Phone frame */}
      <div className="zl-phone relative rounded-[2.4rem] border border-white/10 bg-[#0b0716] p-2 shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
        <div className="overflow-hidden rounded-[1.9rem] bg-[#efe9e2]">
          {/* Chat header */}
          <div className="flex items-center gap-2.5 border-b border-black/5 bg-white/90 px-4 py-3">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
              style={{ background: GRADIENT }}
            >
              LF
            </div>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-[#1f1a2e]">Luna Fit</p>
              <p className="flex items-center gap-1 text-[11px] text-[#6b6478]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#25d366]" />
                en línea · 2:13 a. m.
              </p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex min-h-[340px] flex-col justify-end gap-2 px-3 py-3.5">
            {HERO_SCRIPT.slice(0, shown).map((step, i) => (
              <ChatBubble key={i} step={step} />
            ))}
            {typing && <TypingDots />}
          </div>
        </div>
      </div>

      {/* "Sale while you sleep" toast — lands under the phone when the chat closes */}
      <AnimatePresence>
        {done && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.35 }}
            className="relative -ml-4 mt-4 w-max max-w-full"
          >
            <SaleToast />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── "Una noche cualquiera" timeline ───────────────────────── */

const NIGHT_MOMENTS = [
  {
    icon: Moon,
    time: '11:47 p. m.',
    text: 'Cierras el día. Zelora queda en línea con tu catálogo.',
    highlight: false,
  },
  {
    icon: MessageCircleMore,
    time: '2:13 a. m.',
    text: 'Una clienta pregunta por leggings. Zelora asesora y responde el «está caro».',
    highlight: false,
  },
  {
    icon: ShoppingBag,
    time: '2:15 a. m.',
    text: 'Pedido #1042 creado: $189.900 COP. Sin despertarte.',
    highlight: true,
  },
  {
    icon: Sunrise,
    time: '7:30 a. m.',
    text: 'Despiertas con la venta hecha y el chat completo en tu inbox.',
    highlight: false,
  },
];

function NightTimeline() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-24">
      <Reveal>
        <p className="mb-6 text-[13px] font-bold uppercase tracking-[0.16em]" style={{ color: VIOLET_LIGHT }}>
          Una noche cualquiera
        </p>
      </Reveal>
      <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {NIGHT_MOMENTS.map((m, i) => (
          <Reveal key={m.time} delay={i * 0.09}>
            <div className="flex flex-col gap-3.5">
              <div className="flex items-center gap-3">
                <span
                  className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full"
                  style={
                    m.highlight
                      ? { background: GRADIENT, boxShadow: '0 8px 24px rgba(124,58,237,0.45)' }
                      : { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)' }
                  }
                >
                  <m.icon size={16} color={m.highlight ? '#fff' : VIOLET_LIGHT} />
                </span>
                {i < NIGHT_MOMENTS.length - 1 && (
                  <span
                    aria-hidden
                    className="hidden h-px flex-1 lg:block"
                    style={{
                      background: m.highlight
                        ? 'linear-gradient(to right, rgba(236,72,153,0.45), rgba(167,139,250,0.08))'
                        : 'linear-gradient(to right, rgba(167,139,250,0.4), rgba(167,139,250,0.08))',
                    }}
                  />
                )}
              </div>
              <p
                className="font-sans text-[21px] font-bold"
                style={
                  m.highlight
                    ? {
                        background: `linear-gradient(135deg, ${VIOLET_LIGHT}, ${PINK})`,
                        WebkitBackgroundClip: 'text',
                        backgroundClip: 'text',
                        color: 'transparent',
                      }
                    : undefined
                }
              >
                {m.time}
              </p>
              <p className="-mt-1.5 text-[13.5px] leading-relaxed text-white/60">{m.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ─── "Watch it sell" skill switcher ────────────────────────── */

type Skill = {
  id: string;
  label: string;
  title: string;
  blurb: string;
  points: string[];
  chat: ChatStep[];
};

const SKILLS: Skill[] = [
  {
    id: 'asesora',
    label: 'Asesora',
    title: 'Recomienda como quien se sabe el catálogo de memoria',
    blurb: 'Entiende qué busca el cliente y ofrece el producto correcto — solo de tu catálogo real, nunca inventado.',
    points: [
      'Busca por talla, color, uso y disponibilidad real',
      'Si algo está agotado, ofrece la alternativa más cercana',
    ],
    chat: [
      { from: 'customer', text: 'Busco algo para entrenar que no se transparente' },
      {
        from: 'agent',
        text: 'El **Legging Pulse** de alta compresión es ideal: squat-proof y talle alto. ¿Lo quieres en negro o en vino?',
      },
      { from: 'customer', text: 'En vino' },
    ],
  },
  {
    id: 'cierra',
    label: 'Cierra',
    title: 'Maneja el «está caro» y termina en pedido',
    blurb: 'No se rinde en la primera objeción: usa tus promociones y arma el pedido sin sacar al cliente del chat.',
    points: [
      'Responde objeciones con tus promociones vigentes',
      'Crea el pedido en COP dentro de la misma conversación',
    ],
    chat: [
      { from: 'customer', text: 'Uy no, muy caro' },
      {
        from: 'agent',
        text: 'Hoy tiene envío gratis, y con el **Top Pulse** el conjunto queda en **$189.900** — ahorras $32.000. ¿Te lo reservo?',
      },
      { from: 'customer', text: 'Bueno ya, convénceme jaja' },
      { from: 'system', text: 'Pedido #1043 creado · $189.900 COP' },
    ],
  },
  {
    id: 'seguimiento',
    label: 'Hace seguimiento',
    title: 'Vuelve por la venta que quedó pensándose',
    blurb: 'Si alguien dijo «déjame pensarlo», regresa con un mensaje oportuno antes de que la venta se enfríe.',
    points: [
      'Recuerda qué producto y talla quedaron en pausa',
      'Tú defines cuándo y cuántas veces insiste',
    ],
    chat: [
      { from: 'customer', text: 'Déjame pensarlo y te aviso' },
      { from: 'divider', text: '18 horas después' },
      {
        from: 'agent',
        text: 'Te guardé el conjunto Pulse en talla M. Hoy sigue con envío gratis, ¿te lo mando?',
      },
      { from: 'customer', text: 'Bueno sí, de una' },
    ],
  },
  {
    id: 'ayuda',
    label: 'Pide ayuda',
    title: 'Detecta cuándo hace falta una persona',
    blurb: 'Cuando el caso lo amerita, te pasa la conversación con todo el contexto. Tú siempre tienes el control.',
    points: [
      'Escala facturación, garantías y casos sensibles',
      'Te avisa con un resumen para que sigas sin releer todo',
    ],
    chat: [
      { from: 'customer', text: '¿Me pueden facturar a nombre de mi empresa?' },
      {
        from: 'agent',
        text: 'Claro. Eso lo coordina mejor alguien del equipo: le paso tu chat a Andrés con todo el contexto.',
      },
      { from: 'system', text: 'Conversación asignada a Andrés' },
    ],
  },
];

/** Steps between chat replies during scripted playback. */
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
    if (reduced) {
      setPlayed(steps.length);
      setTyping(false);
      return;
    }
    setPlayed(0);
    setTyping(false);
    let i = 0;
    const next = () => {
      const step = steps[i];
      if (!step) {
        setTyping(false);
        return;
      }
      if (step.from === 'agent') {
        setTyping(true);
        timers.current.push(
          window.setTimeout(() => {
            i += 1;
            setPlayed(i);
            setTyping(false);
            timers.current.push(window.setTimeout(next, STEP_GAP_MS));
          }, TYPING_MS),
        );
      } else {
        i += 1;
        setPlayed(i);
        timers.current.push(window.setTimeout(next, STEP_GAP_MS));
      }
    };
    timers.current.push(window.setTimeout(next, 300));
  };

  useEffect(() => {
    if (inView) play(0);
    return () => {
      timers.current.forEach(clearTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  const selectSkill = (idx: number) => {
    setActive(idx);
    play(idx);
  };

  const visibleChat = skill.chat.slice(0, played);

  return (
    <div className="mt-9">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {SKILLS.map((s, i) => {
          const isActive = i === active;
          return (
            <button
              key={s.id}
              onClick={() => selectSkill(i)}
              className="rounded-full px-5 py-2.5 text-[13px] font-bold transition-all"
              style={
                isActive
                  ? { background: GRADIENT, color: '#fff', boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }
                  : { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.10)', color: 'rgba(255,255,255,0.65)' }
              }
            >
              {s.label}
            </button>
          );
        })}
      </div>

      {/* Panel */}
      <div
        ref={panelRef}
        className="mt-9 grid items-center gap-9 rounded-[28px] p-6 sm:p-10 lg:grid-cols-[1fr_1.05fr]"
        style={GLASS}
      >
        <div>
          <h3 className="font-sans text-[21px] font-bold leading-snug tracking-[-0.015em] text-white sm:text-[26px]">
            {skill.title}
          </h3>
          <p className="mt-4 text-[15.5px] leading-relaxed text-white/68">{skill.blurb}</p>
          <div className="mt-6 flex flex-col gap-3">
            {skill.points.map((pt) => (
              <span key={pt} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-white/60">
                <CheckCircle2 size={16} className="relative top-0.5 shrink-0" style={{ color: VIOLET_LIGHT }} />
                <span>{pt}</span>
              </span>
            ))}
          </div>
          <button
            onClick={() => play(active)}
            className="mt-6 inline-flex items-center gap-2 rounded-full px-[18px] py-2.5 text-[12.5px] font-bold text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)' }}
          >
            <RotateCcw size={14} />
            Repetir jugada
          </button>
        </div>

        <div className="flex min-h-[280px] flex-col justify-center gap-2 rounded-[22px] bg-[#efe9e2] p-4 shadow-[0_20px_60px_rgba(0,0,0,0.4)]">
          <AnimatePresence mode="popLayout">
            {visibleChat.map((step, i) => (
              <ChatBubble key={`${skill.id}-${i}`} step={step} />
            ))}
          </AnimatePresence>
          {typing && <TypingDots />}
        </div>
      </div>
    </div>
  );
}

/* ─── Shared bits ───────────────────────────────────────────── */

function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-70px' }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Real product screenshot framed like a browser window — proof, not an icon. */
function ShotFrame({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="relative" style={{ background: 'rgba(0,0,0,0.14)' }}>
      <div className="flex items-center gap-1.5 px-4 py-2.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: 'rgba(255,255,255,0.14)' }} />
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: 'rgba(255,255,255,0.14)' }} />
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: 'rgba(255,255,255,0.14)' }} />
      </div>
      <div className="h-[168px] overflow-hidden sm:h-[184px]">
        <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover object-top" />
      </div>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  lead,
  center = true,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: string;
  center?: boolean;
}) {
  return (
    <Reveal className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <p
        className="text-[13px] font-bold uppercase tracking-[0.16em]"
        style={{ color: VIOLET_LIGHT }}
      >
        {eyebrow}
      </p>
      <h2 className="font-sans mt-3 text-3xl font-bold leading-tight tracking-[-0.02em] text-white sm:text-[42px]">
        {title}
      </h2>
      {lead && <p className="mt-4 text-[16px] leading-relaxed text-white/72">{lead}</p>}
    </Reveal>
  );
}

/* ─── Content data ──────────────────────────────────────────── */

const CONTROL_CARDS = [
  {
    src: shotCatalog,
    alt: 'Catálogo real de Zelora con productos, stock y precios',
    title: 'Nunca inventa',
    body: 'Solo ofrece productos, precios y promociones de tu catálogo real. Si no lo vendes, no lo promete.',
  },
  {
    src: shotInbox,
    alt: 'Inbox real de Zelora con los botones para tomar la conversación',
    title: 'Un solo inbox',
    body: 'Todas las conversaciones en un lugar: entras a cualquier chat y tomas el mando cuando quieras.',
  },
  {
    src: shotAnalytics,
    alt: 'Panel de analytics de Zelora con conversaciones, CVR y automatización',
    title: 'Todo queda medido',
    body: 'Conversaciones, pedidos creados desde el chat y costos de IA. Sabes qué vendió mientras no estabas.',
  },
];

const CHANNELS = [
  { icon: Globe, iconColor: VIOLET_LIGHT, label: 'Widget para tu página web', badge: null },
  { icon: Link2, iconColor: VIOLET_LIGHT, label: 'Link de tienda para tu bio', badge: null },
  { icon: MessageCircle, iconColor: '#25d366', label: 'WhatsApp', badge: 'Muy pronto' },
];

/* ─── Page ──────────────────────────────────────────────────── */

export default function LandingPage() {
  useEffect(() => {
    const prev = document.title;
    document.title = 'Zelora — Agente de ventas con IA para tu ecommerce';
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <div
      className="min-h-screen overflow-x-clip text-white"
      style={{
        fontFamily: '"Manrope", system-ui, sans-serif',
        background: `radial-gradient(1100px 700px at 85% -5%, #2c1b6b 0%, transparent 55%), radial-gradient(900px 600px at -10% 30%, #24104f 0%, transparent 50%), radial-gradient(1000px 600px at 50% 115%, #1c0f3e 0%, transparent 60%), #0b0716`,
      }}
    >
      <style>{FX_CSS}</style>

      {/* faint dot grid over everything */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.045) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* ambient drifting orbs */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="zl-orb-a absolute -top-32 right-[8%] h-[420px] w-[420px] rounded-full blur-3xl"
          style={{ background: `radial-gradient(circle, ${VIOLET}40, transparent 65%)` }}
        />
        <div
          className="zl-orb-b absolute left-[-6%] top-[42%] h-[380px] w-[380px] rounded-full blur-3xl"
          style={{ background: `radial-gradient(circle, ${PINK}26, transparent 65%)` }}
        />
      </div>

      <div className="relative">
        {/* ═══ Nav ═══ */}
        <nav
          className="sticky top-0 z-50 flex items-center gap-6 px-5 py-3.5 sm:px-8"
          style={{ background: 'rgba(11,7,22,0.72)', backdropFilter: 'blur(16px)', borderBottom: '1px solid rgba(255,255,255,0.07)' }}
        >
          <span className="mr-auto">
            <ZeloraLogo />
          </span>
          <a href="#v2-vende" className="hidden text-[13.5px] font-semibold text-white/70 transition-colors hover:text-white sm:inline">
            Cómo vende
          </a>
          <a href="#v2-control" className="hidden text-[13.5px] font-semibold text-white/70 transition-colors hover:text-white sm:inline">
            Control
          </a>
          <Link to="/login" className="hidden text-[13.5px] font-semibold text-white/70 transition-colors hover:text-white sm:inline">
            Iniciar sesión
          </Link>
          <Link
            to="/signup"
            className="rounded-full px-[18px] py-2.5 text-[13.5px] font-bold text-white transition-transform hover:scale-[1.04]"
            style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}
          >
            Crear cuenta
          </Link>
        </nav>

        {/* ═══ Hero ═══ */}
        <header className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-16 pt-12 sm:px-8 sm:pt-16 sm:pb-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
          <div>
            <motion.div variants={heroStagger} initial="hidden" animate="show">
              <motion.p variants={heroItem} className="mb-6 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold text-white/70" style={GLASS}>
                <Sparkles size={14} style={{ color: VIOLET_LIGHT }} />
                Agente de ventas con IA para tu ecommerce
              </motion.p>

              <motion.h1 variants={heroItem} className="font-sans text-[42px] font-bold leading-[1.05] tracking-[-0.025em] text-white sm:text-[58px] lg:text-[72px]">
                <span className="block">Vende mientras</span>
                <span
                  className="block"
                  style={{
                    background: `linear-gradient(135deg, ${VIOLET_LIGHT}, ${PINK})`,
                    WebkitBackgroundClip: 'text',
                    backgroundClip: 'text',
                    color: 'transparent',
                  }}
                >
                  duermes.
                </span>
              </motion.h1>

              <motion.p variants={heroItem} className="mt-7 max-w-[46ch] text-[16px] leading-relaxed text-white/72 sm:text-[17.5px]">
                Zelora es el agente de ventas con IA que automatiza tu ecommerce:
                asesora con la voz de tu marca, responde objeciones, crea el pedido
                y hace seguimiento. Tú revisas las ventas al despertar.
              </motion.p>

              <motion.div variants={heroItem} className="mt-[34px] flex flex-wrap items-center gap-3">
                <Link
                  to="/signup"
                  className="zl-btn inline-flex items-center gap-2 rounded-full px-[26px] py-3.5 text-[14.5px] font-bold text-white transition-transform hover:scale-[1.04]"
                  style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}
                >
                  Crear mi vendedor
                </Link>
                <a
                  href="#v2-vende"
                  className="inline-flex items-center gap-2 rounded-full px-[22px] py-3.5 text-[14.5px] font-semibold text-white/80 transition-colors hover:bg-white/[0.09] hover:text-white"
                  style={GLASS}
                >
                  Míralo vender
                </a>
              </motion.div>

              <motion.ul variants={heroItem} className="mt-9 flex flex-wrap gap-x-6 gap-y-2.5">
                {['Lo pruebas chateando en minutos', 'Solo tu catálogo real, en COP'].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-[13px] text-white/55">
                    <CheckCircle2 size={15} style={{ color: VIOLET_LIGHT }} />
                    {item}
                  </li>
                ))}
              </motion.ul>
            </motion.div>
          </div>

          <ChatDemo />
        </header>

        {/* ═══ Una noche cualquiera ═══ */}
        <NightTimeline />

        {/* ═══ Cómo vende (skill switcher) ═══ */}
        <section id="v2-vende" className="mx-auto max-w-6xl scroll-mt-8 px-5 pb-20 sm:px-8 sm:pb-28">
          <SectionHeading
            eyebrow="Cómo vende"
            title="Un vendedor, no un bot de respuestas"
            lead="Su trabajo no es contestar rápido: es avanzar cada conversación hacia una venta. Elige una jugada y mírala en un chat real."
            center={false}
          />
          <SkillShowcase />
        </section>

        {/* ═══ Tu marca al mando ═══ */}
        <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8 sm:pb-28">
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
        <section id="v2-control" className="mx-auto max-w-6xl scroll-mt-8 px-5 pb-20 sm:px-8 sm:pb-28">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <Reveal delay={0.12} className="relative">
              <div
                aria-hidden
                className="absolute -inset-9 rounded-full opacity-60 blur-3xl"
                style={{ background: `radial-gradient(circle, ${VIOLET}45, transparent 70%)` }}
              />
              <div className="relative overflow-hidden rounded-[26px] border border-white/10 shadow-[0_30px_80px_rgba(0,0,0,0.5)]">
                <img
                  src={ownerCalm}
                  alt="Dueña de tienda trabajando tranquila en su laptop"
                  loading="lazy"
                  className="h-[340px] w-full object-cover sm:h-[420px]"
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                  style={{ background: 'linear-gradient(to top, rgba(11,7,22,0.55), transparent 45%)' }}
                />
              </div>
              <div
                className="absolute bottom-[18px] left-[18px] flex items-center gap-2.5 rounded-2xl px-4 py-2.5"
                style={{ background: 'rgba(20,12,46,0.92)', border: '1px solid rgba(255,255,255,0.14)', backdropFilter: 'blur(14px)', boxShadow: '0 18px 50px rgba(0,0,0,0.5)' }}
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#25d366]" />
                <span className="text-[12.5px] font-semibold text-white/85">Zelora atendiendo · 3 chats activos</span>
              </div>
            </Reveal>

            <div>
              <Reveal>
                <p className="mb-3 text-[13px] font-bold uppercase tracking-[0.16em]" style={{ color: VIOLET_LIGHT }}>
                  Mientras tanto, tú
                </p>
              </Reveal>
              <Reveal delay={0.08}>
                <h2 className="font-sans text-3xl font-bold leading-tight tracking-[-0.02em] text-white sm:text-[40px]">
                  A lo tuyo, sin el celular en la mano
                </h2>
              </Reveal>
              <Reveal delay={0.16}>
                <p className="mt-5 max-w-[46ch] text-[15.5px] leading-relaxed text-white/72">
                  Zelora suena a ti — le das ejemplos de cómo escribes y adopta tu
                  estilo. Y atiende donde tus clientes ya te escriben:
                </p>
              </Reveal>

              <div className="mt-6 flex max-w-[460px] flex-col">
                {CHANNELS.map((ch, i) => (
                  <Reveal key={ch.label} delay={0.22 + i * 0.07}>
                    <div className="flex items-center gap-3.5 border-b border-white/[0.08] py-3.5 last:border-0">
                      <ch.icon size={19} className="shrink-0" style={{ color: ch.iconColor }} />
                      <span className="text-[14.5px] text-white/85">{ch.label}</span>
                      {ch.badge && (
                        <span
                          className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold"
                          style={{ color: '#c4b5fd', background: 'rgba(124,58,237,0.18)', border: '1px solid rgba(167,139,250,0.3)' }}
                        >
                          {ch.badge}
                        </span>
                      )}
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ═══ Cierre ═══ */}
        <section id="v2-cierre" className="mx-auto max-w-6xl scroll-mt-8 px-5 pb-24 sm:px-8">
          <Reveal>
            <div
              className="grid overflow-hidden rounded-[32px] lg:grid-cols-[1.05fr_0.95fr]"
              style={{
                background: `linear-gradient(135deg, rgba(124,58,237,0.22), rgba(236,72,153,0.12)), rgba(255,255,255,0.03)`,
                border: '1px solid rgba(255,255,255,0.10)',
                backdropFilter: 'blur(12px)',
              }}
            >
              <div className="px-6 py-10 sm:px-10 sm:py-14 lg:px-14">
                <h2 className="font-sans max-w-lg text-3xl font-bold leading-tight tracking-[-0.02em] text-white sm:text-[42px]">
                  Duerme tranquilo. Zelora sigue vendiendo.
                </h2>
                <p className="mt-[18px] max-w-[44ch] text-[15.5px] leading-relaxed text-white/72">
                  Crea tu agente de ventas con IA, ponlo a prueba chateando con él
                  y automatiza tu ecommerce hoy mismo.
                </p>
                <form
                  className="mt-7 flex max-w-[480px] flex-wrap items-center gap-2.5"
                  onSubmit={(e) => e.preventDefault()}
                >
                  <input
                    type="email"
                    placeholder="tu@correo.com"
                    aria-label="Correo electrónico"
                    className="min-w-[200px] flex-1 rounded-full px-[18px] py-3.5 text-[14px] text-white outline-none transition-colors"
                    style={{ background: 'rgba(11,7,22,0.5)', border: '1px solid rgba(255,255,255,0.14)' }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = VIOLET_LIGHT)}
                    onBlur={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.14)')}
                  />
                  <Link
                    to="/signup"
                    className="zl-btn shrink-0 whitespace-nowrap rounded-full px-6 py-3.5 text-[14px] font-bold text-white transition-transform hover:scale-[1.04]"
                    style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}
                  >
                    Crear mi vendedor
                  </Link>
                </form>
                <p className="mt-[22px] text-[12.5px] text-white/45">
                  Sin tarjeta de crédito · Lo pruebas chateando en minutos
                </p>
              </div>

              <div className="relative min-h-[280px]">
                <img
                  src={ownerWin}
                  alt="Dueña de tienda celebrando una venta frente a su laptop"
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(to right, #1a1030, transparent 55%), linear-gradient(to top, rgba(11,7,22,0.35), transparent 40%)',
                  }}
                />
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
                  El vendedor de IA que cierra ventas por chat mientras no estás,
                  hecho para ecommerce en Colombia.
                </p>
              </div>

              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-white/35">Producto</p>
                <ul className="mt-4 space-y-3 text-[13.5px] font-medium text-white/55">
                  <li>
                    <a href="#v2-vende" className="transition-colors hover:text-white">
                      Cómo vende
                    </a>
                  </li>
                  <li>
                    <a href="#v2-control" className="transition-colors hover:text-white">
                      Control
                    </a>
                  </li>
                  <li>
                    <Link to="/signup" className="transition-colors hover:text-white">
                      Crear mi vendedor
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-white/35">Cuenta</p>
                <ul className="mt-4 space-y-3 text-[13.5px] font-medium">
                  <li>
                    <Link to="/login" className="text-white/55 transition-colors hover:text-white">
                      Iniciar sesión
                    </Link>
                  </li>
                  <li>
                    <Link to="/signup" style={{ color: VIOLET_LIGHT }} className="transition-colors hover:brightness-125">
                      Crear cuenta
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div
              className="mt-12 flex flex-col items-center justify-between gap-3 pt-6 text-[13px] text-white/45 sm:flex-row"
              style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
            >
              <p>© 2026 Zelora · Hecho para vender en LatAm</p>
              <p>Bogotá, Colombia</p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
