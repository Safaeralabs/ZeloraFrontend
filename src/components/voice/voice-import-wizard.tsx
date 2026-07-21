import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, FileText, Loader2, Lock, MessageCircle, Send, ShieldCheck, Sparkles, Upload, X } from 'lucide-react';

import { api } from '../../services/api';
import type { VoiceImportPreviewResult } from '../../services/api';

/**
 * VoiceImportWizard — "Entrena con tus chats".
 *
 * Dos caminos hacia la misma voice_card:
 *   1. Subir chats reales: WhatsApp (.txt), Instagram/Messenger (.html/.zip)
 *      o pegar una conversación. La señal de mayor fidelidad.
 *   2. Mini-entrevista: el sistema juega de cliente (guion de 7 preguntas,
 *      personalizado con el producto estrella) y el dueño contesta en un chat
 *      — para marcas sin chats exportables. Se serializa como conversación
 *      ("Cliente:/Marca:") y entra por el MISMO pipeline preview→apply.
 *
 * Los chats se analizan en memoria en el backend y se descartan: solo se
 * guarda el estilo compilado (voice_card + ejemplos sin datos personales).
 *
 * Se monta en onboarding paso 2 (variant="dark") y base de conocimiento
 * (variant="light").
 */

type Variant = 'dark' | 'light';
type Phase = 'input' | 'preview' | 'done';
type Mode = 'upload' | 'interview';

interface ProductHint {
  name?: string;
  price?: string;
}

interface Props {
  variant?: Variant;
  onApplied?: () => void;
  productHint?: ProductHint;
}

interface TranscriptItem {
  role: 'customer' | 'owner';
  text: string;
}

const ACCEPT = '.txt,.html,.htm,.zip';
const INTERVIEW_BRAND = 'Marca';
const INTERVIEW_MIN_ANSWERS = 6;

function interviewScript(productHint?: ProductHint): string[] {
  const product = productHint?.name?.trim() || 'tu producto más vendido';
  return [
    'Holaa, buenas! ¿Qué venden? 😊',
    `¿Y cuánto vale ${product}?`,
    'Uy, ¿me haces descuento? Es que está caro 🥲',
    'Es para un regalo… ¿qué me recomiendas?',
    '¿Hacen envíos? ¿Cuánto se demora en llegar?',
    'Dale, lo quiero 🙌 ¿Cómo hago para pedirlo?',
    'Última pregunta: ¿por qué comprarles a ustedes y no a otra tienda?',
  ];
}

function tokens(variant: Variant) {
  const dark = variant === 'dark';
  return {
    text: dark ? 'text-white' : 'text-ink-900',
    subtext: dark ? 'text-white/55' : 'text-ink-500',
    faint: dark ? 'text-white/40' : 'text-ink-400',
    panel: dark
      ? 'border border-white/10 bg-white/5'
      : 'border border-[rgba(17,17,16,0.08)] bg-white/70',
    chip: dark
      ? 'border border-violet-400/40 bg-violet-500/15 text-white/85'
      : 'border border-brand-200 bg-brand-50 text-ink-800',
    input: dark
      ? 'border border-white/10 bg-white/5 text-white placeholder:text-white/30'
      : 'border border-[rgba(17,17,16,0.10)] bg-white text-ink-900 placeholder:text-ink-300',
    bubble: dark ? 'bg-violet-500/20 text-white/90' : 'bg-brand-50 text-ink-800',
    customerBubble: dark ? 'bg-white/10 text-white/85' : 'bg-[rgba(17,17,16,0.05)] text-ink-700',
    primaryBtn: dark
      ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white hover:opacity-95'
      : 'bg-ink-900 text-white hover:bg-ink-800',
    ghostBtn: dark
      ? 'border border-white/10 bg-white/5 text-white/70 hover:bg-white/10'
      : 'border border-[rgba(17,17,16,0.10)] bg-white/70 text-ink-600 hover:bg-white',
    tabActive: dark
      ? 'border border-violet-400/50 bg-violet-500/20 text-white'
      : 'border border-ink-900 bg-ink-900 text-white',
    tabIdle: dark
      ? 'border border-white/10 bg-white/5 text-white/60 hover:bg-white/10'
      : 'border border-[rgba(17,17,16,0.10)] bg-white/70 text-ink-500 hover:bg-white',
  };
}

