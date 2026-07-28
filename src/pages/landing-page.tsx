import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Link2,
  MessageCircleMore,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { ZeloraLogo } from '../components/brand/zelora-logo';
import { VIOLET, VIOLET_LIGHT, PINK, GRADIENT, GLASS, BRAND_FX_CSS } from '../components/brand/brand-styles';
import ownerCalm from '../assets/landing-owner-calm.webp';
import ownerWin from '../assets/landing-owner-win.webp';
import shotCatalog from '../assets/landing-catalog.webp';
import shotInbox from '../assets/landing-inbox-real.webp';
import shotAnalytics from '../assets/landing-analytics.webp';
import { LANDING_CONTENT, type ChatStep, type Lang, type LandingCopy, type PlanRow, type Skill } from './landing-page.content';

/* ─────────────────────────────────────────────────────────────
   Zelora landing — public "/" route. v4 ("la tienda que vende sola").
   The product = a shareable mini-store with an AI seller inside that
   talks like your brand, never invents and closes in COP. Instagram
   & WhatsApp are still coming; the bio link is the channel today.
   Signature: a dual-face phone (Tienda ⇄ Chat) that closes a sale,
   a kinetic headline, a superpowers marquee, an interactive
   robot→brand voice morph and a bento of AI capabilities.
   Bilingual (es/en) via LANDING_CONTENT — toggle lives in the nav.
   ───────────────────────────────────────────────────────────── */

const LANG_STORAGE_KEY = 'zelora_landing_lang';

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

