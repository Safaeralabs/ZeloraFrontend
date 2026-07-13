import { useEffect, useMemo, useState } from 'react';
import { BookOpenText, Bot, CheckCircle2, Clock3, Loader2, PackageSearch, Phone, ShoppingBag, Sparkles, UserRound, WandSparkles } from 'lucide-react';
import { Card, SentimentBadge } from '../ui/primitives';
import { ConversationStatusBadge, INBOX_STATUS_LABELS } from './conversation-status-badge';
import type { InboxCommercialStatus, InboxConversationDetail, InboxKnowledgeSuggestion, InboxRelatedProduct } from './types';

const COMMERCIAL_STATUS_OPTIONS: InboxCommercialStatus[] = [
  'nuevo',
  'en_conversacion',
  'interesado',
  'esperando_respuesta',
  'escalado',
  'cerrado',
  'venta_lograda',
  'perdido',
];

const STAGE_STEPS = [
  { id: 'discovery', label: 'Descubriendo' },
  { id: 'considering', label: 'Considerando' },
  { id: 'checkout', label: 'Checkout' },
  { id: 'closed', label: 'Cerrado' },
] as const;

const SITUATION_LABELS: Record<string, string> = {
  discovery: 'Cliente explorando',
  confused_customer: 'Cliente confundido',
  indecisive_customer: 'Cliente indeciso',
  comparing_customer: 'Comparando opciones',
  price_sensitive_customer: 'Sensible al precio',
  specific_product_customer: 'Busca un producto especifico',
  ready_to_buy_customer: 'Listo para comprar',
  urgent_customer: 'Compra con urgencia',
  expansion_opportunity: 'Oportunidad de venta adicional',
  gift_customer: 'Comprando un regalo',
  objection_customer: 'Con objeciones',
  post_sale: 'Post-venta',
  logistics_customer: 'Pregunta por envios',
  administrative_customer: 'Tema administrativo',
  changing_mind_customer: 'Dudando de la compra',
  inactive_customer: 'Cliente que regresa',
  out_of_catalog: 'Pide algo fuera del catalogo',
  off_topic: 'Fuera de tema',
  prompt_injection: 'Mensaje sospechoso',
  checkout: 'En proceso de pago',
};

const STRATEGY_LABELS: Record<string, string> = {
  discover: 'mostrar opciones',
  recommend: 'recomendar productos',
  close: 'cerrar la venta',
  inform: 'resolver la duda',
  clarify: 'entender la necesidad',
  redirect: 'volver al catalogo',
  ignore: 'contener el mensaje',
};

type PanelTab = 'venta' | 'cliente' | 'ia';

function isMeaningfulValue(value?: string | null) {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return !['', 'unknown', 'sin clasificar', 'no definido', 'motivo'].includes(normalized);
}

function activeAgentLabel(agent?: InboxConversationDetail['activeAiAgent']) {
  if (agent === 'sales') return 'Sales Agent';
  if (agent === 'general') return 'Sales Agent';
  if (agent === 'marketing') return 'Marketing Agent';
  if (agent === 'operations') return 'Operations Agent';
  return '';
}

function formatCop(value: number | null | undefined) {
  if (value === null || value === undefined) return null;
  return `$${Math.round(value).toLocaleString('es-CO')}`;
}

