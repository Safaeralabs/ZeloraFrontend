import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useWebSocket } from '../hooks/useWebSocket';
import { AppChatShell } from '../components/appchat/appchat-shell';
import { api } from '../services/api';
import type {
  AppChatInboundPayload,
  AppChatPublicConfig,
  ChatCheckoutCompactPayload,
  ChatCheckoutShippingFormPayload,
  ChatUiPayload,
  MessageItem,
  PublicProductApiItem,
} from '../services/api';
import { mergeMessages } from '../components/appchat/appchat-utils';

const DEFAULT_CONFIG: AppChatPublicConfig = {
  organization_slug: '',
  app_name: 'App Chat',
  welcome_message: 'Hola. En que podemos ayudarte?',
  primary_color: '#1d4ed8',
  accent_color: '#0f172a',
  background_image_url: '',
  background_overlay: 'soft-dark',
  font_family: 'Manrope',
  font_scale: 'md',
  presentation_style: 'bottom_sheet',
  surface_style: 'glass',
  bubble_style: 'rounded',
  user_bubble_color: '#1d4ed8',
  agent_bubble_color: '#ffffff',
  header_logo_url: '',
  launcher_label: 'Abrir soporte',
  page_background_color: '#f7f3eb',
  background_mode: 'soft',
  background_treatment: 'mesh',
  hero_height: 'balanced',
  logo_size: 'md',
  banner_intensity: 'medium',
  chat_density: 'comfortable',
  hero_curve: 'soft',
  carousel_style: 'glass',
  social_visibility: 'auto',
  component_style: 'soft_cards',
  layout_template: 'stack',
  catalog_style: 'grid',
  ticker_enabled: false,
  ticker_text: '',
  show_featured_products: true,
  instagram_url: '',
  tiktok_url: '',
  whatsapp_url: '',
  website_url: '',
  location_url: '',
  handoff_enabled: true,
  public_app_url: '',
};

function parseUiPayload(raw: unknown): ChatUiPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const payload = raw as Record<string, unknown>;
  if (payload.type === 'product_list') {
    if (payload.layout !== 'cards' || typeof payload.title !== 'string') return null;
    if (!Array.isArray(payload.products)) return null;
    return payload as unknown as ChatUiPayload;
  }
  if (payload.type === 'checkout_shipping_form') {
    if (typeof payload.title !== 'string' || !Array.isArray(payload.fields)) return null;
    return payload as unknown as ChatCheckoutShippingFormPayload;
  }
  if (payload.type === 'checkout_compact') {
    if (typeof payload.title !== 'string' || !Array.isArray(payload.fields) || !Array.isArray(payload.cart_items)) return null;
    return payload as unknown as ChatUiPayload;
  }
  if (payload.type === 'order_created') {
    return payload as unknown as ChatUiPayload;
  }
  return null;
}

