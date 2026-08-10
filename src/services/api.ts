const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const publicApiCache = new Map<string, Promise<unknown>>();

function getToken(): string | null {
  return localStorage.getItem('comfa_token');
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

// DRF returns `detail` as a plain string for most errors, but as an object of
// field -> message(s) for serializer validation errors — normalize both to text
// so callers always get a displayable message instead of "[object Object]".
function extractErrorMessage(data: { detail?: unknown }, status: number): string {
  const { detail } = data;
  if (typeof detail === 'string' && detail) {
    return detail;
  }
  if (detail && typeof detail === 'object') {
    const parts = Object.values(detail as Record<string, unknown>)
      .flat()
      .map((item) => String(item))
      .filter(Boolean);
    if (parts.length) {
      return parts.join(' ');
    }
  }
  return `Error ${status}`;
}

async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getToken();
  const isFormData = typeof FormData !== 'undefined' && options?.body instanceof FormData;
  const headers: HeadersInit = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options?.headers ?? {}),
  };
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem('comfa_token');
      localStorage.removeItem('comfa_agent');
      window.location.href = '/login';
    }
    const data = await res.json().catch(() => ({})) as { detail?: unknown };
    throw new ApiError(res.status, extractErrorMessage(data, res.status));
  }
  if (res.status === 204 || res.status === 205) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

async function fetchList<T>(path: string, options?: RequestInit): Promise<T[]> {
  const data = await fetchApi<T[] | PaginatedResponse<T>>(path, options);
  if (Array.isArray(data)) {
    return data;
  }
  return data.results;
}

function fetchCached<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const cached = publicApiCache.get(key);
  if (cached) {
    return cached as Promise<T>;
  }
  const request = loader().finally(() => {
    setTimeout(() => publicApiCache.delete(key), 1500);
  });
  publicApiCache.set(key, request as Promise<unknown>);
  return request;
}

async function downloadFile(path: string, filenameFallback: string): Promise<void> {
  const token = getToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({})) as { detail?: string };
    throw new ApiError(res.status, data.detail ?? `Error ${res.status}`);
  }
  const blob = await res.blob();
  const contentDisposition = res.headers.get('Content-Disposition') || '';
  const match = contentDisposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || filenameFallback;
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

async function downloadFileWithBody(path: string, body: unknown, filenameFallback: string): Promise<void> {
  const token = getToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({})) as { detail?: string };
    throw new ApiError(res.status, data.detail ?? `Error ${res.status}`);
  }
  const blob = await res.blob();
  const contentDisposition = res.headers.get('Content-Disposition') || '';
  const match = contentDisposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || filenameFallback;
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

// ─── Response types ──────────────────────────────────────────────────────────

export interface ChatProductSelectionPayload {
  interactive: {
    action: 'select_product';
    product_id: string;
  };
}

export interface ChatProductCard {
  id: string;
  title: string;
  brand: string;
  category: string;
  image_url: string;
  price_min: number | null;
  price_max: number | null;
  price_type: string;
  availability_label: string;
  is_available: boolean;
  cta_label: string;
  selection_message: string;
  selection_payload?: ChatProductSelectionPayload;
}

export interface ChatCartSnapshot {
  cart_items: ChatCheckoutCompactCartItem[];
  total: number;
  currency: string;
}

export interface ChatCartUpdatePayload extends ChatCartSnapshot {
  type: 'cart_update';
}

export interface ChatProductListPayload {
  type: 'product_list';
  layout: 'cards';
  title: string;
  products: ChatProductCard[];
  cart_snapshot?: ChatCartSnapshot;
}

export interface ChatShippingFormField {
  key: 'full_name' | 'phone' | 'email' | 'identification_number' | 'payment_method' | 'city' | 'address_line1' | 'address_line2' | 'postal_code' | 'reference';
  label: string;
  required: boolean;
  placeholder: string;
  input_type: 'text' | 'tel' | 'email';
}

export interface ChatCheckoutShippingFormPayload {
  type: 'checkout_shipping_form';
  title: string;
  submit_label: string;
  country_code: string;
  blocked_zones: string[];
  fields: ChatShippingFormField[];
  initial_values: Partial<Record<ChatShippingFormField['key'], string>>;
  required_fields: Array<ChatShippingFormField['key']>;
}

export interface ChatCheckoutCompactCartItem {
  product_id: string;
  title: string;
  qty: number;
  unit_price: number;
  subtotal: number;
  currency: string;
}

export interface ChatCheckoutPaymentOption {
  id: string;
  label: string;
  description: string;
  instructions: string;
}

export interface ChatCheckoutCompactPayload {
  type: 'checkout_compact';
  title: string;
  submit_label: string;
  currency: string;
  cart_items: ChatCheckoutCompactCartItem[];
  total: number;
  country_code: string;
  blocked_zones: string[];
  fields: ChatShippingFormField[];
  initial_values: Partial<Record<ChatShippingFormField['key'], string>>;
  required_fields: Array<ChatShippingFormField['key']>;
  payment_options?: ChatCheckoutPaymentOption[];
  // Structural flag from the backend: true only on the "review and confirm"
  // turn. The client shows the explicit confirm action off this, never off the
  // agent's wording.
  awaiting_confirmation?: boolean;
}

export interface ChatOrderCreatedPayload {
  type: 'order_created';
  order_number: string;
}

export type ChatUiPayload = ChatProductListPayload | ChatCheckoutShippingFormPayload | ChatCheckoutCompactPayload | ChatCartUpdatePayload | ChatOrderCreatedPayload;

export interface MessageItem {
  id: string;
  role: string;
  content: string;
  timestamp: string;
  media_url?: string | null;
  media_type?: string | null;
  ui_payload?: ChatUiPayload | null;
}

export interface ConvListItem {
  id: string;
  canal: string;
  estado: string;
  intent?: string;
  sentimiento: string;
  last_message?: string;
  last_message_at: string;
  created_at: string;
  contact_nombre?: string;
  contact_apellido?: string;
  contact_cedula?: string;
  contact_telefono?: string;
  contact_email?: string;
  contact_tipo_afiliado?: string;
  agent_nombre?: string;
  owner?: 'ia' | 'humano';
  active_ai_agent?: 'general' | 'sales' | 'marketing' | 'operations' | '';
  commercial_status?: 'nuevo' | 'en_conversacion' | 'interesado' | 'esperando_respuesta' | 'escalado' | 'cerrado' | 'venta_lograda' | 'perdido';
  priority?: 'alta' | 'media' | 'baja';
  follow_up?: boolean;
  opportunity?: boolean;
  next_step?: string;
  conversation_summary?: string;
  escalation_reason?: string;
  note_count?: number;
  unread?: boolean;
  active_flow?: {
    name: string;
    label: string;
    step: string;
    status: string;
    data: Record<string, unknown>;
  } | null;
  qualification?: Record<string, unknown>;
  sales_stage?: string;
  close_signals?: string[];
}

export interface SalesSessionInfo {
  stage: string;
  situation: string;
  strategy: string;
  checkout_step: number;
  message_count: number;
  objections: string[];
  budget_min: number | null;
  budget_max: number | null;
  category_interest: string;
  selected_products: Array<{ id: string; title: string; price_min: number | null; image_url: string }>;
  order_number: string;
  order_total: number | null;
  awaiting_confirmation: boolean;
  followup_count: number;
  updated_at: string | null;
}

export interface ConvDetail extends ConvListItem {
  contact?: string | null;
  metadata?: Record<string, unknown>;
  sales_session?: SalesSessionInfo | null;
  contact_memory?: {
    conversation_count: number;
    inferred_budget_min: number | null;
    inferred_budget_max: number | null;
    style_cues: Record<string, unknown>;
    occasion_hints: string[];
    category_preferences: string[];
    last_products_shown: string[];
    last_intent: string;
    last_objection: string;
    converted: boolean;
  } | null;
  messages: MessageItem[];
  timeline: {
    id: string;
    tipo: string;
    descripcion: string;
    timestamp: string;
  }[];
  notes: {
    id: string;
    note_type: string;
    content: string;
    is_pinned: boolean;
    author_nombre?: string;
    created_at: string;
  }[];
}

export interface MetricsOverview {
  total_conversaciones: number;
  automatizacion_pct: number;
  escalamiento_pct: number;
  satisfaccion_pct: number;
  tiempo_promedio_seg: number;
}

export interface SalesAgentMetricsApiItem {
  total_sessions: number;
  active_sessions: number;
  avg_messages_per_session: number;
  checkout_sessions: number;
  checkout_rate_pct: number;
  opportunities: number;
  handoff_sessions: number;
  closed_sessions: number;
  stage_counts: {
    discovery: number;
    considering: number;
    checkout: number;
    handoff: number;
    closed: number;
  };
  top_situations: {
    situation: string;
    count: number;
  }[];
  // Legacy placeholders kept optional while hidden UI fragments are removed.
  executions?: number;
  qualified_leads?: number;
  followups_created?: number;
  handoffs?: number;
  avg_confidence_pct?: number;
  product_recommendations?: number;
}