function StoreFace({ phone }: { phone: LandingCopy['phone'] }) {
  const initials = phone.storeBrand.slice(0, 2).toUpperCase();
  return (
    <div className="flex h-[430px] flex-col">
      <div className="px-4 pb-3 pt-4" style={{ background: GRADIENT }}>
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-[13px] font-bold text-white">{initials}</div>
          <div>
            <p className="text-[13px] font-bold text-white">{phone.storeBrand}</p>
            <p className="text-[10.5px] text-white/75">{phone.storeCategory}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 rounded-full bg-black/20 px-3 py-1.5">
          <Link2 size={11} className="text-white/80" />
          <span className="truncate text-[10.5px] font-medium text-white/90">{phone.storeUrl}</span>
        </div>
      </div>
      <div className="grid flex-1 grid-cols-2 gap-2 p-3">
        {phone.tiles.map((t) => (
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
          <MessageCircleMore size={14} /> {phone.storeCta}
        </div>
      </div>
    </div>
  );
}

function ChatFace({ phone, active, onDone }: { phone: LandingCopy['phone']; active: boolean; onDone?: () => void }) {
  const reduced = useReducedMotion();
  const script = phone.heroScript;
  const [shown, setShown] = useState(reduced ? script.length : 0);
  const [typing, setTyping] = useState(false);
  const initials = phone.storeBrand.slice(0, 2).toUpperCase();

  useEffect(() => {
    if (reduced) { setShown(script.length); onDone?.(); return; }
    if (!active) return;
    setShown(0);
    setTyping(false);
    let cancelled = false;
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(() => { if (!cancelled) fn(); }, ms));
    let clock = 500;
    script.forEach((step, i) => {
      if (step.from === 'agent') { at(clock, () => setTyping(true)); clock += 1300; }
      at(clock, () => { setTyping(false); setShown(i + 1); });
      clock += step.from === 'system' ? 500 : 900;
    });
    at(clock + 200, () => onDone?.());
    return () => { cancelled = true; timers.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, active, onDone, script]);

  return (
    <div className="flex h-[430px] flex-col">
      <div className="flex items-center gap-2.5 border-b border-black/5 bg-white/90 px-4 py-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white" style={{ background: GRADIENT }}>{initials}</div>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold text-[#1f1a2e]">{phone.storeBrand}</p>
          <p className="flex items-center gap-1 text-[11px] text-[#6b6478]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#25d366]" /> {phone.chatOnline}
          </p>
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-end gap-2 px-3 py-3.5">
        {script.slice(0, shown).map((step, i) => (<ChatBubble key={i} step={step} />))}
        {typing && <TypingDots />}
      </div>
    </div>
  );
}

function PhoneShowcase({ phone }: { phone: LandingCopy['phone'] }) {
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
            {f === 'tienda' ? phone.tabStore : phone.tabChat}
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
              {face === 'tienda' ? <StoreFace phone={phone} /> : <ChatFace phone={phone} active={face === 'chat'} onDone={() => setChatDone(true)} />}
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
                <span className="block text-[13px] font-semibold text-white">{phone.closedTitle}</span>
                <span className="block text-[12px] text-white/55">{phone.closedSubtitle}</span>
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Superpowers marquee ───────────────────────────────────── */

function Marquee({ items }: { items: string[] }) {
  return (
    <div className="zl-marquee-wrap relative overflow-hidden border-y border-white/[0.07] py-4"
      style={{ maskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)' }}>
      <div className="zl-marquee zl-marquee-track">
        {[0, 1].map((dup) => (
          <div key={dup} className="flex shrink-0 items-center" aria-hidden={dup === 1}>
            {items.map((m, i) => (
              <span key={`${m}-${i}`} className="flex items-center gap-3 whitespace-nowrap px-6 text-[14px] font-semibold text-white/75">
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

/* ─── "El impacto" — 3 numbered result cards ────────────────── */

function ImpactSection({ copy }: { copy: LandingCopy['impact'] }) {
  return (
    <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
      <SectionHeading eyebrow={copy.eyebrow} title={copy.title} />
      <div className="mt-9 grid gap-5 sm:grid-cols-3">
        {copy.cards.map((card, i) => (
          <Reveal key={card.title} delay={i * 0.09}>
            <div className="relative flex h-full flex-col gap-3 rounded-[22px] p-6" style={GLASS}>
              <span aria-hidden className="font-sans text-[15px] font-black tracking-[-0.02em]" style={{ color: VIOLET_LIGHT }}>
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="font-sans text-[17px] font-extrabold text-white">{card.title}</h3>
              <p className="text-[13.5px] leading-relaxed text-white/62">{card.body}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ─── Mini-store: the link in your bio ──────────────────────── */

/** Instagram-style bio mock highlighting the store link. */
function IgBioMock({ copy }: { copy: LandingCopy['igBio'] }) {
  const initials = copy.name.slice(0, 2).toUpperCase();
  return (
    <div className="relative mx-auto w-full max-w-[320px]">
      <div aria-hidden className="absolute -inset-8 rounded-full opacity-55 blur-3xl"
        style={{ background: `radial-gradient(circle, ${PINK}33, ${VIOLET}22, transparent 70%)` }} />
      <div className="relative overflow-hidden rounded-[24px] border border-white/10 bg-[#0d0a17] p-5 shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full text-[18px] font-bold text-white"
            style={{ background: GRADIENT, boxShadow: '0 0 0 3px #0d0a17, 0 0 0 5px rgba(167,139,250,0.5)' }}>{initials}</div>
          <div className="flex flex-1 justify-around text-center">
            {([['1.2k', copy.statLabels[0]], ['48k', copy.statLabels[1]], ['312', copy.statLabels[2]]] as const).map(([n, l]) => (
              <div key={l}><p className="text-[15px] font-bold text-white">{n}</p><p className="text-[10.5px] text-white/50">{l}</p></div>
            ))}
          </div>
        </div>
        <p className="mt-3 text-[13px] font-bold text-white">{copy.name} <span className="font-normal text-white/60">· {copy.handle}</span></p>
        <p className="text-[12px] leading-relaxed text-white/60">{copy.bioLine}</p>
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
          <ArrowRight size={12} style={{ color: VIOLET_LIGHT }} /> {copy.linkHint}
        </p>
      </div>
    </div>
  );
}

function MiniStoreSection({ copy, igBio }: { copy: LandingCopy['miniStore']; igBio: LandingCopy['igBio'] }) {
  return (
    <section id="tienda" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24">
      <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div>
          <SectionHeading eyebrow={copy.eyebrow} title={copy.title} lead={copy.lead} center={false} />
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {copy.features.map((f, i) => (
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
        <Reveal delay={0.1}><IgBioMock copy={igBio} /></Reveal>
      </div>
    </section>
  );
}

/* ─── "Watch it sell" skill switcher ────────────────────────── */

const TYPING_MS = 850;
const STEP_GAP_MS = 620;

function SkillShowcase({ skills, replayLabel }: { skills: Skill[]; replayLabel: string }) {
  const [active, setActive] = useState(0);
  const [played, setPlayed] = useState(0);
  const [typing, setTyping] = useState(false);
  const reduced = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const inView = useInView(panelRef, { once: true, amount: 0.35 });
  const timers = useRef<number[]>([]);
  const skill = skills[active];

  const play = (idx: number) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const steps = skills[idx].chat;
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
        {skills.map((s, i) => {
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
            <RotateCcw size={14} /> {replayLabel}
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

function VoiceMorph({ copy }: { copy: LandingCopy['voice'] }) {
  const reduced = useReducedMotion();
  const [brand, setBrand] = useState(true);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (reduced || touched) return;
    const t = window.setInterval(() => setBrand((b) => !b), 3600);
    return () => window.clearInterval(t);
  }, [reduced, touched]);

  const steps = brand ? copy.brandChat : copy.robotChat;

  return (
    <div className="rounded-[28px] p-6 sm:p-8" style={GLASS}>
      {/* switch */}
      <div className="mx-auto flex w-max items-center gap-1 rounded-full p-1" style={{ background: 'rgba(11,7,22,0.5)', border: '1px solid rgba(255,255,255,0.12)' }}>
        {([['robot', copy.toggleRobot], ['brand', copy.toggleBrand]] as const).map(([key, label]) => {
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
        {copy.chips.map((c) => (
          <span key={c} className="rounded-full px-3 py-1.5 text-[12px] font-semibold transition-opacity"
            style={{ color: brand ? '#c4b5fd' : 'rgba(255,255,255,0.35)', background: brand ? 'rgba(124,58,237,0.18)' : 'rgba(255,255,255,0.04)', border: `1px solid ${brand ? 'rgba(167,139,250,0.3)' : 'rgba(255,255,255,0.08)'}` }}>
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}

function VoiceSection({ copy }: { copy: LandingCopy['voice'] }) {
  return (
    <section id="voz" className="mx-auto max-w-5xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24">
      <SectionHeading eyebrow={copy.eyebrow}
        title={<>{copy.titleA} <span style={{ background: `linear-gradient(135deg, ${VIOLET_LIGHT}, ${PINK})`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{copy.titleB}</span></>}
        lead={copy.lead} />
      <div className="mt-9"><VoiceMorph copy={copy} /></div>
      <p className="mt-5 text-center text-[12.5px] text-white/45">
        {copy.disclaimer}
      </p>
    </section>
  );
}

/* ─── Superpowers bento ─────────────────────────────────────── */

function AIFeaturesSection({ copy }: { copy: LandingCopy['ai'] }) {
  const [active, setActive] = useState(0);
  const category = copy.categories[active];
  const hasBig = category.features.some((f) => f.big);
  const colsClass = hasBig
    ? 'sm:grid-cols-2 lg:grid-cols-3'
    : category.features.length === 4
      ? 'sm:grid-cols-2 lg:grid-cols-4'
      : 'sm:grid-cols-2 lg:grid-cols-3';

  return (
    <section id="ia" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24">
      <SectionHeading eyebrow={copy.eyebrow} title={copy.title} lead={copy.lead} center={false} />
      <div className="mt-9 flex flex-wrap gap-2">
        {copy.categories.map((c, i) => (
          <button key={c.id} onClick={() => setActive(i)}
            className="rounded-full px-5 py-2.5 text-[13px] font-bold transition-all"
            style={i === active
              ? { background: GRADIENT, color: '#fff', boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }
              : { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.10)', color: 'rgba(255,255,255,0.65)' }}>
            {c.label}
          </button>
        ))}
      </div>
      <div className={`mt-6 grid grid-cols-1 gap-4 ${colsClass}`}>
        {category.features.map((f) => (
          <Reveal key={`${category.id}-${f.title}`} className={f.big ? 'sm:col-span-2 lg:col-span-2' : undefined}>
            <div className="zl-card relative flex h-full flex-col gap-2.5 overflow-hidden rounded-[22px] p-6"
              style={f.big
                ? { background: `linear-gradient(150deg, rgba(124,58,237,0.28), rgba(236,72,153,0.14)), rgba(255,255,255,0.03)`, border: '1px solid rgba(167,139,250,0.28)', backdropFilter: 'blur(12px)' }
                : GLASS}>
              {!f.big && <span aria-hidden className="absolute inset-x-0 top-0 h-[3px]" style={{ background: GRADIENT, opacity: 0.35 }} />}
              <span className="flex h-11 w-11 items-center justify-center rounded-xl"
                style={{ background: 'rgba(124,58,237,0.16)', border: '1px solid rgba(167,139,250,0.28)' }}>
                <f.icon size={20} style={{ color: VIOLET_LIGHT }} />
              </span>
              <h3 className={`font-sans font-extrabold text-white ${f.big ? 'text-[22px]' : 'text-[16px]'}`}>{f.title}</h3>
              <p className={`leading-relaxed text-white/62 ${f.big ? 'text-[15px]' : 'text-[13.5px]'}`}>{f.body}</p>
              {f.big && (
                <div className="mt-auto flex flex-col gap-2 rounded-2xl bg-[#efe9e2] p-3">
                  {copy.bigCardChat.map((step, i2) => (<ChatBubble key={i2} step={step} animate={false} />))}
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

function HowItWorksSection({ copy }: { copy: LandingCopy['howItWorks'] }) {
  return (
    <section id="empezar" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24">
      <SectionHeading eyebrow={copy.eyebrow} title={copy.title} center={false} />
      <div className="mt-9 grid gap-5 sm:grid-cols-3">
        {copy.steps.map((s, i) => (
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

const fmtCop = (n: number, lang: Lang) => n.toLocaleString(lang === 'en' ? 'en-US' : 'es-CO');

function PlanCard({ plan, cycle, copy, lang }: { plan: PlanRow; cycle: 'mensual' | 'anual'; copy: LandingCopy['pricing']; lang: Lang }) {
  const annualMonthly = Math.round(plan.annual / 12);
  const metrics: [string, string][] = [
    [copy.metricLabels[0], `${plan.conv}${copy.convSuffix}`],
    [copy.metricLabels[1], plan.seats],
    [copy.metricLabels[2], plan.products],
    [copy.metricLabels[3], `${plan.overage}${copy.overageSuffix}`],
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
          {copy.popularBadge}
        </span>
      )}
      <p className="text-[12px] font-bold uppercase tracking-[0.1em]" style={{ color: VIOLET_LIGHT }}>{plan.name}</p>
      <p className="mt-1.5 min-h-[38px] text-[13px] leading-snug text-white/55">{plan.who}</p>

      <div className="mt-3">
        {cycle === 'mensual' ? (
          <>
            <p className="font-sans text-[32px] font-extrabold tracking-[-0.02em] text-white">
              ${fmtCop(plan.monthly, lang)} <span className="text-[14px] font-semibold text-white/50">{copy.perMonth}</span>
            </p>
            <p className="mt-1 text-[12px] text-white/45">{copy.copSuffix}</p>
          </>
        ) : (
          <>
            <p className="font-sans text-[32px] font-extrabold tracking-[-0.02em] text-white">
              ${fmtCop(plan.annual, lang)} <span className="text-[14px] font-semibold text-white/50">{copy.perYear}</span>
            </p>
            <p className="mt-1 text-[12px]" style={{ color: VIOLET_LIGHT }}>{copy.annualSavings(`$${fmtCop(annualMonthly, lang)}`)}</p>
          </>
        )}
      </div>

      <Link
        to="/signup"
        className={`zl-btn mt-5 rounded-full py-3 text-center text-[14px] font-bold transition-transform hover:scale-[1.03] ${plan.popular ? 'text-white' : 'text-white/85'}`}
        style={plan.popular ? { background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' } : { background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.14)' }}
      >
        {copy.ctaButton}
      </Link>
      <p className="mt-2 text-center text-[11.5px] text-white/40">{copy.trialNote}</p>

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

function PricingSection({ copy, lang }: { copy: LandingCopy['pricing']; lang: Lang }) {
  const [cycle, setCycle] = useState<'mensual' | 'anual'>('mensual');
  return (
    <section id="precios" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24">
      <SectionHeading
        eyebrow={copy.eyebrow}
        title={copy.title}
        lead={copy.lead} />

      <div className="mt-8 flex justify-center">
        <div className="flex items-center gap-1 rounded-full p-1" style={GLASS}>
          {(['mensual', 'anual'] as const).map((c) => (
            <button key={c} onClick={() => setCycle(c)}
              className="flex items-center gap-1.5 rounded-full px-5 py-2 text-[13px] font-bold capitalize transition-all"
              style={cycle === c ? { background: GRADIENT, color: '#fff' } : { color: 'rgba(255,255,255,0.6)' }}>
              {c === 'mensual' ? copy.cycleMonthly : copy.cycleAnnual}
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

      <p className="mt-4 text-center text-[12.5px] text-white/45">{copy.pricesNote}</p>

      <div className="mt-10 grid items-stretch gap-5 lg:grid-cols-3">
        {copy.plans.map((p, i) => (
          <Reveal key={p.id} delay={i * 0.08}>
            <PlanCard plan={p} cycle={cycle} copy={copy} lang={lang} />
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.1}>
        <div className="mx-auto mt-8 flex max-w-2xl items-start gap-3 rounded-2xl px-5 py-4" style={GLASS}>
          <span className="mt-0.5 shrink-0"><CheckCircle2 size={18} style={{ color: VIOLET_LIGHT }} /></span>
          <p className="text-[13.5px] leading-relaxed text-white/65">
            <span className="font-semibold text-white">{copy.overageTitle}</span> {copy.overageBody}
          </p>
        </div>
      </Reveal>
    </section>
  );
}

/* ─── FAQ ────────────────────────────────────────────────────── */

function FaqSection({ copy }: { copy: LandingCopy['faq'] }) {
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24">
      <SectionHeading eyebrow={copy.eyebrow} title={copy.title} />
      <div className="mt-9 flex flex-col gap-3">
        {copy.items.map((f, i) => (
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

function KineticHeadline({ verbs }: { verbs: string[] }) {
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const t = window.setInterval(() => setI((x) => (x + 1) % verbs.length), 2800);
    return () => window.clearInterval(t);
  }, [reduced, verbs.length]);
  const gradStyle = { background: `linear-gradient(135deg, ${VIOLET_LIGHT}, ${PINK})`, WebkitBackgroundClip: 'text' as const, backgroundClip: 'text' as const, color: 'transparent' };
  const longest = verbs.reduce((a, b) => (b.length > a.length ? b : a), verbs[0] || '');
  // A relative box sized by an invisible copy of the longest phrase, so the
  // rotating word never wraps and never shifts the layout below (zero CLS).
  return (
    <span className="relative block">
      <span aria-hidden className="invisible whitespace-nowrap">{longest}</span>
      <span className="sr-only">{verbs[0]}</span>
      <AnimatePresence mode="wait">
        <motion.span key={i} aria-hidden
          initial={reduced ? false : { opacity: 0, y: 18, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={reduced ? undefined : { opacity: 0, y: -18, filter: 'blur(6px)' }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 whitespace-nowrap"
          style={gradStyle}>
          {verbs[i] || verbs[0]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** The bio link, copyable — a small delightful moment. */
function BioLinkPill({ copy }: { copy: LandingCopy['bioLink'] }) {
  const [copied, setCopied] = useState(false);
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(copy.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch { /* clipboard unavailable — no-op */ }
  };
  return (
    <motion.div variants={heroItem} className="mt-7">
      <button type="button" onClick={copyLink} aria-label={copy.ariaLabel}
        className="flex w-max max-w-full items-center gap-2.5 rounded-full py-2 pl-3.5 pr-2 transition-transform hover:scale-[1.02]" style={GLASS}>
        <Link2 size={15} style={{ color: VIOLET_LIGHT }} />
        <span className="truncate text-[13px] font-semibold text-white/85">{copy.url}</span>
        <span className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-white" style={{ background: 'rgba(124,58,237,0.35)' }}>
          {copied ? (<><Check size={11} strokeWidth={3} /> {copy.copiedLabel}</>) : (<><Copy size={11} /> {copy.defaultLabel}</>)}
        </span>
      </button>
    </motion.div>
  );
}

/* ─── Content data (language-invariant assets) ──────────────── */

const CONTROL_IMAGES = [shotCatalog, shotInbox, shotAnalytics];

/* ─── Language toggle ───────────────────────────────────────── */

const LANG_FLAGS: Record<Lang, string> = { es: '🇪🇸', en: '🇬🇧' };

function LangToggle({ lang, onChange, ariaLabel }: { lang: Lang; onChange: (l: Lang) => void; ariaLabel: string }) {
  return (
    <div role="group" aria-label={ariaLabel} className="flex items-center gap-0.5 rounded-full p-1" style={GLASS}>
      {(['es', 'en'] as const).map((l) => (
        <button key={l} onClick={() => onChange(l)}
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-bold uppercase tracking-[0.04em] transition-all ${lang === l ? '' : 'opacity-55 grayscale hover:opacity-80'}`}
          style={lang === l ? { background: GRADIENT, color: '#fff' } : { color: 'rgba(255,255,255,0.55)' }}>
          <span aria-hidden className="text-[14px] leading-none">{LANG_FLAGS[l]}</span>
          {l}
        </button>
      ))}
    </div>
  );
}

/* ─── Page ──────────────────────────────────────────────────── */

function detectInitialLang(): Lang {
  if (typeof window === 'undefined') return 'es';
  const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
  return stored === 'en' || stored === 'es' ? stored : 'es';
}

export default function LandingPage() {
  const [lang, setLang] = useState<Lang>(detectInitialLang);
  const copy = LANDING_CONTENT[lang];

  function changeLang(next: Lang) {
    setLang(next);
    try { window.localStorage.setItem(LANG_STORAGE_KEY, next); } catch { /* storage unavailable — no-op */ }
  }

  useEffect(() => {
    const prev = document.title;
    document.title = copy.documentTitle;
    return () => { document.title = prev; };
  }, [copy.documentTitle]);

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
          <a href="#tienda" className="hidden text-[13.5px] font-semibold text-white/70 transition-colors hover:text-white sm:inline">{copy.nav.store}</a>
          <a href="#vende" className="hidden text-[13.5px] font-semibold text-white/70 transition-colors hover:text-white sm:inline">{copy.nav.sells}</a>
          <a href="#ia" className="hidden text-[13.5px] font-semibold text-white/70 transition-colors hover:text-white sm:inline">{copy.nav.ai}</a>
          <a href="#precios" className="hidden text-[13.5px] font-semibold text-white/70 transition-colors hover:text-white sm:inline">{copy.nav.pricing}</a>
          <Link to="/login" className="hidden text-[13.5px] font-semibold text-white/70 transition-colors hover:text-white sm:inline">{copy.nav.login}</Link>
          <LangToggle lang={lang} onChange={changeLang} ariaLabel={copy.langToggleAriaLabel} />
          <Link to="/signup" className="rounded-full px-[18px] py-2.5 text-[13.5px] font-bold text-white transition-transform hover:scale-[1.04]"
            style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}>{copy.nav.cta}</Link>
        </nav>

        {/* ═══ Hero ═══ */}
        <header className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-12 pt-12 sm:px-8 sm:pt-16 sm:pb-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
          <div>
            <motion.div key={lang} variants={heroStagger} initial="hidden" animate="show">
              <motion.h1 variants={heroItem} className="font-sans text-[42px] font-bold leading-[1.05] tracking-[-0.025em] text-white sm:text-[58px] lg:text-[64px]">
                <span className="block">{copy.hero.prefix}</span>
                <KineticHeadline verbs={copy.hero.verbs} />
              </motion.h1>

              <motion.p variants={heroItem} className="mt-7 max-w-[46ch] text-[16px] leading-relaxed text-white/72 sm:text-[17.5px]">
                {copy.hero.paragraph}
              </motion.p>

              {/* live bio link */}
              <BioLinkPill copy={copy.bioLink} />

              <motion.div variants={heroItem} className="mt-[26px] flex flex-wrap items-center gap-3">
                <Link to="/signup" className="zl-btn inline-flex items-center gap-2 rounded-full px-[26px] py-3.5 text-[14.5px] font-bold text-white transition-transform hover:scale-[1.04]"
                  style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}>{copy.hero.ctaPrimary}</Link>
                <a href="#vende" className="inline-flex items-center gap-2 rounded-full px-[22px] py-3.5 text-[14.5px] font-semibold text-white/80 transition-colors hover:bg-white/[0.09] hover:text-white" style={GLASS}>{copy.hero.ctaSecondary}</a>
              </motion.div>

              <motion.ul variants={heroItem} className="mt-8 flex flex-wrap gap-x-5 gap-y-2.5">
                {copy.hero.traits.map((item) => (
                  <li key={item} className="flex items-center gap-2 text-[13px] text-white/55">
                    <CheckCircle2 size={15} style={{ color: VIOLET_LIGHT }} /> {item}
                  </li>
                ))}
              </motion.ul>
            </motion.div>
          </div>

          <PhoneShowcase key={lang} phone={copy.phone} />
        </header>

        {/* ═══ El impacto ═══ */}
        <ImpactSection copy={copy.impact} />

        {/* ═══ Superpowers marquee ═══ */}
        <Marquee items={copy.marquee} />

        {/* ═══ Tu mini-tienda ═══ */}
        <MiniStoreSection copy={copy.miniStore} igBio={copy.igBio} />

        {/* ═══ Cómo vende ═══ */}
        <section id="vende" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24">
          <SectionHeading eyebrow={copy.sells.eyebrow} title={copy.sells.title} lead={copy.sells.lead} center={false} />
          <SkillShowcase key={lang} skills={copy.sells.skills} replayLabel={copy.sells.replay} />
        </section>

        {/* ═══ Suena a ti ═══ */}
        <VoiceSection copy={copy.voice} />

        {/* ═══ Superpoderes de IA ═══ */}
        <AIFeaturesSection copy={copy.ai} />

        {/* ═══ Tú tienes el control ═══ */}
        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
          <SectionHeading eyebrow={copy.control.eyebrow} title={copy.control.title} center={false} />
          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {copy.control.cards.map((card, i) => (
              <Reveal key={card.title} delay={i * 0.09}>
                <div className="zl-card flex h-full flex-col overflow-hidden rounded-[26px]" style={GLASS}>
                  <ShotFrame src={CONTROL_IMAGES[i]} alt={card.alt} />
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
                <img src={ownerCalm} alt={copy.control.ownerCalmAlt} loading="lazy" className="h-[340px] w-full object-cover sm:h-[420px]" />
                <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(11,7,22,0.55), transparent 45%)' }} />
              </div>
              <div className="absolute bottom-[18px] left-[18px] flex items-center gap-2.5 rounded-2xl px-4 py-2.5"
                style={{ background: 'rgba(20,12,46,0.92)', border: '1px solid rgba(255,255,255,0.14)', backdropFilter: 'blur(14px)', boxShadow: '0 18px 50px rgba(0,0,0,0.5)' }}>
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#25d366]" />
                <span className="text-[12.5px] font-semibold text-white/85">{copy.control.calloutBadge}</span>
              </div>
            </Reveal>

            <div>
              <Reveal><p className="mb-3 text-[13px] font-bold uppercase tracking-[0.16em]" style={{ color: VIOLET_LIGHT }}>{copy.meanwhile.eyebrow}</p></Reveal>
              <Reveal delay={0.08}><h2 className="font-sans text-3xl font-bold leading-tight tracking-[-0.02em] text-white sm:text-[40px]">{copy.meanwhile.title}</h2></Reveal>
              <Reveal delay={0.16}><p className="mt-5 max-w-[46ch] text-[15.5px] leading-relaxed text-white/72">
                {copy.meanwhile.lead}
              </p></Reveal>
              <div className="mt-6 flex max-w-[460px] flex-col">
                {copy.meanwhile.channels.map((ch, i) => (
                  <Reveal key={ch.label} delay={0.22 + i * 0.07}>
                    <div className="flex items-center gap-3.5 border-b border-white/[0.08] py-3.5 last:border-0">
                      <ch.icon size={19} className="shrink-0" style={{ color: ch.iconColor }} />
                      <span className="text-[14.5px] text-white/85">{ch.label}</span>
                      <span className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold"
                        style={ch.badge === 'Disponible' || ch.badge === 'Available'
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
        <HowItWorksSection copy={copy.howItWorks} />

        {/* ═══ Precios ═══ */}
        <PricingSection copy={copy.pricing} lang={lang} />

        {/* ═══ FAQ ═══ */}
        <FaqSection copy={copy.faq} />

        {/* ═══ Cierre ═══ */}
        <section id="cierre" className="mx-auto max-w-6xl scroll-mt-8 px-5 pb-24 sm:px-8">
          <Reveal>
            <div className="grid overflow-hidden rounded-[32px] lg:grid-cols-[1.05fr_0.95fr]"
              style={{ background: `linear-gradient(135deg, rgba(124,58,237,0.22), rgba(236,72,153,0.12)), rgba(255,255,255,0.03)`, border: '1px solid rgba(255,255,255,0.10)', backdropFilter: 'blur(12px)' }}>
              <div className="px-6 py-10 sm:px-10 sm:py-14 lg:px-14">
                <h2 className="font-sans max-w-lg text-3xl font-bold leading-tight tracking-[-0.02em] text-white sm:text-[42px]">{copy.closing.title}</h2>
                <p className="mt-[18px] max-w-[44ch] text-[15.5px] leading-relaxed text-white/72">
                  {copy.closing.body}
                </p>
                <form className="mt-7 flex max-w-[480px] flex-wrap items-center gap-2.5" onSubmit={(e) => e.preventDefault()}>
                  <input type="email" placeholder={copy.closing.emailPlaceholder} aria-label={copy.closing.emailAriaLabel}
                    className="min-w-[200px] flex-1 rounded-full px-[18px] py-3.5 text-[14px] text-white outline-none transition-colors"
                    style={{ background: 'rgba(11,7,22,0.5)', border: '1px solid rgba(255,255,255,0.14)' }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = VIOLET_LIGHT)}
                    onBlur={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.14)')} />
                  <Link to="/signup" className="zl-btn shrink-0 whitespace-nowrap rounded-full px-6 py-3.5 text-[14px] font-bold text-white transition-transform hover:scale-[1.04]"
                    style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}>{copy.closing.cta}</Link>
                </form>
                <p className="mt-[22px] text-[12.5px] text-white/45">{copy.closing.note}</p>
              </div>
              <div className="relative min-h-[280px]">
                <img src={ownerWin} alt={copy.closing.ownerWinAlt} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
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
                  {copy.footer.tagline}
                </p>
              </div>
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-white/35">{copy.footer.productHeading}</p>
                <ul className="mt-4 space-y-3 text-[13.5px] font-medium text-white/55">
                  <li><a href="#tienda" className="transition-colors hover:text-white">{copy.footer.productLinks[0]}</a></li>
                  <li><a href="#vende" className="transition-colors hover:text-white">{copy.footer.productLinks[1]}</a></li>
                  <li><a href="#ia" className="transition-colors hover:text-white">{copy.footer.productLinks[2]}</a></li>
                  <li><a href="#precios" className="transition-colors hover:text-white">{copy.footer.productLinks[3]}</a></li>
                  <li><Link to="/signup" className="transition-colors hover:text-white">{copy.footer.productLinks[4]}</Link></li>
                </ul>
              </div>
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-white/35">{copy.footer.accountHeading}</p>
                <ul className="mt-4 space-y-3 text-[13.5px] font-medium">
                  <li><Link to="/login" className="text-white/55 transition-colors hover:text-white">{copy.footer.login}</Link></li>
                  <li><Link to="/signup" style={{ color: VIOLET_LIGHT }} className="transition-colors hover:brightness-125">{copy.footer.signup}</Link></li>
                </ul>
              </div>
            </div>
            <div className="mt-12 flex flex-col items-center justify-between gap-3 pt-6 text-[13px] text-white/45 sm:flex-row" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <p>{copy.footer.copyright}</p>
              <p>{copy.footer.location}</p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