export function VoiceImportWizard({ variant = 'dark', onApplied, productHint }: Props) {
  const t = useMemo(() => tokens(variant), [variant]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [phase, setPhase] = useState<Phase>('input');
  const [mode, setMode] = useState<Mode>('upload');
  const [files, setFiles] = useState<File[]>([]);
  const [pastedText, setPastedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<VoiceImportPreviewResult | null>(null);
  const [brandName, setBrandName] = useState('');
  const [applyResult, setApplyResult] = useState<{ manualLocked: boolean; seeded: number } | null>(null);

  // interview state
  const script = useMemo(() => interviewScript(productHint), [productHint]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptItem[]>([]);
  const [draft, setDraft] = useState('');
  const [fromInterview, setFromInterview] = useState(false);

  const hasInput = files.length > 0 || pastedText.trim().length > 0;
  const cardEmpty = !preview || !preview.voice_card || Object.keys(preview.voice_card).length === 0;
  const ownerAnswers = transcript.filter((item) => item.role === 'owner').length;
  const answeredCurrent = transcript.length > 0 && transcript[transcript.length - 1].role === 'owner';
  const onLastQuestion = questionIndex >= script.length - 1;

  useEffect(() => {
    if (mode === 'interview' && transcript.length === 0) {
      setTranscript([{ role: 'customer', text: script[0] }]);
      setQuestionIndex(0);
    }
  }, [mode, transcript.length, script]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [transcript.length]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const incoming = Array.from(list);
    setFiles((prev) => {
      const seen = new Set(prev.map((f) => `${f.name}:${f.size}`));
      return [...prev, ...incoming.filter((f) => !seen.has(`${f.name}:${f.size}`))].slice(0, 30);
    });
    setError('');
  }

  async function runPreview(options?: { brand?: string; pastedOverride?: string; minMessages?: number; interview?: boolean }) {
    setLoading(true);
    setError('');
    try {
      const result = await api.previewVoiceImport({
        files: options?.pastedOverride !== undefined ? [] : files,
        pastedText: options?.pastedOverride ?? pastedText,
        brandName: options?.brand ?? brandName,
        minMessages: options?.minMessages,
      });
      setPreview(result);
      setBrandName(result.brand || '');
      setFromInterview(Boolean(options?.interview));
      setPhase('preview');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos analizar los chats. Intenta con otros archivos.');
    } finally {
      setLoading(false);
    }
  }

  function sendAnswer() {
    const text = draft.trim();
    if (!text) return;
    setTranscript((prev) => [...prev, { role: 'owner', text }]);
    setDraft('');
  }

  function nextQuestion() {
    if (onLastQuestion || !answeredCurrent) return;
    const next = questionIndex + 1;
    setQuestionIndex(next);
    setTranscript((prev) => [...prev, { role: 'customer', text: script[next] }]);
  }

  function finishInterview() {
    const pasted = transcript
      .map((item) => `${item.role === 'customer' ? 'Cliente' : INTERVIEW_BRAND}: ${item.text.replace(/\s+/g, ' ').trim()}`)
      .join('\n');
    void runPreview({ pastedOverride: pasted, brand: INTERVIEW_BRAND, minMessages: 6, interview: true });
  }

  async function applyVoice() {
    if (!preview || cardEmpty) return;
    setApplying(true);
    setError('');
    try {
      const result = await api.applyVoiceImport({
        voice_card: preview.voice_card,
        voice_examples: preview.voice_examples,
        exchanges: preview.exchanges,
      });
      setApplyResult({ manualLocked: result.manual_locked, seeded: result.exchanges_seeded });
      setPhase('done');
      if (result.applied) onApplied?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar la voz. Intenta de nuevo.');
    } finally {
      setApplying(false);
    }
  }

  function reset() {
    setPhase('input');
    setPreview(null);
    setApplyResult(null);
    setError('');
    setFromInterview(false);
    setTranscript([]);
    setQuestionIndex(0);
    setDraft('');
  }

  // ── phase: done ─────────────────────────────────────────────────────────────
  if (phase === 'done' && applyResult) {
    return (
      <div className={`rounded-2xl p-4 ${t.panel}`}>
        {applyResult.manualLocked ? (
          <div className={`flex items-start gap-2.5 text-sm ${t.text}`}>
            <Lock size={18} className="mt-0.5 shrink-0 text-amber-500" />
            <div>
              <p className="font-semibold">Tu voz está protegida como manual</p>
              <p className={`mt-1 text-xs ${t.subtext}`}>
                Editaste la voz a mano, así que no la sobreescribimos.
                {applyResult.seeded > 0 && ` Igual guardamos ${applyResult.seeded} ejemplos reales para el agente.`}
              </p>
            </div>
          </div>
        ) : (
          <div className={`flex items-start gap-2.5 text-sm ${t.text}`}>
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-500" />
            <div>
              <p className="font-semibold">Listo — tu agente ya habla como tu marca</p>
              <p className={`mt-1 text-xs ${t.subtext}`}>
                Aplicamos tu estilo de escritura{applyResult.seeded > 0 ? ` y ${applyResult.seeded} ejemplos de conversaciones reales` : ''}.
                Pruébalo en el chat: vas a notar la diferencia.
              </p>
            </div>
          </div>
        )}
        <button onClick={reset} className={`mt-3 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${t.ghostBtn}`}>
          Importar más chats
        </button>
      </div>
    );
  }

  // ── phase: preview ──────────────────────────────────────────────────────────
  if (phase === 'preview' && preview) {
    const card = preview.voice_card || {};
    const chips: string[] = [];
    if (card.message_rhythm === 'bursts') chips.push('Mensajes cortos, en ráfagas');
    if (card.typical_message_words) chips.push(`~${card.typical_message_words} palabras por mensaje`);
    if (card.price_style) chips.push(`Precios ${card.price_style.replace(/\s*\(.*\)$/, '')}`);
    if ((card.emoji_palette || []).length > 0) chips.push(`Emojis: ${(card.emoji_palette || []).slice(0, 4).join(' ')}`);
    if (card.emoji_frequency === 'none') chips.push('Sin emojis');
    if ((card.signature_phrases || []).length > 0) chips.push(`"${(card.signature_phrases || []).slice(0, 3).join('" · "')}"`);
    if (card.greeting_style) chips.push(`Saluda: ${card.greeting_style}`);

    return (
      <div className={`rounded-2xl p-4 ${t.panel}`}>
        <div className="flex items-center justify-between gap-2">
          <p className={`text-sm font-semibold ${t.text}`}>Así detectamos tu voz</p>
          <span className={`text-[11px] ${t.faint}`}>
            {fromInterview
              ? `${preview.stats.brand_messages || 0} respuestas tuyas`
              : `${preview.stats.conversations || 0} chats · ${preview.stats.brand_messages || 0} mensajes tuyos`}
          </span>
        </div>

        {!fromInterview && preview.participants.length > 1 && (
          <div className="mt-3">
            <label className={`mb-1 block text-xs font-semibold ${t.subtext}`}>¿Cuál de estos nombres eres tú?</label>
            <div className="flex flex-wrap gap-1.5">
              {preview.participants.slice(0, 6).map((participant) => (
                <button
                  key={participant.name}
                  onClick={() => { setBrandName(participant.name); void runPreview({ brand: participant.name }); }}
                  disabled={loading}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    participant.name === brandName ? t.chip : t.ghostBtn
                  }`}
                >
                  {participant.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {cardEmpty ? (
          <p className={`mt-3 rounded-xl px-3 py-2.5 text-xs ${t.subtext} ${t.panel}`}>
            Detectamos muy pocos mensajes tuyos para medir tu voz con confianza.
            {fromInterview
              ? ' Contesta más preguntas de la entrevista (o con más mensajes por respuesta) y vuelve a intentar.'
              : ' Sube más chats (idealmente 5–10 conversaciones) y vuelve a intentar.'}
          </p>
        ) : (
          <>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {chips.map((chip) => (
                <span key={chip} className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${t.chip}`}>
                  {chip}
                </span>
              ))}
            </div>

            {preview.voice_examples.length > 0 && (
              <div className="mt-3 space-y-1.5">
                <p className={`text-xs font-semibold ${t.subtext}`}>Así respondería tu agente:</p>
                {preview.voice_examples.slice(0, 3).map((example) => (
                  <div key={example} className={`w-fit max-w-full rounded-2xl rounded-bl-sm px-3 py-1.5 text-xs ${t.bubble}`}>
                    {example}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {error && <p className="mt-2 text-xs text-red-400">{error}</p>}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {!cardEmpty && (
            <button
              onClick={() => void applyVoice()}
              disabled={applying || loading}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition disabled:opacity-60 ${t.primaryBtn}`}
            >
              {applying ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
              Usar esta voz
            </button>
          )}
          <button onClick={reset} className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${t.ghostBtn}`}>
            {fromInterview ? 'Repetir entrevista' : 'Subir más chats'}
          </button>
        </div>
      </div>
    );
  }

  // ── phase: input ────────────────────────────────────────────────────────────
  return (
    <div className={`rounded-2xl p-4 ${t.panel}`}>
      {/* Mode tabs */}
      <div className="mb-3 flex gap-1.5">
        <button
          onClick={() => setMode('upload')}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${mode === 'upload' ? t.tabActive : t.tabIdle}`}
        >
          <Upload size={13} />
          Sube tus chats
        </button>
        <button
          onClick={() => setMode('interview')}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${mode === 'interview' ? t.tabActive : t.tabIdle}`}
        >
          <MessageCircle size={13} />
          Mini-entrevista
        </button>
      </div>

      {mode === 'upload' ? (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPT}
            multiple
            className="hidden"
            onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            className={`flex w-full flex-col items-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-5 text-center transition ${
              variant === 'dark'
                ? 'border-white/15 hover:border-violet-400/50 hover:bg-white/5'
                : 'border-[rgba(17,17,16,0.12)] hover:border-brand-300 hover:bg-brand-50/40'
            }`}
          >
            <Upload size={18} className={t.subtext} />
            <span className={`text-xs font-semibold ${t.text}`}>Sube tus chats exportados</span>
            <span className={`text-[11px] ${t.faint}`}>
              WhatsApp (.txt) · Instagram/Messenger (.html o .zip) · máx. 30 archivos
            </span>
          </button>

          {files.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {files.map((file) => (
                <span key={`${file.name}:${file.size}`} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] ${t.chip}`}>
                  <FileText size={11} />
                  {file.name.length > 28 ? `${file.name.slice(0, 25)}…` : file.name}
                  <button onClick={() => setFiles((prev) => prev.filter((f) => f !== file))} className="opacity-60 hover:opacity-100">
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
          )}

          <textarea
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            rows={3}
            placeholder={'…o pega una conversación aquí (formato "Nombre: mensaje" por línea)'}
            className={`mt-2.5 w-full rounded-xl px-3 py-2 text-xs outline-none transition ${t.input}`}
            style={{ resize: 'none' }}
          />
        </>
      ) : (
        <>
          {/* Interview: the system plays a customer, the owner sells */}
          <p className={`mb-2 text-[11px] ${t.faint}`}>
            Contesta como le escribirías a un cliente real — corto, en tu estilo.
            Puedes mandar varios mensajes por respuesta.
          </p>
          <div className={`max-h-56 space-y-1.5 overflow-y-auto rounded-xl p-2.5 ${t.panel}`}>
            {transcript.map((item, index) => (
              <div key={index} className={`flex ${item.role === 'owner' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-xs ${
                    item.role === 'owner' ? `rounded-br-sm ${t.bubble}` : `rounded-bl-sm ${t.customerBubble}`
                  }`}
                >
                  {item.text}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <div className="mt-2 flex gap-1.5">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendAnswer(); } }}
              placeholder="Escribe tu respuesta…"
              className={`min-w-0 flex-1 rounded-xl px-3 py-2 text-xs outline-none transition ${t.input}`}
            />
            <button
              onClick={sendAnswer}
              disabled={!draft.trim()}
              className={`inline-flex items-center justify-center rounded-xl px-3 transition disabled:opacity-40 ${t.primaryBtn}`}
            >
              <Send size={13} />
            </button>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <span className={`text-[11px] ${t.faint}`}>
              Pregunta {Math.min(questionIndex + 1, script.length)} de {script.length}
            </span>
            {onLastQuestion ? null : (
              <button
                onClick={nextQuestion}
                disabled={!answeredCurrent}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-40 ${t.ghostBtn}`}
              >
                Siguiente pregunta
              </button>
            )}
          </div>
        </>
      )}

      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className={`inline-flex items-center gap-1.5 text-[11px] ${t.faint}`}>
          <ShieldCheck size={13} />
          {mode === 'interview'
            ? 'Solo guardamos tu estilo de escritura, nunca datos personales.'
            : 'Tus chats se analizan y se descartan: nunca guardamos las conversaciones ni datos de tus clientes.'}
        </p>
        {mode === 'upload' ? (
          <button
            onClick={() => void runPreview()}
            disabled={!hasInput || loading}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${t.primaryBtn}`}
          >
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
            Detectar mi voz
          </button>
        ) : (
          <button
            onClick={finishInterview}
            disabled={loading || ownerAnswers < INTERVIEW_MIN_ANSWERS || !(onLastQuestion ? answeredCurrent : true)}
            title={ownerAnswers < INTERVIEW_MIN_ANSWERS ? `Contesta al menos ${INTERVIEW_MIN_ANSWERS} veces` : undefined}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${t.primaryBtn}`}
          >
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
            Detectar mi voz
          </button>
        )}
      </div>
    </div>
  );
}