export interface ChannelMetric {
  canal: string;
  total: number;
  automatizadas?: number;
  escaladas?: number;
  resolved_sum?: number;
  escalated_sum?: number;
  ai_handled_sum?: number;
  avg_csat?: number;
  avg_response_time?: number;
}

export interface IntentMetric {
  nombre: string;
  count: number;
  porcentaje: number;
}

export interface LearningLoopMetricsApiItem {
  period_days: number;
  candidates: {
    total: number;
    by_status: Array<{ status: string; count: number }>;
    by_kind: Array<{ kind: string; count: number }>;
    pending: number;
    approved: number;
    rejected: number;
    approval_rate: number;
  };
  impact: {
    cvr_before_learning: number;
    cvr_after_learning: number;
    cvr_improvement: number;
  };
}

export interface MetricsSnapshotApiItem {
  id: string;
  date: string;
  canal: string;
  total_conversations: number;
  resolved: number;
  escalated: number;
  avg_response_time_s: number;
  csat_score: number;
  ai_handled: number;
  resolution_rate: number;
  escalation_rate: number;
  ai_rate: number;
}

export interface HourlyMetricApiItem {
  hour: string;
  count: number;
}

export interface PricingItem {
  id: string;
  tipo: string;
  nombre: string;
  precio?: number;
  moneda: string;
  descripcion?: string;
}

export interface AICopilotResponse {
  suggestions: string[];
  intent: string;
  conversation_id?: string;
}

export interface AISummaryResponse {
  summary: string;
  message_count: number;
}

export interface VoiceCardApi {
  message_rhythm?: string;
  max_burst_messages?: number;
  typical_message_words?: number;
  price_style?: string;
  emoji_palette?: string[];
  emoji_frequency?: string;
  punctuation_style?: string;
  signature_phrases?: string[];
  greeting_style?: string;
  formatting_rules?: string[];
  source?: string;
}

export interface VoiceImportPreviewResult {
  voice_card: VoiceCardApi;
  voice_examples: string[];
  exchanges: Array<{ question: string; answer: string }>;
  stats: {
    brand_messages?: number;
    conversations?: number;
    median_words?: number;
    multi_message_turn_ratio?: number;
    emoji_message_ratio?: number;
  };
  brand: string;
  participants: Array<{ name: string; messages: number }>;
  sources: Record<string, number>;
  skipped: string[];
}

export interface VoiceImportApplyResult {
  applied: boolean;
  manual_locked: boolean;
  voice_examples_saved: number;
  exchanges_seeded: number;
}

export interface AgentAdmin {
  id: string;
  nombre: string;
  email: string;
  rol: string;
  activo: boolean;
  created_at: string;
}

export interface CreateAgentPayload {
  nombre: string;
  email: string;
  password: string;
  rol: string;
}