export function ConversationContextPanel({
  conversation,
  relatedProducts,
  relatedKnowledge,
  aiSummary,
  aiSummaryLoading,
  copilotSuggestions,
  copilotLoading,
  onStatusChange,
  onToggleFollowUp,
  onShareProduct,
  onCreateOrder,
  onEditNextStep,
  onEditSummary,
  onGenerateSummary,
  onUseSummary,
  onGenerateCopilot,
  onUseCopilotSuggestion,
  onSaveContact,
  savingContact,
}: {
  conversation: InboxConversationDetail | null;
  relatedProducts: InboxRelatedProduct[];
  relatedKnowledge: InboxKnowledgeSuggestion[];
  aiSummary: string;
  aiSummaryLoading: boolean;
  copilotSuggestions: string[];
  copilotLoading: boolean;
  onStatusChange: (status: InboxCommercialStatus) => void;
  onToggleFollowUp: () => void;
  onShareProduct: (productId: string) => void;
  onCreateOrder: (productId: string) => void;
  onEditNextStep: () => void;
  onEditSummary: () => void;
  onGenerateSummary: () => void;
  onUseSummary: () => void;
  onGenerateCopilot: () => void;
  onUseCopilotSuggestion: (suggestion: string) => void;
  onSaveContact: (payload: { nombre: string; telefono: string; email: string }) => void;
  savingContact: boolean;
}) {
  const [tab, setTab] = useState<PanelTab>('venta');
  const [editingContact, setEditingContact] = useState(false);
  const [contactForm, setContactForm] = useState({ nombre: '', telefono: '', email: '' });

  const missingContactData = useMemo(() => {
    if (!conversation) return false;
    return conversation.contactName === 'Cliente sin nombre' || !conversation.contactPhone || !conversation.contactEmail;
  }, [conversation]);

  useEffect(() => {
    if (!conversation) return;
    setContactForm({
      nombre: conversation.contactName === 'Cliente sin nombre' ? '' : conversation.contactName,
      telefono: conversation.contactPhone || '',
      email: conversation.contactEmail || '',
    });
    setEditingContact(missingContactData);
  }, [conversation, missingContactData]);

  const cleanIntent = useMemo(
    () => (isMeaningfulValue(conversation?.intent) ? conversation?.intent?.trim() || '' : ''),
    [conversation?.intent],
  );
  const cleanSummary = useMemo(
    () => (isMeaningfulValue(conversation?.summary) ? conversation?.summary?.trim() || '' : ''),
    [conversation?.summary],
  );
  const cleanNextStep = useMemo(
    () => (isMeaningfulValue(conversation?.nextStep) ? conversation?.nextStep?.trim() || '' : ''),
    [conversation?.nextStep],
  );
  const cleanEscalationReason = useMemo(
    () => (isMeaningfulValue(conversation?.escalationReason) ? conversation?.escalationReason?.trim() || '' : ''),
    [conversation?.escalationReason],
  );
  const aiAgentLabel = activeAgentLabel(conversation?.activeAiAgent);
  const session = conversation?.salesSession || null;
  const hasOrder = Boolean(session?.order_number);
  const isHandoff = session?.stage === 'handoff';
  const currentStepIndex = useMemo(() => {
    if (!session) return -1;
    if (hasOrder) return 3;
    const index = STAGE_STEPS.findIndex((step) => step.id === session.stage);
    return index >= 0 ? index : 0;
  }, [session, hasOrder]);
  const cartTotal = useMemo(() => {
    if (!session) return 0;
    return (session.selected_products || []).reduce((acc, item) => acc + (item.price_min || 0), 0);
  }, [session]);
  const situationLabel = session ? SITUATION_LABELS[session.situation] || '' : '';
  const strategyLabel = session ? STRATEGY_LABELS[session.strategy] || '' : '';

  if (!conversation) {
    return (
      <Card className="border-dashed p-5 text-center">
        <p className="text-sm font-semibold text-ink-900">Sin contexto seleccionado</p>
        <p className="mt-1 text-sm text-ink-500">Cuando abras una conversacion, aqui veras datos comerciales y acciones utiles.</p>
      </Card>
    );
  }

  const tabButton = (id: PanelTab, label: string) => (
    <button
      key={id}
      onClick={() => setTab(id)}
      className={`flex-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
        tab === id ? 'bg-ink-900 text-white shadow-card' : 'text-ink-500 hover:text-ink-800'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-3">
      {/* Tabs */}
      <div className="flex items-center gap-1 rounded-full border border-[rgba(17,17,16,0.08)] bg-white/70 p-1">
        {tabButton('venta', 'Venta')}
        {tabButton('cliente', 'Cliente')}
        {tabButton('ia', 'Asistencia IA')}
      </div>

      {/* ── VENTA ─────────────────────────────────────────────────────────── */}
      {tab === 'venta' && (
        <>
          <Card className="p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShoppingBag size={14} className="text-brand-500" />
                <p className="text-[13px] font-bold text-ink-900">Pulso de la venta</p>
              </div>
              {session ? (
                <span className="text-[10px] text-ink-400">{session.message_count} turnos</span>
              ) : null}
            </div>

            {!session ? (
              <p className="mt-2.5 text-[12px] text-ink-500">
                El agente aun no tiene una sesion de venta activa en esta conversacion.
              </p>
            ) : (
              <>
                {/* Funnel stepper */}
                <div className="mt-3 flex items-center gap-1">
                  {STAGE_STEPS.map((step, index) => {
                    const reached = index <= currentStepIndex;
                    const isCurrent = index === currentStepIndex;
                    return (
                      <div key={step.id} className="flex flex-1 flex-col items-center gap-1">
                        <div className="flex w-full items-center">
                          <div
                            className={`h-1.5 w-full rounded-full transition-colors ${
                              reached ? (hasOrder ? 'bg-emerald-500' : 'bg-brand-500') : 'bg-[rgba(17,17,16,0.08)]'
                            }`}
                          />
                        </div>
                        <span
                          className={`text-[9px] font-semibold uppercase tracking-wide ${
                            isCurrent ? (hasOrder ? 'text-emerald-600' : 'text-brand-600') : reached ? 'text-ink-500' : 'text-ink-300'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {isHandoff ? (
                  <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700">
                    Conversacion tomada por un humano
                  </div>
                ) : null}

                {/* Why the agent replied that way */}
                {situationLabel ? (
                  <div className="mt-3 rounded-2xl border border-[rgba(124,58,237,0.15)] bg-[rgba(124,58,237,0.05)] px-3 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-500">Lectura del agente</p>
                    <p className="mt-1 text-[12px] leading-5 text-ink-700">
                      <span className="font-semibold">{situationLabel}</span>
                      {strategyLabel ? <> — el agente busca <span className="font-semibold">{strategyLabel}</span>.</> : '.'}
                    </p>
                  </div>
                ) : null}

                {/* Sale context chips */}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {(session.objections || []).slice(0, 3).map((objection) => (
                    <span key={objection} className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                      Objecion: {objection.replaceAll('_', ' ')}
                    </span>
                  ))}
                  {session.budget_min || session.budget_max ? (
                    <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                      Presupuesto: {formatCop(session.budget_min) || '?'} – {formatCop(session.budget_max) || '?'}
                    </span>
                  ) : null}
                  {session.category_interest ? (
                    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
                      Interes: {session.category_interest}
                    </span>
                  ) : null}
                  {session.awaiting_confirmation ? (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                      Esperando confirmacion del pedido
                    </span>
                  ) : null}
                  {session.followup_count > 0 ? (
                    <span className="rounded-full bg-ink-100/70 px-2 py-0.5 text-[10px] font-semibold text-ink-600">
                      {session.followup_count} follow-up{session.followup_count > 1 ? 's' : ''} enviado{session.followup_count > 1 ? 's' : ''}
                    </span>
                  ) : null}
                </div>

                {/* Cart / order */}
                {hasOrder ? (
                  <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-3 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 size={13} className="text-emerald-600" />
                      <p className="text-[12px] font-bold text-emerald-800">Pedido #{session.order_number} creado</p>
                    </div>
                    {session.order_total ? (
                      <p className="mt-0.5 text-[11px] text-emerald-700">Total: {formatCop(Number(session.order_total))} COP</p>
                    ) : null}
                  </div>
                ) : (session.selected_products || []).length > 0 ? (
                  <div className="mt-3 rounded-2xl border border-[rgba(17,17,16,0.07)] bg-[rgba(255,255,255,0.55)] px-3 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-400">Carrito actual</p>
                    <div className="mt-1.5 space-y-1.5">
                      {session.selected_products.map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-2">
                          <p className="truncate text-[12px] font-semibold text-ink-800">{item.title}</p>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-ink-500">{formatCop(item.price_min) || '—'}</span>
                            <button
                              onClick={() => onCreateOrder(item.id)}
                              className="rounded-full border border-brand-200 bg-brand-50 px-2 py-1 text-[10px] font-semibold text-brand-700 transition hover:bg-brand-100"
                            >
                              Crear pedido
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    {cartTotal > 0 ? (
                      <p className="mt-2 border-t border-[rgba(17,17,16,0.06)] pt-1.5 text-[12px] font-bold text-ink-900">
                        Total: {formatCop(cartTotal)} COP
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </>
            )}
          </Card>

          <Card className="p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-400">Estado comercial</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <ConversationStatusBadge status={conversation.commercialStatus} />
              {conversation.followUp ? (
                <span className="rounded-full bg-amber-100/80 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Seguimiento activo</span>
              ) : null}
              {conversation.opportunity ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-100/80 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
                  <Sparkles size={10} />
                  Oportunidad detectada
                </span>
              ) : null}
            </div>
            <div className="mt-2.5">
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-400">Cambiar estado</label>
              <select
                value={conversation.commercialStatus}
                onChange={(event) => onStatusChange(event.target.value as InboxCommercialStatus)}
                className="w-full rounded-2xl border border-[rgba(17,17,16,0.10)] bg-white/80 px-4 py-3 text-[13px] outline-none focus:border-[rgba(17,17,16,0.20)]"
              >
                {COMMERCIAL_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {INBOX_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </div>
            {cleanNextStep ? (
              <p className="mt-2.5 text-[12px] text-ink-600"><span className="font-semibold text-ink-900">Siguiente paso:</span> {cleanNextStep}</p>
            ) : null}
            {cleanEscalationReason ? (
              <p className="mt-1.5 text-[12px] text-ink-600"><span className="font-semibold text-ink-900">Motivo de escalado:</span> {cleanEscalationReason}</p>
            ) : null}
            <div className="mt-2.5 grid gap-2">
              <button
                onClick={onToggleFollowUp}
                className="w-full rounded-full border border-[rgba(17,17,16,0.12)] bg-[rgba(255,255,255,0.75)] px-3 py-2 text-[12px] font-semibold text-ink-700 transition hover:bg-white"
              >
                {conversation.followUp ? 'Quitar seguimiento' : 'Marcar seguimiento'}
              </button>
              <button
                onClick={onEditNextStep}
                className="w-full rounded-full border border-[rgba(17,17,16,0.12)] bg-[rgba(255,255,255,0.75)] px-3 py-2 text-[12px] font-semibold text-ink-700 transition hover:bg-white"
              >
                Definir siguiente paso
              </button>
            </div>
          </Card>

          <Card className="p-3">
            <div className="flex items-center gap-2">
              <PackageSearch size={14} className="text-brand-500" />
              <p className="text-[13px] font-bold text-ink-900">Productos consultados</p>
            </div>
            {relatedProducts.length === 0 ? (
              <p className="mt-2.5 text-[12px] text-ink-500">Todavia no detectamos productos claros en esta conversacion.</p>
            ) : (
              <div className="mt-2.5 space-y-2">
                {relatedProducts.map((product) => (
                  <div key={product.id} className="rounded-2xl border border-[rgba(17,17,16,0.07)] bg-[rgba(255,255,255,0.50)] p-2.5">
                    <p className="text-[12px] font-semibold text-ink-900">{product.title}</p>
                    <p className="mt-0.5 text-[11px] text-ink-500">{product.category}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="text-[11px] text-ink-500">
                        <p>{product.priceLabel}</p>
                        <p>{product.availabilityLabel}</p>
                        {product.promotionLabel ? <p>{product.promotionLabel}</p> : null}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <button
                          onClick={() => onShareProduct(product.id)}
                          className="rounded-full border border-[rgba(17,17,16,0.12)] bg-[rgba(255,255,255,0.75)] px-2.5 py-1.5 text-[11px] font-semibold text-ink-700 transition hover:bg-white"
                        >
                          Compartir
                        </button>
                        <button
                          onClick={() => onCreateOrder(product.id)}
                          className="rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-100"
                        >
                          Crear pedido
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}

      {/* ── CLIENTE ───────────────────────────────────────────────────────── */}
      {tab === 'cliente' && (
        <>
          <Card className="p-3">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[13px] font-bold text-ink-900">{conversation.contactName}</p>
              <SentimentBadge sentiment={conversation.sentiment} />
            </div>
            <div className="mt-2.5 grid gap-1.5 text-[12px] text-ink-600">
              <p className="flex items-center gap-1.5"><Phone size={13} className="text-ink-400" /> {conversation.contactPhone || 'Sin telefono'}</p>
              <p className="truncate text-[12px] text-ink-600">{conversation.contactEmail || 'Sin email'}</p>
              <p className="flex items-center gap-1.5">
                {conversation.owner === 'ia' ? <Bot size={13} className="text-brand-500" /> : <UserRound size={13} className="text-emerald-600" />}
                Responsable actual: {conversation.owner === 'ia' ? 'IA' : conversation.assignedAgent || 'Humano'}
              </p>
              {conversation.owner === 'ia' && aiAgentLabel ? (
                <p className="flex items-center gap-1.5">
                  <Sparkles size={13} className="text-violet-500" />
                  Agente IA activo: {aiAgentLabel}
                </p>
              ) : null}
              <p className="flex items-center gap-1.5"><Clock3 size={13} className="text-ink-400" /> Ultimo movimiento: {new Date(conversation.lastMessageAt).toLocaleString('es-CO')}</p>
              <p><span className="font-semibold text-ink-900">Historial:</span> {conversation.messages.length} mensajes y {conversation.timeline.length} eventos</p>
            </div>
            <div className="mt-2.5 border-t border-[rgba(17,17,16,0.06)] pt-2.5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-400">Contacto</p>
                <button
                  onClick={() => setEditingContact((current) => !current)}
                  className="text-xs font-semibold text-brand-500 transition hover:text-brand-600"
                >
                  {editingContact ? 'Cancelar' : 'Editar'}
                </button>
              </div>
              {editingContact ? (
                <div className="mt-2.5 space-y-2">
                  <input
                    value={contactForm.nombre}
                    onChange={(event) => setContactForm((current) => ({ ...current, nombre: event.target.value }))}
                    placeholder="Nombre del cliente"
                    className="w-full rounded-2xl border border-[rgba(17,17,16,0.10)] bg-white/80 px-4 py-3 text-[13px] text-ink-700 placeholder:text-ink-300 outline-none focus:border-[rgba(17,17,16,0.20)]"
                  />
                  <input
                    value={contactForm.telefono}
                    onChange={(event) => setContactForm((current) => ({ ...current, telefono: event.target.value }))}
                    placeholder="Telefono"
                    className="w-full rounded-2xl border border-[rgba(17,17,16,0.10)] bg-white/80 px-4 py-3 text-[13px] text-ink-700 placeholder:text-ink-300 outline-none focus:border-[rgba(17,17,16,0.20)]"
                  />
                  <input
                    value={contactForm.email}
                    onChange={(event) => setContactForm((current) => ({ ...current, email: event.target.value }))}
                    placeholder="Email"
                    className="w-full rounded-2xl border border-[rgba(17,17,16,0.10)] bg-white/80 px-4 py-3 text-[13px] text-ink-700 placeholder:text-ink-300 outline-none focus:border-[rgba(17,17,16,0.20)]"
                  />
                  <button
                    onClick={() => onSaveContact(contactForm)}
                    disabled={savingContact}
                    className="w-full rounded-full border border-brand-200 bg-brand-50 px-3 py-2 text-[12px] font-semibold text-brand-700 transition hover:bg-brand-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingContact ? 'Guardando...' : 'Guardar contacto'}
                  </button>
                </div>
              ) : missingContactData ? (
                <p className="mt-3 text-xs text-amber-700">Faltan datos del cliente. Puedes completarlos aqui y se guardaran en el contacto.</p>
              ) : null}
            </div>
          </Card>

          <Card className="p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-400">Memoria del cliente</p>
            {conversation.contactMemory ? (
              <div className="mt-2 space-y-1 text-[12px] text-ink-600">
                <p><span className="font-semibold text-ink-900">Conversaciones previas:</span> {conversation.contactMemory.conversation_count}</p>
                {conversation.contactMemory.inferred_budget_min || conversation.contactMemory.inferred_budget_max ? (
                  <p>
                    <span className="font-semibold text-ink-900">Presupuesto historico:</span>{' '}
                    {formatCop(conversation.contactMemory.inferred_budget_min) || '?'} – {formatCop(conversation.contactMemory.inferred_budget_max) || '?'}
                  </p>
                ) : null}
                {conversation.contactMemory.last_intent ? (
                  <p><span className="font-semibold text-ink-900">Ultima intencion:</span> {conversation.contactMemory.last_intent.replaceAll('_', ' ')}</p>
                ) : null}
                {conversation.contactMemory.last_objection ? (
                  <p><span className="font-semibold text-ink-900">Ultima objecion:</span> {conversation.contactMemory.last_objection.replaceAll('_', ' ')}</p>
                ) : null}
                {conversation.contactMemory.category_preferences.length > 0 ? (
                  <p><span className="font-semibold text-ink-900">Categorias preferidas:</span> {conversation.contactMemory.category_preferences.join(', ')}</p>
                ) : null}
                {conversation.contactMemory.converted ? (
                  <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">Ya compro antes</span>
                ) : null}
              </div>
            ) : (
              <p className="mt-2 text-[12px] text-ink-500">Primera conversacion con este cliente — aun no hay historial.</p>
            )}
          </Card>

          {conversation.activeFlow?.data && Object.keys(conversation.activeFlow.data).length > 0 ? (
            <Card className="p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-400">Datos capturados</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {Object.entries(conversation.activeFlow.data)
                  .filter(([, value]) => value !== null && value !== '' && typeof value !== 'object')
                  .map(([key, value]) => (
                    <span key={key} className="rounded-full bg-[rgba(17,17,16,0.06)] px-2 py-0.5 text-[10px] font-medium text-ink-700">
                      {key.replaceAll('_', ' ')}: {String(value)}
                    </span>
                  ))}
              </div>
            </Card>
          ) : null}
        </>
      )}

      {/* ── ASISTENCIA IA ─────────────────────────────────────────────────── */}
      {tab === 'ia' && (
        <>
          <Card className="p-3">
            <div className="flex items-center gap-2">
              <WandSparkles size={14} className="text-brand-500" />
              <div>
                <p className="text-[13px] font-bold text-ink-900">Asistencia AI</p>
                <p className="text-[11px] text-ink-500">Resumen y respuestas sugeridas para avanzar la conversacion.</p>
              </div>
            </div>

            <div className="mt-3 space-y-3">
              <div className="rounded-2xl border border-[rgba(17,17,16,0.07)] bg-[rgba(255,255,255,0.55)] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-400">Resumen AI</p>
                  <button onClick={onGenerateSummary} className="text-[11px] font-semibold text-brand-500 transition hover:text-brand-600">
                    {aiSummaryLoading ? 'Generando...' : aiSummary ? 'Regenerar' : 'Generar'}
                  </button>
                </div>
                <div className="mt-2 min-h-[72px] rounded-2xl bg-white/80 px-3 py-2.5 text-[12px] leading-5 text-ink-700">
                  {aiSummaryLoading ? (
                    <div className="flex items-center gap-2 text-ink-500">
                      <Loader2 size={13} className="animate-spin" />
                      Preparando resumen...
                    </div>
                  ) : aiSummary ? (
                    aiSummary
                  ) : (
                    <span className="text-ink-400">Genera un resumen corto y accionable de la conversacion.</span>
                  )}
                </div>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={onUseSummary}
                    disabled={!aiSummary}
                    className="rounded-full border border-brand-200 bg-brand-50 px-3 py-2 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Usar como resumen
                  </button>
                  <button
                    onClick={onEditSummary}
                    className="rounded-full border border-[rgba(17,17,16,0.12)] bg-white/80 px-3 py-2 text-[11px] font-semibold text-ink-700 transition hover:bg-white"
                  >
                    Editar manual
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-[rgba(17,17,16,0.07)] bg-[rgba(255,255,255,0.55)] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-400">Copilot</p>
                  <button onClick={onGenerateCopilot} className="text-[11px] font-semibold text-brand-500 transition hover:text-brand-600">
                    {copilotLoading ? 'Pensando...' : copilotSuggestions.length > 0 ? 'Regenerar' : 'Sugerir'}
                  </button>
                </div>
                {copilotLoading ? (
                  <div className="mt-2 flex min-h-[72px] items-center gap-2 rounded-2xl bg-white/80 px-3 py-2.5 text-[12px] text-ink-500">
                    <Loader2 size={13} className="animate-spin" />
                    Armando respuestas sugeridas...
                  </div>
                ) : copilotSuggestions.length === 0 ? (
                  <div className="mt-2 min-h-[72px] rounded-2xl bg-white/80 px-3 py-2.5 text-[12px] text-ink-400">
                    Genera 2 o 3 respuestas cortas listas para ajustar y enviar.
                  </div>
                ) : (
                  <div className="mt-2 space-y-2">
                    {copilotSuggestions.map((suggestion, index) => (
                      <button
                        key={`${index}-${suggestion.slice(0, 24)}`}
                        onClick={() => onUseCopilotSuggestion(suggestion)}
                        className="w-full rounded-2xl border border-[rgba(17,17,16,0.08)] bg-white/85 px-3 py-2.5 text-left text-[12px] leading-5 text-ink-700 transition hover:border-brand-200 hover:bg-brand-50/40"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Card>

          <Card className="p-3">
            <div className="flex items-center gap-2">
              <BookOpenText size={14} className="text-brand-500" />
              <p className="text-[13px] font-bold text-ink-900">Knowledge sugerida</p>
            </div>
            {relatedKnowledge.length === 0 ? (
              <p className="mt-2.5 text-[12px] text-ink-500">Aun no detectamos contenido claramente util para esta conversacion.</p>
            ) : (
              <div className="mt-2.5 space-y-2">
                {relatedKnowledge.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-[rgba(17,17,16,0.07)] bg-[rgba(255,255,255,0.50)] p-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[12px] font-semibold text-ink-900">{item.title}</p>
                      <span className="rounded-full bg-white/80 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                        {item.kind === 'article' ? 'articulo' : item.statusLabel || 'documento'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-5 text-ink-600">{item.excerpt}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-400">Operacion</p>
            <div className="mt-2.5 space-y-1.5 text-[12px] text-ink-600">
              {cleanIntent ? <p><span className="font-semibold text-ink-900">Intencion:</span> {cleanIntent}</p> : null}
              <p><span className="font-semibold text-ink-900">Canal:</span> {conversation.channelLabel}</p>
              {conversation.owner === 'ia' && aiAgentLabel ? (
                <p><span className="font-semibold text-ink-900">Agente IA:</span> {aiAgentLabel}</p>
              ) : null}
              {conversation.activeFlow ? (
                <p><span className="font-semibold text-ink-900">Flujo activo:</span> {conversation.activeFlow.label} · {conversation.activeFlow.step.replaceAll('_', ' ')}</p>
              ) : null}
              {cleanSummary ? <p><span className="font-semibold text-ink-900">Resumen guardado:</span> {cleanSummary}</p> : null}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