export function AppChatPublicPage() {
  const { orgSlug = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [config, setConfig] = useState<AppChatPublicConfig>(DEFAULT_CONFIG);
  const [products, setProducts] = useState<PublicProductApiItem[]>([]);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [attachingImage, setAttachingImage] = useState(false);
  const [sessionToken, setSessionToken] = useState('');
  const [isBotTyping, setIsBotTyping] = useState(false);
  const [typingMessage, setTypingMessage] = useState<MessageItem | null>(null);
  const [error, setError] = useState('');
  const [tickerProgress, setTickerProgress] = useState(0);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogQuery, setCatalogQuery] = useState('');
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [placeholderVisible, setPlaceholderVisible] = useState(true);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const catalogScrollerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const deliveredBotIdsRef = useRef<Set<string>>(new Set());
  const pendingBotMessagesRef = useRef<MessageItem[]>([]);
  const botRevealTimeoutRef = useRef<number | null>(null);
  const botTypingIntervalRef = useRef<number | null>(null);
  const shouldAutoScrollRef = useRef(false);
  const processedAddProductRef = useRef('');

  const [sessionId] = useState(() => {
    const key = `zelora_appchat_session_${orgSlug || 'public'}`;
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const next =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `public-app-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(key, next);
    return next;
  });

  const socketPath = orgSlug && sessionId && sessionToken
    ? `/ws/appchat/${orgSlug}/${sessionId}/?session_token=${encodeURIComponent(sessionToken)}`
    : '';
  const { lastMessage } = useWebSocket(socketPath, 'none');

  function getBotReplyDelay(content: string) {
    return Math.max(850, Math.min(2400, 700 + content.trim().length * 18));
  }

  function getBotTypingStep(content: string) {
    return Math.max(20, Math.min(44, 3000 / Math.max(content.trim().length, 1)));
  }

  function clearBotAnimationTimers() {
    if (botRevealTimeoutRef.current) { window.clearTimeout(botRevealTimeoutRef.current); botRevealTimeoutRef.current = null; }
    if (botTypingIntervalRef.current) { window.clearInterval(botTypingIntervalRef.current); botTypingIntervalRef.current = null; }
  }

  function startTypingMessage(message: MessageItem) {
    const fullContent = message.content;
    const step = getBotTypingStep(fullContent);
    let visibleLength = 0;
    let renderCounter = 0;
    setIsBotTyping(false);
    setTypingMessage({ ...message, content: '' });
    botTypingIntervalRef.current = window.setInterval(() => {
      visibleLength = Math.min(visibleLength + 1, fullContent.length);
      renderCounter += 1;
      if (renderCounter % 2 === 0 || visibleLength >= fullContent.length) {
        setTypingMessage({ ...message, content: fullContent.slice(0, visibleLength) });
      }
      if (visibleLength >= fullContent.length) {
        if (botTypingIntervalRef.current) { window.clearInterval(botTypingIntervalRef.current); botTypingIntervalRef.current = null; }
        shouldAutoScrollRef.current = true;
        setMessages((current) => mergeMessages(current, [message]));
        setTypingMessage(null);
        if (pendingBotMessagesRef.current.length > 0) { revealNextBotMessage(); } else { setIsBotTyping(false); }
      }
    }, step);
  }

  function revealNextBotMessage() {
    if (botRevealTimeoutRef.current || botTypingIntervalRef.current || pendingBotMessagesRef.current.length === 0) return;
    setIsBotTyping(true);
    const next = pendingBotMessagesRef.current[0];
    botRevealTimeoutRef.current = window.setTimeout(() => {
      pendingBotMessagesRef.current.shift();
      deliveredBotIdsRef.current.add(next.id);
      botRevealTimeoutRef.current = null;
      startTypingMessage(next);
    }, getBotReplyDelay(next.content));
  }

  function enqueueBotMessages(incoming: MessageItem[]) {
    const fresh = incoming.filter((message) => {
      if (message.role !== 'bot') return false;
      if (deliveredBotIdsRef.current.has(message.id)) return false;
      if (pendingBotMessagesRef.current.some((pending) => pending.id === message.id)) return false;
      return true;
    });
    if (fresh.length === 0) return;
    pendingBotMessagesRef.current.push(...fresh);
    revealNextBotMessage();
  }

  useEffect(() => {
    let isMounted = true;
    async function load() {
      try {
        const data = await api.getPublicAppChatConnection(orgSlug);
        const access = await api.getAppChatSessionAccess(orgSlug, sessionId);
        if (!isMounted) return;
        setConfig(data);
        setSessionToken(access.session_token);
        const catalog = await api.getPublicProducts(orgSlug).catch(() => []);
        if (!isMounted) return;
        setProducts(catalog);
        const conversation = await api.getAppChatConversation(orgSlug, sessionId, access.session_token).catch(() => null);
        if (!isMounted) return;
        if (conversation && conversation.messages.length > 0) {
          deliveredBotIdsRef.current = new Set(conversation.messages.filter((message) => message.role === 'bot').map((message) => message.id));
          setMessages(conversation.messages);
        } else {
          deliveredBotIdsRef.current = new Set(['welcome']);
          setMessages([{ id: 'welcome', role: 'bot', content: data.welcome_message, timestamp: new Date().toISOString() }]);
        }
      } catch (err) {
        if (!isMounted) return;
        setError(err instanceof Error ? err.message : 'No se pudo abrir este chat.');
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    void load();
    return () => { isMounted = false; clearBotAnimationTimers(); };
  }, [orgSlug, sessionId]);

  useEffect(() => {
    if (lastMessage?.type !== 'new_message') return;
    const raw = lastMessage.message as Record<string, unknown>;
    const id = typeof raw.id === 'string' ? raw.id : '';
    const role = typeof raw.role === 'string' ? raw.role : '';
    const content = typeof raw.content === 'string' ? raw.content : '';
    const timestamp = typeof raw.timestamp === 'string' ? raw.timestamp : new Date().toISOString();
    if (!id || !role || !content) return;
    const parsed: MessageItem = {
      id,
      role,
      content,
      timestamp,
      ui_payload: parseUiPayload(raw.ui_payload),
    };
    if (role === 'bot') { enqueueBotMessages([parsed]); return; }
    shouldAutoScrollRef.current = true;
    setMessages((current) => mergeMessages(current, [parsed]));
  }, [lastMessage]);

  useEffect(() => {
    if (!shouldAutoScrollRef.current) return;
    const node = scrollerRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
    shouldAutoScrollRef.current = false;
  }, [messages, isBotTyping]);

  useEffect(() => {
    if (!config.ticker_enabled || !config.ticker_text) {
      setTickerProgress(0);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const duration = 8000;
    function tick(now: number) {
      setTickerProgress(((now - start) % duration) / duration);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [config.ticker_enabled, config.ticker_text]);

  useEffect(() => {
    if (!catalogOpen) return;
    catalogScrollerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [catalogOpen]);

  const inputPlaceholders = useMemo(() => {
    const first = products[0]?.title;
    const second = products[1]?.title;
    return [
      'Escribe tu mensaje',
      first ? `Por ejemplo: ${first}` : 'Escribe aqui',
      second ? `Tambien puedes preguntar por ${second}` : 'Puedes hacer una pregunta si quieres',
      'Estoy aqui',
    ];
  }, [products]);

  const cartSummary = useMemo<ChatCheckoutCompactPayload | null>(() => {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const payload = messages[index]?.ui_payload;
      if (!payload) continue;
      if (payload.type === 'checkout_compact') return payload;
      // Cart snapshots (sent after cart mutations) are newer truth than any
      // older checkout_compact payload further up the conversation.
      const snapshot = payload.type === 'cart_update'
        ? payload
        : payload.type === 'product_list'
          ? payload.cart_snapshot
          : undefined;
      if (snapshot) {
        if (!snapshot.cart_items?.length) return null;
        return {
          type: 'checkout_compact',
          title: 'Carrito',
          submit_label: '',
          currency: snapshot.currency || 'COP',
          cart_items: snapshot.cart_items,
          total: snapshot.total || 0,
          country_code: 'CO',
          blocked_zones: [],
          fields: [],
          initial_values: {},
          required_fields: [],
        };
      }
    }
    return null;
  }, [messages]);

  // Cart lock is driven by the backend's structural `order_created` signal, not
  // by pattern-matching the agent's reply. The server also hard-blocks any
  // mutation once an order exists, so this is purely the UI reflecting truth.
  const cartLocked = useMemo(
    () => messages.some((message) => message.ui_payload?.type === 'order_created'),
    [messages]
  );

  useEffect(() => {
    if (input.trim()) return;
    const timer = window.setInterval(() => {
      setPlaceholderVisible(false);
      window.setTimeout(() => {
        setPlaceholderIndex((current) => (current + 1) % inputPlaceholders.length);
        setPlaceholderVisible(true);
      }, 520);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [input, inputPlaceholders.length]);

  useEffect(() => {
    const prefill = searchParams.get('prefill')?.trim();
    if (!prefill) return;
    setCatalogOpen(false);
    setInput(prefill);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(prefill.length, prefill.length);
    });
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const addProductId = searchParams.get('addProductId')?.trim();
    if (!addProductId || !sessionToken || sending) return;
    if (processedAddProductRef.current === addProductId) return;
    const product = products.find((item) => item.id === addProductId);
    if (!product) return;
    processedAddProductRef.current = addProductId;
    setCatalogOpen(false);
    void sendMessage({
      messageText: `Agrega ${product.title} al carrito.`,
      structuredPayload: {
        interactive: {
          action: 'select_product',
          product_id: product.id,
        },
      },
    });
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('addProductId');
    setSearchParams(nextParams, { replace: true });
  }, [products, searchParams, sending, sessionToken, setSearchParams]);

  async function sendMessage(options?: {
    messageText?: string;
    structuredPayload?: AppChatInboundPayload['structured_payload'];
    mediaUrl?: string;
    mediaType?: string;
  }) {
    const message = options?.messageText?.trim() || input.trim() || (options?.mediaUrl ? 'Te comparto una foto' : '');
    if (!message || sending) return;
    const optimistic: MessageItem = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: message,
      timestamp: new Date().toISOString(),
      media_url: options?.mediaUrl,
      media_type: options?.mediaType,
    };
    shouldAutoScrollRef.current = true;
    setMessages((current) => [...current, optimistic]);
    setInput('');
    setError('');
    setSending(true);
    setIsBotTyping(true);
    try {
      const response = await api.sendAppChatMessage({
        organization_slug: orgSlug,
        session_id: sessionId,
        session_token: sessionToken,
        message,
        media_url: options?.mediaUrl,
        media_type: options?.mediaType,
        platform: 'unknown',
        structured_payload: options?.structuredPayload,
      });
      setMessages((current) => {
        const withoutOptimistic = current.filter((item) => item.id !== optimistic.id);
        const nonBot = response.messages.filter((item) => item.role !== 'bot');
        return nonBot.length > 0 ? mergeMessages(withoutOptimistic, nonBot) : withoutOptimistic;
      });
      const botMessages = response.messages.filter((item) => item.role === 'bot');
      if (botMessages.length > 0) enqueueBotMessages(botMessages);
      else if (pendingBotMessagesRef.current.length === 0) setIsBotTyping(false);
    } catch (err) {
      setMessages((current) => current.filter((item) => item.id !== optimistic.id));
      setError(err instanceof Error ? err.message : 'No se pudo enviar el mensaje.');
      setIsBotTyping(false);
      setTypingMessage(null);
      clearBotAnimationTimers();
    } finally {
      setSending(false);
    }
  }

  async function attachImage(file: File) {
    if (sending || attachingImage || !sessionToken) return;
    setError('');
    setAttachingImage(true);
    try {
      const upload = await api.uploadAppChatCustomerMedia(orgSlug, sessionId, sessionToken, file);
      setCatalogOpen(false);
      await sendMessage({ mediaUrl: upload.url, mediaType: upload.content_type });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar la foto.');
    } finally {
      setAttachingImage(false);
    }
  }

  function openCatalog() {
    setCatalogOpen(true);
  }

  function askAboutProduct(product: PublicProductApiItem) {
    const prompt = `Me interesa ${product.title}. Quiero saber si me conviene, precio y disponibilidad.`;
    setCatalogOpen(false);
    setInput(prompt);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(prompt.length, prompt.length);
    });
  }

  function addProductToCart(product: PublicProductApiItem) {
    setCatalogOpen(false);
    void sendMessage({
      messageText: `Agrega ${product.title} al carrito.`,
      structuredPayload: {
        interactive: {
          action: 'select_product',
          product_id: product.id,
        },
      },
    });
  }

  function submitShippingForm(data: Partial<Record<'full_name' | 'phone' | 'email' | 'identification_number' | 'payment_method' | 'city' | 'address_line1' | 'address_line2' | 'postal_code' | 'reference', string>>) {
    setCatalogOpen(false);
    void sendMessage({
      messageText: 'Comparto mis datos de envio.',
      structuredPayload: {
        interactive: {
          action: 'submit_shipping_form',
          data,
        },
      },
    });
  }

  function submitCompactCheckout(data: Partial<Record<'full_name' | 'phone' | 'email' | 'identification_number' | 'payment_method' | 'city' | 'address_line1' | 'address_line2' | 'postal_code' | 'reference', string>>) {
    setCatalogOpen(false);
    void sendMessage({
      messageText: 'Confirmo mi pedido.',
      structuredPayload: {
        interactive: {
          action: 'submit_compact_checkout',
          data,
        },
      },
    });
  }

  function confirmOrder() {
    setCatalogOpen(false);
    void sendMessage({
      messageText: 'Si, confirmo mi pedido.',
    });
  }

  function removeCartItem(productId: string, title: string) {
    if (cartLocked) return;
    const safeProductId = String(productId || '').trim();
    if (!safeProductId) return;
    const safeTitle = String(title || '').trim();
    setCatalogOpen(false);
    void sendMessage({
      messageText: safeTitle
        ? `Quiero quitar ${safeTitle} del carrito.`
        : 'Quiero quitar este producto del carrito.',
      structuredPayload: {
        interactive: {
          action: 'remove_cart_item',
          product_id: safeProductId,
        },
      },
    });
  }

  if (loading) {
    return <div className="flex min-h-dvh items-center justify-center bg-[rgba(17,17,16,0.06)] text-ink-600">Cargando chat...</div>;
  }

  if (error && !messages.length) {
    return <div className="flex min-h-dvh items-center justify-center bg-[rgba(17,17,16,0.06)] px-6 text-center text-ink-600">{error}</div>;
  }

  return (
    <div className="h-dvh overflow-hidden">
      <AppChatShell
        config={config}
        products={products}
        orgSlug={orgSlug}
        messages={messages}
        typingMessage={typingMessage}
        isBotTyping={isBotTyping}
        error={error}
        tickerProgress={tickerProgress}
        catalogOpen={catalogOpen}
        catalogQuery={catalogQuery}
        input={input}
        sending={sending}
        placeholder={inputPlaceholders[placeholderIndex] || 'Escribe tu mensaje'}
        placeholderVisible={placeholderVisible}
        scrollerRef={scrollerRef}
        catalogScrollerRef={catalogScrollerRef}
        inputRef={inputRef}
        onInputChange={setInput}
        onSend={() => void sendMessage()}
        onAttachImage={(file) => void attachImage(file)}
        attachingImage={attachingImage}
        onQuickReply={(text) => void sendMessage({ messageText: text })}
        onOpenCatalog={openCatalog}
        onCloseCatalog={() => setCatalogOpen(false)}
        onCatalogQueryChange={setCatalogQuery}
        onAskAbout={askAboutProduct}
        onAddToCart={addProductToCart}
        onSubmitShippingForm={submitShippingForm}
        onSubmitCompactCheckout={submitCompactCheckout}
        onConfirmOrder={confirmOrder}
        onRemoveCartItem={removeCartItem}
        cartSummary={cartSummary}
        cartLocked={cartLocked}
        surfaceHeight="100dvh"
      />
    </div>
  );
}