export interface UserAdmin {
  id: string;
  cedula: string;
  nombre: string;
  apellido: string;
  telefono?: string;
  email?: string;
  tipo_afiliado: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

interface AgentApiItem {
  id: string;
  email: string;
  nombre: string;
  apellido?: string;
  rol: string;
  is_active: boolean;
  created_at: string;
}

export interface MyAgentProfileApiItem {
  id: string;
  email: string;
  nombre: string;
  apellido?: string;
  telefono?: string;
  avatar?: string | null;
  avatar_url?: string | null;
  rol: string;
  is_active: boolean;
  is_available: boolean;
  max_concurrent_chats?: number;
  last_seen?: string | null;
  full_name?: string;
  created_at: string;
}

interface ContactApiListItem {
  id: string;
  full_name: string;
  telefono?: string;
  email?: string;
  tipo: string;
  canal: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

interface ContactApiDetailItem {
  id: string;
  nombre: string;
  apellido: string;
  telefono?: string;
  email?: string;
  cedula?: string;
  tipo_afiliado?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface CreateUserPayload {
  nombre: string;
  apellido: string;
  cedula: string;
  telefono?: string;
  email?: string;
  tipo_afiliado: string;
  metadata?: Record<string, unknown>;
}

export interface CreateOrderPayload {
  customer_name: string;
  contact?: string | null;
  order_kind?: 'purchase' | 'booking' | 'quote_request';
  channel: 'ecommerce' | 'whatsapp' | 'instagram' | 'web' | 'app';
  items?: { sku: string; qty: number; unit_price: number; title?: string; offer_type?: 'physical' | 'service' | 'hybrid' }[];
  line_items_data?: { product_id?: string; variant_id?: string; title: string; sku?: string; quantity: number; unit_price: number; discount?: number; tax?: number; offer_type?: string; properties?: Record<string, unknown> }[];
  currency?: 'COP';
  scheduled_for?: string;
  service_location?: string;
  fulfillment_summary?: Record<string, unknown>;
  shipping_address?: Record<string, string>;
  billing_address?: Record<string, string>;
  payment_method?: string;
  shipping_cost?: number;
  discount_total?: number;
  tax_amount?: number;
  notes?: string;
  tags?: string[];
}

export interface ReserveInventoryPayload {
  order_id: string;
  items: { sku: string; qty: number }[];
}

export type KBArticlePurpose = 'faq' | 'business' | 'sales_scripts' | 'policy';

export interface KBArticleApiItem {
  id: string;
  title: string;
  content: string;
  category: string;
  purpose: KBArticlePurpose;
  tags: string[];
  status: 'draft' | 'published' | 'archived';
  visits: number;
  created_at: string;
  updated_at: string;
  redirect_warning?: string | null;
}

export interface KBArticlePayload {
  title: string;
  content: string;
  category: string;
  purpose?: KBArticlePurpose;
  tags: string[];
  status: 'draft' | 'published' | 'archived';
}

export interface KBDocumentApiItem {
  id: string;
  article: string | null;
  filename: string;
  file_size: number;
  mime_type: string;
  processing_status: 'pending' | 'processing' | 'ready' | 'failed';
  processed: boolean;
  extracted_text?: string;
  uploaded_at: string;
  updated_at: string;
}

export interface ProductApiItem {
  id: string;
  title: string;
  brand: string;
  category: string;
  description: string;
  subcategory?: string;
  occasion?: string[];
  style?: string;
  color?: string;
  material?: string;
  fit?: string;
  formality?: string;
  target_audience?: string;
  is_bestseller?: boolean;
  popularity_score?: number;
  embedding_vector?: number[];
  requires_size?: boolean;
  made_to_order?: boolean;
  offer_type: 'physical' | 'service' | 'hybrid';
  price_type: 'fixed' | 'variable' | 'quote_required';
  service_mode?: 'onsite' | 'remote' | 'hybrid' | 'not_applicable';
  requires_booking?: boolean;
  requires_shipping?: boolean;
  service_duration_minutes?: number;
  capacity?: number;
  fulfillment_notes?: string;
  attributes?: Record<string, unknown>;
  images?: string[];
  tags?: string[];
  is_active?: boolean;
  status: 'active' | 'draft' | 'archived';
  variants: Array<{
    id: string;
    sku: string;
    name: string;
    stock: number;
    reserved: number;
    price: number;
    cost?: number;
    duration_minutes?: number;
    capacity?: number;
    delivery_mode?: 'onsite' | 'remote' | 'hybrid' | 'not_applicable';
    metadata?: Record<string, unknown>;
  }>;
  created_at: string;
  updated_at: string;
}

export interface PublicProductApiItem extends ProductApiItem {
  organization_slug?: string;
}

export interface ProductVariantPayload {
  id?: string;
  sku: string;
  name: string;
  price: number;
  cost?: number;
  stock?: number;
  reserved?: number;
  duration_minutes?: number;
  capacity?: number;
  delivery_mode?: 'onsite' | 'remote' | 'hybrid' | 'not_applicable';
  metadata?: Record<string, unknown>;
}

export interface ProductPayload {
  title: string;
  brand: string;
  category: string;
  description: string;
  offer_type: 'physical' | 'service' | 'hybrid';
  price_type: 'fixed' | 'variable' | 'quote_required';
  service_mode: 'onsite' | 'remote' | 'hybrid' | 'not_applicable';
  requires_booking: boolean;
  requires_shipping: boolean;
  service_duration_minutes: number;
  capacity: number;
  fulfillment_notes: string;
  attributes: Record<string, unknown>;
  images: string[];
  tags: string[];
  status: 'active' | 'draft' | 'archived';
  is_active?: boolean;
  variants: ProductVariantPayload[];
}

export interface ProductImageUploadResult {
  url: string;
  path: string;
  name: string;
  size: number;
  content_type?: string;
}

export interface ProductPhotoAnalysisResult {
  ok: boolean;
  message?: string;
  image_url?: string;
  category?: string;
  title?: string;
  description?: string;
  attributes?: string[];
  confidence?: number;
}

export interface ChannelMediaUploadResult {
  url: string;
  path: string;
  name: string;
  size: number;
  content_type?: string;
  kind: 'logo' | 'hero';
}

export interface OrderApiItem {
  id: string;
  order_number: number;
  display_order_number: string;
  customer_name: string;
  contact: string | null;
  contact_name?: string;
  order_kind: 'purchase' | 'booking' | 'quote_request';
  channel: 'ecommerce' | 'whatsapp' | 'instagram' | 'web' | 'app';
  status: 'new' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  payment_status: 'pending' | 'paid' | 'partially_paid' | 'refunded' | 'voided';
  fulfillment_status: 'unfulfilled' | 'partial' | 'fulfilled' | 'returned';
  total: number;
  subtotal: number;
  discount_total: number;
  tax_amount: number;
  shipping_cost: number;
  currency: string;
  items: { sku: string; qty: number; unitPrice: number; title: string; offerType: string }[];
  line_items?: { id: string; product: string | null; variant: string | null; title: string; sku: string; quantity: number; unit_price: number; discount: number; tax: number; offer_type: string; properties: Record<string, unknown> }[];
  events?: { id: string; event_type: string; message: string; actor: string | null; actor_name: string; metadata: Record<string, unknown>; created_at: string }[];
  shipping_address: Record<string, string>;
  billing_address: Record<string, string>;
  payment_method: string;
  tags: string[];
  tracking_number: string;
  notes: string;
  scheduled_for: string | null;
  service_location: string;
  fulfillment_summary: Record<string, unknown>;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface PromotionApiItem {
  id: string;
  title: string;
  description: string;
  scope: 'product' | 'order' | 'shipping';
  trigger_type: 'automatic' | 'code';
  code: string;
  discount_type: 'percentage' | 'fixed_amount' | 'free_shipping' | 'bundle';
  discount_value: number;
  min_subtotal: number;
  min_qty: number;
  buy_x_qty: number;
  get_y_qty: number;
  combinable: boolean;
  priority: number;
  applies_to: 'all_products' | 'category' | 'specific_products';
  category: string;
  products: string[];
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PromotionPayload {
  title: string;
  description?: string;
  scope: 'product' | 'order' | 'shipping';
  trigger_type: 'automatic' | 'code';
  code?: string;
  discount_type: 'percentage' | 'fixed_amount' | 'free_shipping' | 'bundle';
  discount_value?: number;
  min_subtotal?: number;
  min_qty?: number;
  buy_x_qty?: number;
  get_y_qty?: number;
  combinable?: boolean;
  priority?: number;
  applies_to?: 'all_products' | 'category' | 'specific_products';
  category?: string;
  products?: string[];
  starts_at?: string | null;
  ends_at?: string | null;
  is_active?: boolean;
}

export interface CampaignTemplateApiItem {
  id: string;
  name: string;
  tipo: 'marketing' | 'utility' | 'authentication';
  content: string;
  variables: string[];
  channel: string;
  status: 'draft' | 'approved' | 'rejected';
  external_id?: string;
  created_at: string;
  updated_at: string;
}

export interface CampaignTemplatePayload {
  name: string;
  tipo: 'marketing' | 'utility' | 'authentication';
  content: string;
  variables: string[];
  channel?: string;
  status?: 'draft' | 'approved' | 'rejected';
}

export interface CampaignApiItem {
  id: string;
  name: string;
  channel: string;
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'failed';
  target_filter: Record<string, unknown>;
  scheduled_at: string | null;
  sent_at: string | null;
  total_recipients: number;
  delivered: number;
  read: number;
  failed: number;
  created_at: string;
  template: string | null;
  template_name?: string;
}

export interface CampaignPayload {
  name: string;
  channel?: string;
  status?: 'draft' | 'scheduled';
  template?: string | null;
  target_filter?: Record<string, unknown>;
  scheduled_at?: string | null;
  total_recipients?: number;
}

export interface ConversationOperatorStatePayload {
  owner?: 'ia' | 'humano';
  commercial_status?: 'nuevo' | 'en_conversacion' | 'interesado' | 'esperando_respuesta' | 'escalado' | 'cerrado' | 'venta_lograda' | 'perdido';
  priority?: 'alta' | 'media' | 'baja';
  follow_up?: boolean;
  opportunity?: boolean;
  next_step?: string;
  conversation_summary?: string;
  escalation_reason?: string;
}

export interface ConversationNotePayload {
  content: string;
  note_type?: 'note' | 'escalation_reason' | 'resolution_note' | 'handoff' | 'warning';
}

export interface ConversationContactPayload {
  nombre?: string;
  telefono?: string;
  email?: string;
}

export interface WebChatInboundPayload {
  organization_slug?: string;
  session_id: string;
  message: string;
  nombre?: string;
  apellido?: string;
  email?: string;
  telefono?: string;
}

export interface WebChatInboundResponse {
  conversation_id: string;
  contact_id: string;
  intent: string;
  session_id?: string;
  messages: MessageItem[];
}

export interface WhatsAppConnectionApiItem {
  id: string;
  channel: string;
  is_active: boolean;
  webhook_url: string;
  token_configured: boolean;
  phone_number_id: string;
  whatsapp_business_account_id: string;
  business_portfolio_id: string;
  display_phone_number: string;
  verified_name: string;
  onboarding_status: string;
  webhook_status: string;
  template_sync_status: string;
  quality_status: string;
  messaging_limit_status: string;
  capabilities: string[];
  last_sync_at: string | null;
  last_webhook_received_at: string | null;
  default_send_behavior: string;
  fallback_handling: string;
  auto_sync_templates: boolean;
  alert_on_webhook_failure: boolean;
  internal_label: string;
  internal_notes: string;
  created_at: string;
  updated_at: string;
}

export interface WhatsAppConnectionPayload {
  is_active?: boolean;
  webhook_url?: string;
  access_token?: string;
  phone_number_id?: string;
  whatsapp_business_account_id?: string;
  business_portfolio_id?: string;
  display_phone_number?: string;
  verified_name?: string;
  onboarding_status?: string;
  webhook_status?: string;
  template_sync_status?: string;
  quality_status?: string;
  messaging_limit_status?: string;
  capabilities?: string[];
  default_send_behavior?: string;
  fallback_handling?: string;
  auto_sync_templates?: boolean;
  alert_on_webhook_failure?: boolean;
  internal_label?: string;
  internal_notes?: string;
}

export interface WhatsAppEmbeddedSignupConfig {
  enabled: boolean;
  app_id: string;
  config_id: string;
  feature: string;
  session_state: string;
  session_started_at: string | null;
  session_status: string;
  webhook_url: string;
  verify_token: string;
}

export interface WhatsAppEmbeddedSignupSession {
  session_state: string;
  session_started_at: string;
  session_status: string;
}

export interface WhatsAppEmbeddedSignupCompletePayload {
  state: string;
  code?: string;
  access_token?: string;
  business_portfolio_id?: string;
  whatsapp_business_account_id?: string;
  phone_number_id?: string;
  display_phone_number?: string;
  verified_name?: string;
}

export interface WhatsAppSimulateInboundPayload {
  phone: string;
  message: string;
  message_type?: string;
}

export interface WebWidgetConnectionApiItem {
  id: string;
  channel: string;
  organization_slug: string;
  is_active: boolean;
  widget_name: string;
  greeting_message: string;
  brand_color: string;
  position: string;
  allowed_domains: string[];
  launcher_label: string;
  require_consent: boolean;
  handoff_enabled: boolean;
  widget_script_url: string;
  embed_snippet: string;
  public_demo_url: string;
  install_status: string;
  verified_domains: string[];
  last_install_check_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WebWidgetPublicConfig {
  organization_slug: string;
  is_active: boolean;
  widget_name: string;
  greeting_message: string;
  brand_color: string;
  position: string;
  launcher_label: string;
  require_consent: boolean;
  handoff_enabled: boolean;
  public_demo_url: string;
}

export interface WebWidgetConnectionPayload {
  is_active?: boolean;
  widget_name?: string;
  brand_color?: string;
  position?: string;
  allowed_domains?: string[];
  launcher_label?: string;
  require_consent?: boolean;
  handoff_enabled?: boolean;
}

export interface AppChatConnectionApiItem {
  id: string;
  channel: string;
  organization_slug: string;
  is_active: boolean;
  app_name: string;
  welcome_message: string;
  primary_color: string;
  accent_color: string;
  page_background_color: string;
  background_mode: string;
  background_treatment: string;
  hero_height: string;
  logo_size: string;
  banner_intensity: string;
  chat_density: string;
  hero_curve: string;
  carousel_style: string;
  social_visibility: string;
  component_style: string;
  layout_template: string;
  catalog_style: string;
  background_image_url: string;
  background_overlay: string;
  font_family: string;
  font_scale: string;
  presentation_style: string;
  surface_style: string;
  bubble_style: string;
  user_bubble_color: string;
  agent_bubble_color: string;
  header_logo_url: string;
  launcher_label: string;
  ticker_enabled: boolean;
  ticker_text: string;
  show_featured_products: boolean;
  instagram_url: string;
  tiktok_url: string;
  whatsapp_url: string;
  website_url: string;
  location_url: string;
  ios_bundle_ids: string[];
  android_package_names: string[];
  allowed_origins: string[];
  auth_mode: string;
  require_authentication: boolean;
  push_enabled: boolean;
  handoff_enabled: boolean;
  publishable_key: string;
  rest_endpoint: string;
  public_app_url: string;
  android_sdk_snippet: string;
  ios_sdk_snippet: string;
  install_status: string;
  verified_apps: string[];
  last_install_check_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AppChatConnectionPayload {
  is_active?: boolean;
  app_name?: string;
  primary_color?: string;
  accent_color?: string;
  page_background_color?: string;
  background_mode?: string;
  background_treatment?: string;
  hero_height?: string;
  logo_size?: string;
  banner_intensity?: string;
  chat_density?: string;
  hero_curve?: string;
  carousel_style?: string;
  social_visibility?: string;
  component_style?: string;
  layout_template?: string;
  catalog_style?: string;
  background_image_url?: string;
  background_overlay?: string;
  font_family?: string;
  font_scale?: string;
  presentation_style?: string;
  surface_style?: string;
  bubble_style?: string;
  user_bubble_color?: string;
  agent_bubble_color?: string;
  header_logo_url?: string;
  launcher_label?: string;
  ticker_enabled?: boolean;
  ticker_text?: string;
  show_featured_products?: boolean;
  instagram_url?: string;
  tiktok_url?: string;
  whatsapp_url?: string;
  website_url?: string;
  location_url?: string;
  ios_bundle_ids?: string[];
  android_package_names?: string[];
  allowed_origins?: string[];
  auth_mode?: string;
  require_authentication?: boolean;
  push_enabled?: boolean;
  handoff_enabled?: boolean;
}

export interface AppChatVerifyInstallResult {
  status: string;
  install_status: string;
  verified_apps: string[];
  last_install_check_at: string;
}

export interface AppChatPublicConfig {
  organization_slug: string;
  app_name: string;
  welcome_message: string;
  primary_color: string;
  accent_color: string;
  page_background_color: string;
  background_mode: string;
  background_treatment: string;
  hero_height: string;
  logo_size: string;
  banner_intensity: string;
  chat_density: string;
  hero_curve: string;
  carousel_style: string;
  social_visibility: string;
  component_style: string;
  layout_template: string;
  catalog_style: string;
  background_image_url: string;
  background_overlay: string;
  font_family: string;
  font_scale: string;
  presentation_style: string;
  surface_style: string;
  bubble_style: string;
  user_bubble_color: string;
  agent_bubble_color: string;
  header_logo_url: string;
  launcher_label: string;
  ticker_enabled: boolean;
  ticker_text: string;
  show_featured_products: boolean;
  instagram_url: string;
  tiktok_url: string;
  whatsapp_url: string;
  website_url: string;
  location_url: string;
  handoff_enabled: boolean;
  public_app_url: string;
}

export interface AppChatInboundPayload {
  organization_slug?: string;
  session_id: string;
  session_token?: string;
  message: string;
  media_url?: string;
  media_type?: string;
  platform?: 'ios' | 'android' | 'unknown';
  app_user_id?: string;
  nombre?: string;
  apellido?: string;
  email?: string;
  telefono?: string;
  structured_payload?:
    | ChatProductSelectionPayload
    | {
      interactive: {
        action: 'submit_shipping_form';
        data: Partial<Record<ChatShippingFormField['key'], string>>;
      };
    }
    | {
      interactive: {
        action: 'submit_compact_checkout';
        data: Partial<Record<ChatShippingFormField['key'], string>>;
      };
    }
    | {
      interactive: {
        action: 'remove_cart_item';
        product_id: string;
      };
    };
}

export interface AppChatSessionAccess {
  session_token: string;
  organization_slug: string;
  session_id: string;
}

export interface FlowApiItem {
  id: string;
  name: string;
  description: string;
  nodes: Record<string, unknown>[];
  edges: Record<string, unknown>[];
  trigger: string;
  channel: string;
  is_active: boolean;
  router_config?: {
    triggerType?: string;
    intent?: string;
    keywords?: string[];
    confidenceThreshold?: number;
    fallbackAction?: string;
  };
  canales?: string[];
  created_at: string;
  updated_at: string;
}

export interface FlowPayload {
  name: string;
  description: string;
  nodes: Record<string, unknown>[];
  edges: Record<string, unknown>[];
  is_active: boolean;
  trigger?: string;
  channel?: string;
  router_config: {
    triggerType: string;
    intent: string;
    keywords: string[];
    confidenceThreshold: number;
    fallbackAction: string;
  };
  canales: string[];
}

export interface DatabaseConnectionApiItem {
  id: string;
  channel: string;
  is_active: boolean;
  engine: 'postgresql' | 'sqlite';
  host: string;
  port: number;
  database_name: string;
  schema_name: string;
  username: string;
  password_configured: boolean;
  ssl_mode: string;
  connection_status: string;
  last_tested_at: string | null;
  last_error: string;
  default_lookup_table: string;
  document_column: string;
  full_name_column: string;
  phone_column: string;
  email_column: string;
  affiliate_type_column: string;
  last_lookup_at: string | null;
  capabilities: string[];
  created_at: string;
  updated_at: string;
}

export interface DatabaseConnectionPayload {
  is_active?: boolean;
  engine?: 'postgresql' | 'sqlite';
  host?: string;
  port?: number;
  database_name?: string;
  schema_name?: string;
  username?: string;
  password?: string;
  ssl_mode?: string;
  default_lookup_table?: string;
  document_column?: string;
  full_name_column?: string;
  phone_column?: string;
  email_column?: string;
  affiliate_type_column?: string;
  capabilities?: string[];
}

export interface DatabaseConnectionTestResult {
  status: string;
  connection_status: string;
  last_tested_at: string;
  error: string;
}

export interface DatabaseLookupResult {
  found: boolean;
  record: {
    full_name: string;
    phone?: string | null;
    email?: string | null;
    affiliate_type?: string | null;
  } | null;
  last_lookup_at: string;
}

export interface SignupPayload {
  name: string;
  company: string;
  email: string;
  password: string;
  plan?: string;
}

export interface SignupResponse {
  message: string;
  org_id: string;
  user_id: string;
}

export interface SignupAvailabilityPayload {
  email?: string;
  name?: string;
  company?: string;
}

export interface SignupAvailabilityResponse {
  email_exists: boolean;
  name_exists: boolean;
  company_slug: string;
  company_available: boolean;
}

export interface QuickKnowledgeFileItem {
  id: string;
  filename: string;
  file_size: number;
  mime_type: string;
  uploaded_at: string;
}

// ── Shared sub-types ──────────────────────────────────────────────────────────

export interface BrandProfileConfig {
  tone_of_voice?: string;
  formality_level?: string;
  brand_personality?: string;
  value_proposition?: string;
  key_differentiators?: string[];
  preferred_closing_style?: string;
  urgency_style?: string;
  recommended_phrases?: string[];
  avoid_phrases?: string[];
  customer_style_notes?: string;
  voice_examples?: string[];
}

export interface CommerceRulesConfig {
  discount_policy?: string;
  negotiation_policy?: string;
  inventory_promise_rule?: string;
  delivery_promise_rule?: string;
  deposit_policy?: string;
  return_policy_summary?: string;
  forbidden_claims?: string[];
  forbidden_promises?: string[];
}

export interface SalesPlaybookConfig {
  opening_style?: string;
  recommendation_style?: string;
  objection_style?: string;
  closing_style?: string;
  follow_up_style?: string;
  upsell_style?: string;
  escalate_conditions?: string[];
  competitor_response?: string;
}

export interface BuyerModelConfig {
  purchase_signals?: string[];
  bulk_buyer_signals?: string[];
  low_intent_signals?: string[];
  common_objections?: string[];
  ideal_buyers?: string[];
}

// ── V2 canonical blocks ───────────────────────────────────────────────────────

export interface OrgProfileConfig {
  what_you_sell?: string;
  who_you_sell_to?: string;
  payment_methods?: string[];
  website?: string;
  industry?: string;
  country?: string;
  brand?: BrandProfileConfig;
  shipping_profile?: {
    country_code?: string;
    city_label?: string;
    require_city?: boolean;
    require_postal_code?: boolean;
    require_reference?: boolean;
    blocked_zones?: string[];
    address_example?: string;
  };
}

export interface AiPlatformConfig {
  provider?: string;
  copilot_model?: string;
  summary_model?: string;
  temperature?: number;
  max_tokens?: number;
  confidence_threshold?: number;
  copilot_suggestions?: 2 | 3 | 5;
  sentiment_analysis?: boolean;
  auto_summary?: boolean;
  qa_scoring?: boolean;
}

// ── Main interface ────────────────────────────────────────────────────────────

export interface OnboardingProfileApiItem {
  settings_version?: 1 | 2;
  organization_name: string;
  website: string;
  timezone: string;
  tax_id: string;
  contact_email: string;
  contact_phone: string;
  payment_settings: {
    nequi_enabled?: boolean;
    nequi_number?: string;
    nequi_holder?: string;
    nequi_note?: string;
    bank_transfer_enabled?: boolean;
    cash_enabled?: boolean;
    bank_name?: string;
    account_type?: string;
    account_number?: string;
    account_holder?: string;
    payment_reference_note?: string;
    cash_instructions?: string;
    payment_link_enabled?: boolean;
    payment_link_url?: string;
  };
  // ── V2 canonical blocks (preferred) ──────────────────────────────────────
  org_profile?: OrgProfileConfig;
  ai_platform?: AiPlatformConfig;
  // ── V1 legacy fields (still accepted by backend normalizer) ──────────────
  /** @deprecated use org_profile.what_you_sell */
  what_you_sell?: string;
  /** @deprecated use org_profile.who_you_sell_to */
  who_you_sell_to?: string;
  /** @deprecated use org_profile.payment_methods */
  payment_methods?: string[];
  /** @deprecated use org_profile.brand */
  brand_profile?: BrandProfileConfig;
  /** @deprecated use sales_agent.playbook */
  sales_playbook?: SalesPlaybookConfig;
  /** @deprecated use sales_agent.buyer_model */
  buyer_model?: BuyerModelConfig;
  /** @deprecated use sales_agent.commerce_rules */
  commerce_rules?: CommerceRulesConfig & { payment_methods?: string[]; shipping_policy?: string };
  sales_agent_name?: string;
  sales_agent_profile?: {
    agent_persona?: string;
    mission_statement?: string;
    greeting_message?: string;
    response_language?: 'auto' | 'es' | 'en';
    competitor_response?: string;
    brand_profile?: BrandProfileConfig;
    sales_playbook?: SalesPlaybookConfig;
    buyer_model?: BuyerModelConfig;
    commerce_rules?: CommerceRulesConfig & { payment_methods?: string[]; shipping_policy?: string };
  };
  sales_agent?: {
    enabled?: boolean;
    name?: string;
    persona?: string;
    mission_statement?: string;
    greeting_message?: string;
    response_language?: 'auto' | 'es' | 'en';
    model_name?: string;
    autonomy_level?: 'asistido' | 'semi_autonomo' | 'autonomo' | 'full';
    followup_mode?: 'apagado' | 'suave' | 'activo';
    max_followups?: 0 | 1 | 2 | 3;
    recommendation_depth?: 1 | 2 | 3;
    handoff_mode?: 'temprano' | 'balanceado' | 'estricto';
    max_response_length?: 'brief' | 'standard' | 'detailed';
    competitor_response?: string;
    shipping_policy?: string;
    shipping_coverage?: string;
    shipping_avg_days?: string;
    ships_same_day?: boolean;
    playbook?: SalesPlaybookConfig;
    buyer_model?: BuyerModelConfig;
    commerce_rules?: CommerceRulesConfig & { payment_methods?: string[]; shipping_policy?: string };
  };
  /** @deprecated use ai_platform + sales_agent block */
  ai_preferences?: {
    provider?: string;
    copilot_model?: string;
    summary_model?: string;
    temperature?: number;
    max_tokens?: number;
    confidence_threshold?: number;
    copilot_suggestions?: 2 | 3 | 5;
    sentiment_analysis?: boolean;
    auto_summary?: boolean;
    qa_scoring?: boolean;
    sales_agent?: {
      enabled?: boolean;
      model_name?: string;
      autonomy_level?: 'asistido' | 'semi_autonomo' | 'autonomo' | 'full';
      followup_mode?: 'apagado' | 'suave' | 'activo';
      max_followups?: 0 | 1 | 2 | 3;
      recommendation_depth?: 1 | 2 | 3;
      handoff_mode?: 'temprano' | 'balanceado' | 'estricto';
      max_response_length?: 'brief' | 'standard' | 'detailed';
    };
  };
  // ── Non-agent fields (unchanged) ─────────────────────────────────────────
  quick_knowledge_text: string;
  quick_knowledge_links: string[];
  quick_knowledge_files: QuickKnowledgeFileItem[];
  activation_tasks: {
    knowledge_status?: 'pending' | 'in_progress' | 'completed';
    channels_status?: 'pending' | 'in_progress' | 'completed';
    agent_test_status?: 'pending' | 'in_progress' | 'completed';
    agent_tested_at?: string | null;
  };
  initial_onboarding_completed: boolean;
  locale_settings: {
    language?: string;
    date_format?: string;
    default_response_language?: boolean;
    session_timeout_minutes?: number;
    business_hours?: Array<{ dia: string; label: string; activo: boolean; inicio: string; fin: string }>;
    sla_minutes?: number;
    auto_escalate_minutes?: number;
    off_hours_message?: string;
    sla_threshold?: number;
  };
  notification_settings: {
    items?: Array<{
      key: string;
      label: string;
      email: boolean;
      whatsapp: boolean;
      browser: boolean;
      enabled: boolean;
    }>;
  };
  optimization_profile: {
    status?: string;
    last_updated_at?: string | null;
  };
  security_settings?: {
    mfa_enabled?: boolean;
    min_password_length?: number;
    require_special_chars?: boolean;
    require_numbers?: boolean;
    password_expiry_days?: number;
    ip_allowlist?: Array<{ id: string; cidr: string; activo: boolean }>;
  };
  onboarding_status: string;
  completed_step: number;
}

export interface OnboardingProfilePayload extends Partial<OnboardingProfileApiItem> {}

export interface SecurityAuditLogItem {
  id: string;
  actor_email: string;
  event_type: string;
  event_description: string;
  ip_address: string | null;
  user_agent: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface ProductRelationApiItem {
  id: string;
  organization: string;
  source_product: string;
  target_product: string;
  relation_type: 'combina_con' | 'evita_con' | 'bundle_con' | 'alternativa_barata' | 'alternativa_premium' | 'similar_a';
  weight: number;
  created_at: string;
}

export interface ProductRelationPayload {
  source_product: string;
  target_product: string;
  relation_type: ProductRelationApiItem['relation_type'];
}

export interface ProductRelationUpdatePayload {
  relation_type?: ProductRelationApiItem['relation_type'];
}

export interface HistoricalImportReportApiItem {
  sessions: number;
  router_examples: number;
  eval_examples: number;
  topics: Array<[string, number]>;
  route_hints: Array<[string, number]>;
  stages: Array<[string, number]>;
}

export interface HistoricalImportApiItem {
  source_name: string;
  target_dir: string;
  report: HistoricalImportReportApiItem;
  has_kb_seed: boolean;
}

export interface HistoricalImportRunResult {
  target_dir: string;
  normalized_path: string;
  router_path: string;
  evals_path: string;
  kb_seed_path: string;
  report_path: string;
  report: HistoricalImportReportApiItem;
}

export interface LearningCandidateApiItem {
  id: string;
  kind: 'faq' | 'conversation_example' | 'winning_reply' | 'objection' | 'estilo_comunicacion';
  status: 'pending' | 'approved' | 'rejected';
  title: string;
  source_question: string;
  proposed_answer: string;
  confidence: number;
  evidence_count: number;
  metadata: Record<string, unknown>;
  approved_article?: string | null;
  suggested_destination: 'kb_article' | 'kb_playbook' | 'quick_reply';
  created_at: string;
  updated_at: string;
}

export interface DocumentExtractionCandidateApiItem {
  id: string;
  kind: 'service' | 'pricing_rule' | 'policy' | 'flow_hint' | 'ai_summary' | 'ai_qa';
  status: 'pending' | 'approved' | 'rejected';
  title: string;
  body: string;
  confidence: number;
  metadata: Record<string, unknown>;
  source_document: string;
  source_document_name: string;
  approved_article?: string | null;
  approved_product?: string | null;
  suggested_destination: 'catalog_service' | 'kb_pricing' | 'kb_policy' | 'flow_hint' | 'kb_article';
  created_at: string;
  updated_at: string;
}


// ─── API object ───────────────────────────────────────────────────────────────

export const api = {
  // Health
  health: () => fetchApi<{ status: string }>('/health'),

  // Auth
  signup: (data: SignupPayload) =>
    fetchApi<SignupResponse>('/api/auth/signup/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  signupAvailability: (data: SignupAvailabilityPayload) =>
    fetchApi<SignupAvailabilityResponse>('/api/auth/signup-availability/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  login: (email: string, password: string) =>
    fetchApi<{
      access: string;
      refresh: string;
      user: {
        id: string;
        nombre: string;
        apellido: string;
        email: string;
        rol: string;
      };
    }>('/api/auth/login/', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  verifyEmail: (token: string) =>
    fetchApi<{
      access: string;
      refresh: string;
      user: { id: string; nombre: string; apellido: string; email: string; rol: string };
    }>('/api/auth/verify-email/', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
  resendVerification: (email: string) =>
    fetchApi<{ message: string }>('/api/auth/resend-verification/', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  requestPasswordReset: (email: string) =>
    fetchApi<{ message: string }>('/api/auth/password-reset/request/', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  confirmPasswordReset: (token: string, newPassword: string) =>
    fetchApi<{ message: string }>('/api/auth/password-reset/confirm/', {
      method: 'POST',
      body: JSON.stringify({ token, new_password: newPassword }),
    }),
  getMyAgentProfile: () => fetchApi<MyAgentProfileApiItem>('/api/auth/agents/me/'),
  updateMyAgentProfile: (data: { nombre?: string; apellido?: string; telefono?: string }) =>
    fetchApi<MyAgentProfileApiItem>('/api/auth/agents/me/', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  changeMyPassword: (data: { old_password: string; new_password: string }) =>
    fetchApi<{ message: string }>('/api/auth/agents/change_password/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Security audit log
  getSecurityAuditLog: () =>
    fetchList<SecurityAuditLogItem>('/api/auth/audit-log/'),
  downloadSecurityAuditLogCsv: () =>
    downloadFile('/api/auth/audit-log/export_csv/', 'security_audit_log.csv'),

  // Conversations
  getConversations: (params?: { canal?: string; estado?: string }) => {
    const q = params
      ? '?' + new URLSearchParams(params as Record<string, string>).toString()
      : '';
    return fetchList<ConvListItem>(`/api/conversations/${q}`);
  },
  getConversationStats: () =>
    fetchApi<{ this_month: number; total: number; unread_open_count: number }>('/api/conversations/stats/'),
  getConversation: (id: string) => fetchApi<ConvDetail>(`/api/conversations/${id}/`),
  sendMessage: (id: string, content: string, role = 'agent') =>
    fetchApi<MessageItem>(`/api/conversations/${id}/messages/`, {
      method: 'POST',
      body: JSON.stringify({ content, role }),
    }),
  escalate: (id: string) =>
    fetchApi<{ status: string }>(`/api/conversations/${id}/escalate/`, { method: 'POST' }),
  resolve: (id: string) =>
    fetchApi<{ status: string }>(`/api/conversations/${id}/resolve/`, { method: 'POST' }),
  reopen: (id: string) =>
    fetchApi<{ status: string }>(`/api/conversations/${id}/reopen/`, { method: 'POST' }),
  takeOverConversation: (id: string) =>
    fetchApi<{ status: string; agent: string }>(`/api/conversations/${id}/take-over/`, { method: 'POST' }),
  returnConversationToAI: (id: string) =>
    fetchApi<{ status: string }>(`/api/conversations/${id}/return-to-ai/`, { method: 'POST' }),
  updateConversationOperatorState: (id: string, data: ConversationOperatorStatePayload) =>
    fetchApi<{ status: string; operator_state: Record<string, unknown> }>(`/api/conversations/${id}/operator-state/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  addConversationNote: (id: string, data: ConversationNotePayload) =>
    fetchApi<{
      id: string;
      content: string;
      note_type: string;
      author_nombre?: string;
      created_at: string;
      is_pinned: boolean;
    }>(`/api/conversations/${id}/notes/`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateConversationContact: (id: string, data: ConversationContactPayload) =>
    fetchApi<{ status: string; contact_id: string; nombre: string; telefono: string; email: string }>(`/api/conversations/${id}/contact/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  markConversationRead: (id: string) =>
    fetchApi<{ status: string; inbox_state: Record<string, unknown> }>(`/api/conversations/${id}/mark-read/`, {
      method: 'POST',
    }),
  exportConversationJson: (id: string) =>
    downloadFile(`/api/conversations/${id}/export-json/`, `conversation-${id}.json`),
  exportConversationBatchJson: (conversationIds: string[]) =>
    downloadFileWithBody('/api/conversations/export-json-batch/', { conversation_ids: conversationIds }, 'conversations-export.json'),
  getAICopilot: (data: { conversation_id: string; intent?: string; messages?: Array<{ role: string; content: string }> }) =>
    fetchApi<AICopilotResponse>('/api/ai/copilot/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getAISummary: (conversationId: string) =>
    fetchApi<AISummaryResponse>('/api/ai/summarize/', {
      method: 'POST',
      body: JSON.stringify({ conversation_id: conversationId }),
    }),
  getTonePreview: (data: { formality: 'formal' | 'balanced' | 'casual'; what_you_sell?: string; who_you_sell_to?: string }) =>
    fetchApi<{ example: string; source: 'ai' | 'fallback' }>('/api/ai/tone-preview/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  previewVoiceImport: (data: { files: File[]; pastedText?: string; brandName?: string; minMessages?: number }) => {
    const formData = new FormData();
    data.files.forEach((file) => formData.append('files', file));
    if (data.pastedText?.trim()) formData.append('pasted_text', data.pastedText);
    if (data.brandName?.trim()) formData.append('brand_name', data.brandName);
    if (data.minMessages) formData.append('min_messages', String(data.minMessages));
    return fetchApi<VoiceImportPreviewResult>('/api/ai/voice-import/preview/', {
      method: 'POST',
      body: formData,
    });
  },
  applyVoiceImport: (data: {
    voice_card: VoiceCardApi;
    voice_examples: string[];
    exchanges: Array<{ question: string; answer: string }>;
  }) =>
    fetchApi<VoiceImportApplyResult>('/api/ai/voice-import/apply/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Metrics
  getMetricsOverview: (days = 30) => fetchApi<MetricsOverview & Record<string, unknown>>(`/api/analytics/overview/?days=${days}`),
  getMetricsChannels: (days = 30) => fetchApi<{ channels: ChannelMetric[]; period_days: number }>(`/api/analytics/channels/?days=${days}`),
  getMetricsIntents: (days = 30) => fetchApi<IntentMetric[]>(`/api/analytics/intents/?days=${days}`),
  getLearningLoopMetrics: (days = 30) => fetchApi<LearningLoopMetricsApiItem>(`/api/analytics/learning-loop/?days=${days}`),
  getMetricsHourly: (days = 7) => fetchApi<{ data: HourlyMetricApiItem[]; period_days: number }>(`/api/analytics/hourly/?days=${days}`),
  getMetricsSnapshots: () => fetchList<MetricsSnapshotApiItem>('/api/analytics/snapshots/'),
  getSalesAgentMetrics: () => fetchApi<SalesAgentMetricsApiItem>('/api/ai/sales-sessions/metrics/'),

  // Pricing
  getPricing: () => fetchApi<PricingItem[]>('/pricing'),

  // Admin – Agents
  getAgents: async () => {
    const agents = await fetchList<AgentApiItem>('/api/auth/agents/');
    return agents.map((agent) => ({
      id: agent.id,
      nombre: [agent.nombre, agent.apellido].filter(Boolean).join(' ').trim() || agent.nombre,
      email: agent.email,
      rol: agent.rol,
      activo: agent.is_active,
      created_at: agent.created_at,
    }));
  },
  createAgent: (data: CreateAgentPayload) =>
    fetchApi<AgentAdmin>('/api/auth/agents/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateAgent: (id: string, data: Partial<CreateAgentPayload>) =>
    fetchApi<AgentAdmin>(`/api/auth/agents/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  toggleAgent: (id: string, activo: boolean) =>
    fetchApi<AgentAdmin>(`/api/auth/agents/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: activo }),
    }),

  // Admin – Users (afiliados)
  getUsers: async (search?: string) => {
    const q = search ? `?search=${encodeURIComponent(search)}` : '';
    const contacts = await fetchList<ContactApiListItem>(`/api/auth/contacts/${q}`);
    return contacts.map((contact) => {
      const fullName = contact.full_name.trim();
      const [nombre, ...rest] = fullName.split(' ');
      return {
        id: contact.id,
        cedula: '',
        nombre: nombre || 'Contacto',
        apellido: rest.join(' '),
        telefono: contact.telefono ?? '',
        email: contact.email ?? '',
        tipo_afiliado: contact.tipo,
        metadata: contact.metadata ?? {},
        created_at: contact.created_at,
      };
    });
  },
  createUser: (data: CreateUserPayload) =>
    fetchApi<UserAdmin>('/api/auth/contacts/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateUser: (id: string, data: Partial<CreateUserPayload>) =>
    fetchApi<ContactApiDetailItem>(`/api/auth/contacts/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // WhatsApp
  sendWhatsApp: (to: string, message: string) =>
    fetchApi<{ success: boolean; message_id?: string }>('/whatsapp/send', {
      method: 'POST',
      body: JSON.stringify({ to, message }),
    }),

  // Knowledge Base
  getKnowledgeBaseArticles: () =>
    fetchList<KBArticleApiItem>('/api/kb/articles/'),
  createKnowledgeBaseArticle: (data: KBArticlePayload) =>
    fetchApi<KBArticleApiItem>('/api/kb/articles/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateKnowledgeBaseArticle: (id: string, data: KBArticlePayload) =>
    fetchApi<KBArticleApiItem>(`/api/kb/articles/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteKnowledgeBaseArticle: (id: string) =>
    fetchApi<void>(`/api/kb/articles/${id}/`, {
      method: 'DELETE',
    }),
  visitKnowledgeBaseArticle: (id: string) =>
    fetchApi<{ visits: number }>(`/api/kb/articles/${id}/visit/`, {
      method: 'POST',
    }),
  searchKnowledgeBaseArticles: (query: string) =>
    fetchList<KBArticleApiItem>(`/api/kb/articles/search/?q=${encodeURIComponent(query)}`),
  getKnowledgeBaseDocuments: () =>
    fetchList<KBDocumentApiItem>('/api/kb/documents/'),
  uploadKnowledgeBaseDocument: (articleId: string | null, file: File) => {
    const formData = new FormData();
    if (articleId) {
      formData.append('article', articleId);
    }
    formData.append('file', file);
    return fetchApi<KBDocumentApiItem>('/api/kb/documents/', {
      method: 'POST',
      body: formData,
    });
  },
  deleteKnowledgeBaseDocument: (id: string) =>
    fetchApi<void>(`/api/kb/documents/${id}/`, {
      method: 'DELETE',
    }),

  // Ecommerce
  getProducts: () =>
    fetchList<ProductApiItem>('/api/ecommerce/products/'),
  getProductRelations: (params?: { source_product?: string; target_product?: string; relation_type?: string }) => {
    const filtered = params ? Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')) : {};
    const q = Object.keys(filtered).length ? `?${new URLSearchParams(filtered as Record<string, string>).toString()}` : '';
    return fetchList<ProductRelationApiItem>(`/api/ecommerce/product-relations/${q}`);
  },
  createProductRelation: (data: ProductRelationPayload) =>
    fetchApi<ProductRelationApiItem>('/api/ecommerce/product-relations/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateProductRelation: (id: string, data: ProductRelationUpdatePayload) =>
    fetchApi<ProductRelationApiItem>(`/api/ecommerce/product-relations/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteProductRelation: (id: string) =>
    fetchApi<void>(`/api/ecommerce/product-relations/${id}/`, {
      method: 'DELETE',
    }),
  getPublicProducts: (orgSlug: string) =>
    fetchCached(`public-products:${orgSlug}`, () =>
      fetchList<PublicProductApiItem>(`/api/ecommerce/products/public/${encodeURIComponent(orgSlug)}/`),
    ),
  getPublicProduct: (orgSlug: string, productId: string) =>
    fetchApi<PublicProductApiItem>(`/api/ecommerce/products/public/${encodeURIComponent(orgSlug)}/${encodeURIComponent(productId)}/`),
  createProduct: (data: ProductPayload) =>
    fetchApi<ProductApiItem>('/api/ecommerce/products/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  uploadProductImage: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return fetchApi<ProductImageUploadResult>('/api/ecommerce/products/upload-image/', {
      method: 'POST',
      body: formData,
    });
  },
  analyzeProductPhoto: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return fetchApi<ProductPhotoAnalysisResult>('/api/ecommerce/products/analyze-photo/', {
      method: 'POST',
      body: formData,
    });
  },
  updateProduct: (id: string, data: ProductPayload) =>
    fetchApi<ProductApiItem>(`/api/ecommerce/products/${id}/`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteProduct: (id: string) =>
    fetchApi<void>(`/api/ecommerce/products/${id}/`, {
      method: 'DELETE',
    }),
  getOrders: (params?: { status?: string; order_kind?: string; payment_status?: string; channel?: string; search?: string }) => {
    const filtered = params
      ? Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== 'all'))
      : {};
    const q = Object.keys(filtered).length
      ? `?${new URLSearchParams(Object.entries(filtered).map(([k, v]) => [k, String(v)])).toString()}`
      : '';
    return fetchList<OrderApiItem>(`/api/ecommerce/orders/${q}`);
  },
  getOrder: (id: string) =>
    fetchApi<OrderApiItem>(`/api/ecommerce/orders/${id}/`),
  markOrderPaid: (id: string) =>
    fetchApi<OrderApiItem>(`/api/ecommerce/orders/${id}/mark-paid/`, { method: 'POST', body: JSON.stringify({}) }),
  markOrderProcessing: (id: string) =>
    fetchApi<OrderApiItem>(`/api/ecommerce/orders/${id}/mark-processing/`, { method: 'POST', body: JSON.stringify({}) }),
  markOrderShipped: (id: string, data?: { tracking_number?: string }) =>
    fetchApi<OrderApiItem>(`/api/ecommerce/orders/${id}/mark-shipped/`, { method: 'POST', body: JSON.stringify(data ?? {}) }),
  markOrderDelivered: (id: string) =>
    fetchApi<OrderApiItem>(`/api/ecommerce/orders/${id}/mark-delivered/`, { method: 'POST', body: JSON.stringify({}) }),
  cancelOrder: (id: string) =>
    fetchApi<OrderApiItem>(`/api/ecommerce/orders/${id}/cancel/`, { method: 'POST', body: JSON.stringify({}) }),
  addOrderNote: (id: string, message: string) =>
    fetchApi<{ id: string; event_type: string; message: string; actor_name: string; created_at: string }>(`/api/ecommerce/orders/${id}/add-note/`, { method: 'POST', body: JSON.stringify({ message }) }),
  addOrderTag: (id: string, tag: string) =>
    fetchApi<OrderApiItem>(`/api/ecommerce/orders/${id}/add-tag/`, { method: 'POST', body: JSON.stringify({ tag }) }),
  removeOrderTag: (id: string, tag: string) =>
    fetchApi<OrderApiItem>(`/api/ecommerce/orders/${id}/remove-tag/`, { method: 'POST', body: JSON.stringify({ tag }) }),
  getPromotions: (params?: {
    scope?: PromotionApiItem['scope'];
    trigger_type?: PromotionApiItem['trigger_type'];
    applies_to?: PromotionApiItem['applies_to'];
    discount_type?: PromotionApiItem['discount_type'];
    is_active?: boolean;
  }) => {
    const filtered = params
      ? Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined))
      : {};
    const q = Object.keys(filtered).length
      ? `?${new URLSearchParams(Object.entries(filtered).map(([k, v]) => [k, String(v)])).toString()}`
      : '';
    return fetchList<PromotionApiItem>(`/api/ecommerce/promotions/${q}`);
  },
  createPromotion: (data: PromotionPayload) =>
    fetchApi<PromotionApiItem>('/api/ecommerce/promotions/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updatePromotion: (id: string, data: Partial<PromotionPayload>) =>
    fetchApi<PromotionApiItem>(`/api/ecommerce/promotions/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deletePromotion: (id: string) =>
    fetchApi<void>(`/api/ecommerce/promotions/${id}/`, {
      method: 'DELETE',
    }),

  // Campaigns
  getCampaignTemplates: () =>
    fetchList<CampaignTemplateApiItem>('/api/campaigns/templates/'),
  createCampaignTemplate: (data: CampaignTemplatePayload) =>
    fetchApi<CampaignTemplateApiItem>('/api/campaigns/templates/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getCampaigns: () =>
    fetchList<CampaignApiItem>('/api/campaigns/campaigns/'),
  createCampaign: (data: CampaignPayload) =>
    fetchApi<CampaignApiItem>('/api/campaigns/campaigns/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateCampaign: (id: string, data: Partial<Omit<CampaignPayload, 'status'> & { status: CampaignApiItem['status'] }>) =>
    fetchApi<CampaignApiItem>(`/api/campaigns/campaigns/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  sendCampaign: (id: string) =>
    fetchApi<{ status: string }>(`/api/campaigns/campaigns/${id}/send/`, {
      method: 'POST',
    }),

  // Public web chat
  getWebChatSessionToken: (orgSlug: string, sessionId: string) =>
    fetchApi<{ session_token: string; organization_slug: string; session_id: string }>(
      '/api/channels/webchat/session/',
      { method: 'POST', body: JSON.stringify({ organization_slug: orgSlug, session_id: sessionId }) }
    ),
  sendWebChatMessage: (data: WebChatInboundPayload & { session_token?: string }) =>
    fetchApi<WebChatInboundResponse>('/api/channels/webchat/messages/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  sendAppChatMessage: (data: AppChatInboundPayload) =>
    fetchApi<WebChatInboundResponse>('/api/channels/appchat/messages/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  uploadAppChatCustomerMedia: (orgSlug: string, sessionId: string, sessionToken: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('organization_slug', orgSlug);
    formData.append('session_id', sessionId);
    formData.append('session_token', sessionToken);
    return fetchApi<{ url: string; content_type: string }>('/api/channels/appchat/upload-customer-media/', {
      method: 'POST',
      body: formData,
    });
  },
  getAppChatConversation: (orgSlug: string, sessionId: string, sessionToken: string) =>
    fetchCached(`public-appchat-conversation:${orgSlug}:${sessionId}:${sessionToken}`, () =>
      fetchApi<WebChatInboundResponse>(
        `/api/channels/appchat/conversations/${encodeURIComponent(orgSlug)}/${encodeURIComponent(sessionId)}/?session_token=${encodeURIComponent(sessionToken)}`,
      ),
    ),
  createAppChatSandboxSession: (sessionId: string) =>
    fetchApi<AppChatSessionAccess>('/api/channels/appchat/sandbox-session/', {
      method: 'POST',
      body: JSON.stringify({ session_id: sessionId }),
    }),
  getAppChatSessionAccess: (orgSlug: string, sessionId: string) =>
    fetchCached(`public-appchat-session:${orgSlug}:${sessionId}`, () =>
      fetchApi<AppChatSessionAccess>(`/api/channels/appchat/session/${encodeURIComponent(orgSlug)}/${encodeURIComponent(sessionId)}/`),
    ),

  // WhatsApp management
  getWhatsAppConnection: () =>
    fetchApi<WhatsAppConnectionApiItem>('/api/channels/whatsapp/connection/'),
  updateWhatsAppConnection: (data: WhatsAppConnectionPayload) =>
    fetchApi<WhatsAppConnectionApiItem>('/api/channels/whatsapp/connection/', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  verifyWhatsAppWebhook: () =>
    fetchApi<{ status: string; webhook_url: string; last_webhook_received_at: string }>('/api/channels/whatsapp/verify-webhook/', {
      method: 'POST',
    }),
  syncWhatsAppTemplates: () =>
    fetchApi<{ status: string; last_sync_at: string }>('/api/channels/whatsapp/sync-templates/', {
      method: 'POST',
    }),
  simulateWhatsAppInbound: (data: WhatsAppSimulateInboundPayload) =>
    fetchApi<{ status: string; result: Record<string, unknown> }>('/api/channels/whatsapp/simulate-inbound/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getWhatsAppEmbeddedSignupConfig: () =>
    fetchApi<WhatsAppEmbeddedSignupConfig>('/api/channels/whatsapp/embedded-signup/config/'),
  startWhatsAppEmbeddedSignup: () =>
    fetchApi<WhatsAppEmbeddedSignupSession>('/api/channels/whatsapp/embedded-signup/start/', {
      method: 'POST',
    }),
  completeWhatsAppEmbeddedSignup: (data: WhatsAppEmbeddedSignupCompletePayload) =>
    fetchApi<WhatsAppConnectionApiItem>('/api/channels/whatsapp/embedded-signup/complete/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Web widget management
  getWebWidgetConnection: () =>
    fetchApi<WebWidgetConnectionApiItem>('/api/channels/webapp/connection/'),
  getPublicWebWidgetConnection: (orgSlug: string) =>
    fetchCached(`public-webwidget:${orgSlug}`, () =>
      fetchApi<WebWidgetPublicConfig>(`/api/channels/webapp/public/${orgSlug}/`),
    ),
  updateWebWidgetConnection: (data: WebWidgetConnectionPayload) =>
    fetchApi<WebWidgetConnectionApiItem>('/api/channels/webapp/connection/', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  verifyWebWidgetInstall: () =>
    fetchApi<{ status: string; install_status: string; verified_domains: string[]; last_install_check_at: string }>(
      '/api/channels/webapp/verify-install/',
      {
        method: 'POST',
      },
    ),

  // App chat management
  getAppChatConnection: () =>
    fetchApi<AppChatConnectionApiItem>('/api/channels/appchat/connection/'),
  getPublicAppChatConnection: (orgSlug: string) =>
    fetchCached(`public-appchat:${orgSlug}`, () =>
      fetchApi<AppChatPublicConfig>(`/api/channels/appchat/public/${orgSlug}/`),
    ),
  uploadAppChatMedia: (file: File, kind: 'logo' | 'hero') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('kind', kind);
    return fetchApi<ChannelMediaUploadResult>('/api/channels/appchat/upload-media/', {
      method: 'POST',
      body: formData,
    });
  },
  updateAppChatConnection: (data: AppChatConnectionPayload) =>
    fetchApi<AppChatConnectionApiItem>('/api/channels/appchat/connection/', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  verifyAppChatInstall: () =>
    fetchApi<AppChatVerifyInstallResult>('/api/channels/appchat/verify-install/', {
      method: 'POST',
    }),

  // Database integration management
  getDatabaseConnection: () =>
    fetchApi<DatabaseConnectionApiItem>('/api/channels/database/connection/'),
  updateDatabaseConnection: (data: DatabaseConnectionPayload) =>
    fetchApi<DatabaseConnectionApiItem>('/api/channels/database/connection/', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  testDatabaseConnection: () =>
    fetchApi<DatabaseConnectionTestResult>('/api/channels/database/test-connection/', {
      method: 'POST',
    }),
  lookupAffiliateByDocument: (documentNumber: string) =>
    fetchApi<DatabaseLookupResult>('/api/channels/database/lookup-affiliate/', {
      method: 'POST',
      body: JSON.stringify({ document_number: documentNumber }),
    }),

  // Onboarding profile
  getOnboardingProfile: () =>
    fetchApi<OnboardingProfileApiItem>('/api/auth/onboarding-profile/'),
  updateOnboardingProfile: (data: OnboardingProfilePayload) =>
    fetchApi<OnboardingProfileApiItem>('/api/auth/onboarding-profile/', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  getHistoricalImports: () =>
    fetchApi<HistoricalImportApiItem[]>('/api/analytics/historical-imports/'),
  runHistoricalImport: (file: File, sourceName?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (sourceName?.trim()) {
      formData.append('source_name', sourceName.trim());
    }
    return fetchApi<HistoricalImportRunResult>('/api/analytics/historical-imports/', {
      method: 'POST',
      body: formData,
    });
  },
  importHistoricalKbSeed: (sourceName: string) =>
    fetchApi<{ created: number; updated: number }>('/api/analytics/historical-imports/import-kb/', {
      method: 'POST',
      body: JSON.stringify({ source_name: sourceName }),
    }),
  getLearningCandidates: (params?: { kind?: string; status?: string }) => {
    const q = params ? `?${new URLSearchParams(params as Record<string, string>).toString()}` : '';
    return fetchApi<LearningCandidateApiItem[]>(`/api/analytics/learning-candidates/${q}`);
  },
  generateLearningCandidates: (limit = 150) =>
    fetchApi<{ created: number; updated: number; processed_conversations: number }>('/api/analytics/learning-candidates/', {
      method: 'POST',
      body: JSON.stringify({ limit }),
    }),
  approveLearningCandidate: (id: string) =>
    fetchApi<{ status: string; article_id: string | null }>(`/api/analytics/learning-candidates/${id}/approve/`, {
      method: 'POST',
    }),
  rejectLearningCandidate: (id: string) =>
    fetchApi<{ status: string }>(`/api/analytics/learning-candidates/${id}/reject/`, {
      method: 'POST',
    }),
  batchLearningCandidates: (ids: string[], action: 'approve' | 'reject') =>
    fetchApi<{ status: string; count: number }>(`/api/analytics/learning-candidates/batch/?action=${action}`, {
      method: 'POST',
      body: JSON.stringify({ ids }),
    }),
  getDocumentExtractionCandidates: (params?: { kind?: string; status?: string; source_document?: string }) => {
    const filtered = params ? Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')) : {};
    const q = Object.keys(filtered).length ? `?${new URLSearchParams(filtered as Record<string, string>).toString()}` : '';
    return fetchApi<DocumentExtractionCandidateApiItem[]>(`/api/analytics/document-extraction-candidates/${q}`);
  },
  generateDocumentExtractionCandidates: (documentId?: string) =>
    fetchApi<{ created: number; updated: number; processed_documents: number }>('/api/analytics/document-extraction-candidates/', {
      method: 'POST',
      body: JSON.stringify(documentId ? { document_id: documentId } : {}),
    }),
  approveDocumentExtractionCandidate: (id: string) =>
    fetchApi<{ status: string; target: 'article' | 'product'; id: string }>(`/api/analytics/document-extraction-candidates/${id}/approve/`, {
      method: 'POST',
    }),
  rejectDocumentExtractionCandidate: (id: string) =>
    fetchApi<{ status: string }>(`/api/analytics/document-extraction-candidates/${id}/reject/`, {
      method: 'POST',
    }),
  batchDocumentExtractionCandidates: (ids: string[], action: 'approve' | 'reject') =>
    fetchApi<{ status: string; count: number }>(`/api/analytics/document-extraction-candidates/batch/?action=${action}`, {
      method: 'POST',
      body: JSON.stringify({ ids }),
    }),
  uploadOnboardingQuickKnowledgeFile: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return fetchApi<QuickKnowledgeFileItem>('/api/auth/onboarding-quick-knowledge/', {
      method: 'POST',
      body: formData,
    });
  },
  // Flows
  getFlows: () =>
    fetchList<FlowApiItem>('/api/flows/'),
  createFlow: (data: FlowPayload) =>
    fetchApi<FlowApiItem>('/api/flows/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateFlow: (id: string, data: Partial<FlowPayload>) =>
    fetchApi<FlowApiItem>(`/api/flows/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteFlow: (id: string) =>
    fetchApi<void>(`/api/flows/${id}/`, {
      method: 'DELETE',
    }),
  getFlowIntents: () =>
    fetchList<{ id: string | null; value: string; label: string; is_custom: boolean; keywords?: string[] }>('/api/flows/intents/'),
  createCustomIntent: (data: { name: string; label: string; keywords: string[] }) =>
    fetchApi<{ id: string; value: string; label: string; is_custom: boolean; keywords: string[] }>('/api/flows/intents/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  deleteCustomIntent: (id: string) =>
    fetchApi<void>(`/api/flows/intents/${id}/`, { method: 'DELETE' }),

  // Ecommerce (legacy wrappers kept for backward compat)
  createOrder: (data: CreateOrderPayload) =>
    fetchApi<OrderApiItem>('/api/ecommerce/orders/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  shipOrder: (id: string) =>
    fetchApi<OrderApiItem>(`/api/ecommerce/orders/${id}/ship/`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  reserveInventory: (data: ReserveInventoryPayload) =>
    fetchApi<{ success: boolean; reservation_id?: string }>('/api/ecommerce/orders/inventory/reserve/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
