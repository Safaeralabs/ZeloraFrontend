export type Channel = 'web' | 'whatsapp' | 'instagram' | 'tiktok' | 'app';
export type Status = 'nuevo' | 'en_proceso' | 'escalado' | 'resuelto';
export type MessageRole = 'user' | 'bot' | 'agent';
export type Sentiment = 'positivo' | 'neutro' | 'negativo';
export type AudienceType = 'cliente' | 'asesor' | 'all' | 'admin';

export interface User {
  id: string;
  nombre: string;
  apellido: string;
  telefono: string;
  email: string;
  cedula: string;
  tipoAfiliado: 'trabajador' | 'pensionado' | 'independiente';
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
}

export interface TimelineEvent {
  id: string;
  tipo: 'bot_start' | 'intent_detected' | 'escalated' | 'agent_reply' | 'resolved' | 'note';
  descripcion: string;
  timestamp: string;
}

export interface Conversation {
  id: string;
  channel: Channel;
  status: Status;
  user: User;
  intent: string;
  sentiment: Sentiment;
  messages: Message[];
  timeline: TimelineEvent[];
  assignedAgent?: string;
  createdAt: string;
  lastMessageAt: string;
  lastMessage: string;
}

export interface AgentPerformance {
  id: string;
  nombre: string;
  conversaciones: number;
  resueltas: number;
  escaladas: number;
  tiempoPromedio: string;
  satisfaccion: number;
}

export interface MetricsDay {
  fecha: string;
  web: number;
  whatsapp: number;
  instagram: number;
  tiktok: number;
  app?: number;
}

export interface IntentStat {
  nombre: string;
  count: number;
  porcentaje: number;
}

export interface HourStat {
  hora: string;
  total: number;
}

export interface NavItem {
  path: string;
  label: string;
  audience: AudienceType;
  icon?: string;
}

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';
export type ProductStatus = 'active' | 'draft' | 'archived';
export type OfferType = 'physical' | 'service' | 'hybrid';
export type PriceType = 'fixed' | 'variable' | 'quote_required';
export type ServiceMode = 'onsite' | 'remote' | 'hybrid' | 'not_applicable';
export type OrderStatus =
  | 'new'
  | 'paid'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';
export type OrderKind = 'purchase' | 'booking' | 'quote_request';
export type PaymentStatus = 'pending' | 'paid' | 'partially_paid' | 'refunded' | 'voided';
export type FulfillmentStatus = 'unfulfilled' | 'partial' | 'fulfilled' | 'returned';

export interface ProductVariant {
  id: string;
  sku: string;
  name: string;
  price: number;
  cost: number;
  stock: number;
  reserved: number;
  durationMinutes: number;
  capacity: number;
  deliveryMode: ServiceMode;
  metadata?: Record<string, unknown>;
}

export interface Product {
  id: string;
  title: string;
  brand: string;
  category: string;
  description: string;
  offerType: OfferType;
  priceType: PriceType;
  serviceMode: ServiceMode;
  requiresBooking: boolean;
  requiresShipping: boolean;
  serviceDurationMinutes: number;
  capacity: number;
  fulfillmentNotes: string;
  attributes?: Record<string, unknown>;
  status: ProductStatus;
  images: string[];
  variants: ProductVariant[];
  tags: string[];
  updatedAt: string;
}

export interface InventoryMovement {
  id: string;
  sku: string;
  offerType: OfferType;
  type: 'in' | 'out' | 'adjustment' | 'reservation';
  quantity: number;
  reason: string;
  actor: string;
  createdAt: string;
}

export interface OrderLineItem {
  id: string;
  product: string | null;
  variant: string | null;
  title: string;
  sku: string;
  quantity: number;
  unit_price: number;
  discount: number;
  tax: number;
  offer_type: OfferType;
  properties: Record<string, unknown>;
}

export interface OrderEvent {
  id: string;
  event_type: string;
  message: string;
  actor: string | null;
  actor_name: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface OrderAddress {
  name?: string;
  address1?: string;
  address2?: string;
  city?: string;
  province?: string;
  country?: string;
  zip?: string;
  phone?: string;
}

export interface EcommerceOrder {
  id: string;
  order_number: number;
  display_order_number: string;
  customerName: string;
  customer_name: string;
  contact: string | null;
  contact_name?: string;
  orderKind: OrderKind;
  order_kind: OrderKind;
  channel: 'ecommerce' | 'whatsapp' | 'instagram' | 'web' | 'app';
  status: OrderStatus;
  payment_status: PaymentStatus;
  fulfillment_status: FulfillmentStatus;
  total: number;
  subtotal: number;
  discount_total: number;
  tax_amount: number;
  shipping_cost: number;
  currency: string;
  items: { sku: string; qty: number; unitPrice: number; title: string; offerType: OfferType }[];
  line_items?: OrderLineItem[];
  events?: OrderEvent[];
  scheduled_for?: string;
  scheduledFor?: string;
  service_location?: string;
  serviceLocation?: string;
  fulfillment_summary?: Record<string, unknown>;
  fulfillmentSummary?: Record<string, unknown>;
  shipping_address?: OrderAddress;
  billing_address?: OrderAddress;
  payment_method?: string;
  tags: string[];
  tracking_number?: string;
  notes?: string;
  created_by?: string;
  created_at: string;
  createdAt: string;
  updated_at: string;
  updatedAt: string;
}
