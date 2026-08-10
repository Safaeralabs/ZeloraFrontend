import type { CSSProperties, RefObject } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, ChevronDown, ChevronUp, ShoppingBag } from 'lucide-react';
import type { AppChatPublicConfig, ChatCheckoutCompactPayload, MessageItem, PublicProductApiItem } from '../../services/api';
import { AppChatCatalogPanel } from './appchat-catalog-grid';
import { AppChatChatInput } from './appchat-chat-input';
import { AppChatMessageList } from './appchat-message-list';
import {
  buildTickerLoop,
  getBackgroundFill,
  getCategoryOptions,
  getComponentSkin,
  getFontStack,
  getPromoCardImage,
  getPromoCards,
  getSocialItems,
  normalizeLayoutTemplate,
} from './appchat-utils';

const WELCOME_MESSAGE_ID = '__appchat_welcome__';

function buildQuickReplies(categoryOptions: string[]) {
  const chips = ['Ver catálogo'];
  chips.push(...categoryOptions.slice(0, 2));
  chips.push('Envíos');
  return chips;
}

type AppChatShellProps = {
  config: AppChatPublicConfig;
  products: PublicProductApiItem[];
  orgSlug: string;
  messages: MessageItem[];
  typingMessage: MessageItem | null;
  isBotTyping: boolean;
  error?: string;
  tickerProgress: number;
  catalogOpen: boolean;
  catalogQuery: string;
  input: string;
  sending: boolean;
  placeholder: string;
  placeholderVisible: boolean;
  scrollerRef: RefObject<HTMLDivElement | null>;
  catalogScrollerRef: RefObject<HTMLDivElement | null>;
  inputRef: RefObject<HTMLInputElement | null>;
  onInputChange: (value: string) => void;
  onSend: () => void;
  onAttachImage?: (file: File) => void;
  attachingImage?: boolean;
  onOpenCatalog: () => void;
  onCloseCatalog: () => void;
  onCatalogQueryChange: (value: string) => void;
  onQuickReply?: (text: string) => void;
  onAskAbout: (product: PublicProductApiItem) => void;
  onAddToCart?: (product: PublicProductApiItem) => void;
  onSubmitShippingForm?: (data: Partial<Record<'full_name' | 'phone' | 'email' | 'identification_number' | 'city' | 'address_line1' | 'address_line2' | 'postal_code' | 'reference', string>>) => void;
  onSubmitCompactCheckout?: (data: Partial<Record<'full_name' | 'phone' | 'email' | 'identification_number' | 'city' | 'address_line1' | 'address_line2' | 'postal_code' | 'reference', string>>) => void;
  onConfirmOrder?: () => void;
  onRemoveCartItem?: (productId: string, title: string) => void;
  cartSummary?: ChatCheckoutCompactPayload | null;
  cartLocked?: boolean;
  onHeroClick?: () => void;
  onAvatarClick?: () => void;
  surfaceHeight: string;
  phoneClassName?: string;
  phoneStyle?: CSSProperties;
};

export function AppChatShell({
  config,
  products,
  orgSlug,
  messages,
  typingMessage,
  isBotTyping,
  error,
  tickerProgress,
  catalogOpen,
  catalogQuery,
  input,
  sending,
  placeholder,
  placeholderVisible,
  scrollerRef,
  catalogScrollerRef,
  inputRef,
  onInputChange,
  onSend,
  onAttachImage,
  attachingImage = false,
  onOpenCatalog,
  onCloseCatalog,
  onCatalogQueryChange,
  onQuickReply,
  onAskAbout,
  onAddToCart,
  onSubmitShippingForm,
  onSubmitCompactCheckout,
  onConfirmOrder,
  onRemoveCartItem,
  cartSummary,
  cartLocked = false,
  onHeroClick,
  onAvatarClick,
  surfaceHeight,
  phoneClassName = '',
  phoneStyle,
}: AppChatShellProps) {
  const [cartOpen, setCartOpen] = useState(false);
  const [cartPulse, setCartPulse] = useState(false);

  useEffect(() => {
    if (!cartSummary || !cartSummary.cart_items?.length) {
      setCartOpen(false);
      return;
    }
    setCartPulse(true);
    const timeoutId = window.setTimeout(() => setCartPulse(false), 900);
    return () => window.clearTimeout(timeoutId);
  }, [cartSummary]);

  // Conversation mode: once the customer starts chatting, collapse the brand
  // header (hero + logo + carousel) so the conversation owns the screen.
  // Re-collapses on every new outbound message; the customer can peek at the
  // full profile again via the compact header, then it tucks away on send.
  const userMessageCount = useMemo(
    () => messages.reduce((acc, message) => acc + (message.role === 'user' ? 1 : 0), 0),
    [messages]
  );
  const [collapsed, setCollapsed] = useState(userMessageCount > 0);
  const prevUserMessageCount = useRef(userMessageCount);
  useEffect(() => {
    if (userMessageCount > prevUserMessageCount.current) setCollapsed(true);
    prevUserMessageCount.current = userMessageCount;
  }, [userMessageCount]);

  // Opening the catalog always collapses the portada first — otherwise the
  // panel's top offset stacks on top of the (still expanded) identity block
  // and the product grid is left with barely any height to show info in.
  useEffect(() => {
    if (catalogOpen) setCollapsed(true);
  }, [catalogOpen]);

  const [categoryFilter, setCategoryFilter] = useState('');
  const categoryOptions = useMemo(() => getCategoryOptions(products), [products]);

  const filteredProducts = useMemo(() => {
    const query = catalogQuery.trim().toLowerCase();
    const sorted = [...products].sort((a, b) => {
      const aIn = a.variants.some((v) => (v.stock ?? 0) - (v.reserved ?? 0) > 0);
      const bIn = b.variants.some((v) => (v.stock ?? 0) - (v.reserved ?? 0) > 0);
      if (aIn !== bIn) return aIn ? -1 : 1;
      return a.title.localeCompare(b.title);
    });
    const byCategory = categoryFilter
      ? sorted.filter((product) => (product.category || '').trim().toLowerCase() === categoryFilter.toLowerCase())
      : sorted;
    if (!query) return byCategory;
    return byCategory.filter((product) => {
      const haystack = [product.title, product.brand, product.category, ...(product.tags || []), ...(product.variants || []).map((v) => v.name)]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [catalogQuery, categoryFilter, products]);

  const quickReplies = useMemo(() => buildQuickReplies(categoryOptions), [categoryOptions]);

  const displayMessages = useMemo<MessageItem[]>(() => {
    if (messages.length > 0 || !config.welcome_message) return messages;
    return [{
      id: WELCOME_MESSAGE_ID,
      role: 'assistant',
      content: config.welcome_message,
      timestamp: new Date().toISOString(),
    }];
  }, [config.welcome_message, messages]);

  function handleQuickReply(text: string) {
    if (text === 'Ver catálogo') {
      onOpenCatalog();
      return;
    }
    onQuickReply?.(text);
  }

  const productHrefMap = useMemo(
    () => new Map<string, PublicProductApiItem>(products.map((product) => [`/shop/${orgSlug}/${product.id}`, product])),
    [orgSlug, products]
  );

  const socialItems = useMemo(() => getSocialItems(config), [config]);
  const layoutTemplate = normalizeLayoutTemplate(config.layout_template);
  const skin = getComponentSkin(config.component_style, config.primary_color, config.accent_color, config.page_background_color);
  const shellBackground = getBackgroundFill(config.background_mode, config.background_treatment, config.page_background_color, config.primary_color, config.accent_color);
  const heroBackground = config.background_image_url
    ? `linear-gradient(180deg, rgba(17,24,39,0.05), rgba(17,24,39,0.24)), url(${config.background_image_url})`
    : `linear-gradient(160deg, ${config.primary_color}22, ${config.accent_color}14 58%, rgba(255,255,255,0.94) 100%)`;

  const heroHeight = config.hero_height === 'immersive' ? 188 : config.hero_height === 'compact' ? 154 : 172;
  const logoSize = config.logo_size === 'lg' ? 108 : config.logo_size === 'sm' ? 84 : 96;
  const bannerHeight = config.banner_intensity === 'bold' ? 86 : config.banner_intensity === 'soft' ? 68 : 76;
  const bannerTextSize = config.banner_intensity === 'bold' ? '2.8' : config.banner_intensity === 'soft' ? '2.1' : '2.45';
  const bannerTextOpacity = config.banner_intensity === 'bold' ? '0.82' : config.banner_intensity === 'soft' ? '0.62' : '0.72';
  const fontSize = config.font_scale === 'lg' ? '15px' : config.font_scale === 'sm' ? '12px' : '14px';
  const productCardWidth = config.chat_density === 'compact' ? 70 : 78;
  const messageGap = config.chat_density === 'compact' ? 'gap-2' : 'gap-2.5';
  const bubblePadding = config.chat_density === 'compact' ? 'px-3 py-2.5' : 'px-3.5 py-3';
  const bubbleRadius = config.chat_density === 'compact' ? 'rounded-[16px]' : 'rounded-[18px]';
  const bubbleTextClass = config.chat_density === 'compact' ? 'text-[0.88em] leading-[1.38]' : 'text-[0.92em] leading-[1.48]';
  const inputHeightClass = config.chat_density === 'compact' ? 'h-10 text-[13px]' : 'h-11 text-[14px]';
  const curveHeight = config.hero_curve === 'deep' ? 'h-20' : config.hero_curve === 'sharp' ? 'h-12' : 'h-16';
  const curveRadius = config.hero_curve === 'deep' ? 'rounded-t-[115%]' : config.hero_curve === 'sharp' ? 'rounded-t-[82%]' : 'rounded-t-[100%]';
  const carouselCardClass = config.carousel_style === 'editorial'
    ? 'rounded-[18px] border border-[rgba(17,17,16,0.05)] shadow-[0_12px_24px_rgba(15,23,42,0.08)]'
    : config.carousel_style === 'compact'
      ? 'rounded-[11px] border border-[rgba(17,17,16,0.06)] shadow-[0_4px_10px_rgba(15,23,42,0.035)]'
      : 'rounded-[15px] border border-[rgba(17,17,16,0.06)] shadow-[0_5px_14px_rgba(15,23,42,0.03)]';
  const tickerLoop = buildTickerLoop(config.ticker_text);
  const primaryTickerOffset = `${40 - tickerProgress * 100}%`;
  const secondaryTickerOffset = `${140 - tickerProgress * 100}%`;
  const storeButtonClass =
    config.component_style === 'neo_brutalism'
      ? 'border-2 border-[#111110] shadow-[4px_4px_0_#111110]'
      : config.component_style === 'outline_minimal'
        ? 'border border-[rgba(17,17,16,0.18)] shadow-none'
        : config.component_style === 'glass'
          ? 'border border-white/70 shadow-[0_10px_24px_rgba(15,23,42,0.08)] backdrop-blur-md'
          : 'border border-[rgba(17,17,16,0.08)] shadow-[0_10px_24px_rgba(15,23,42,0.06)]';
  const messageListProps = {
    messages: displayMessages,
    typingMessage,
    isBotTyping,
    scrollerRef,
    messageGap,
    fontSize,
    bubbleRadius,
    bubblePadding,
    bubbleTextClass,
    productHrefMap,
    config,
    orgSlug,
    onSubmitShippingForm,
    onSubmitCompactCheckout,
    onConfirmOrder,
  };

  const quickReplyRow = messages.length === 0 && quickReplies.length > 0 ? (
    <div className="flex flex-wrap gap-1.5 pb-2.5">
      {quickReplies.map((label) => (
        <button
          key={label}
          type="button"
          onClick={() => handleQuickReply(label)}
          className="rounded-full border border-[rgba(17,17,16,0.10)] bg-white px-3 py-1.5 text-[10.5px] font-semibold text-ink-700 transition hover:bg-[rgba(17,17,16,0.04)]"
        >
          {label}
        </button>
      ))}
    </div>
  ) : null;

  const chatInputProps = {
    input,
    sending,
    inputRef,
    inputHeightClass,
    componentStyle: config.component_style,
    primaryColor: config.primary_color,
    placeholder,
    placeholderVisible,
    onChange: onInputChange,
    onSend,
    onAttachImage,
    attachingImage,
  };

  const cartItemCount = (cartSummary?.cart_items || []).reduce((acc, item) => acc + Number(item.qty || 0), 0);
  const cartTotalLabel = `$${Math.round(cartSummary?.total || 0).toLocaleString()} ${cartSummary?.currency || 'COP'}`;
  const cartWidget = cartSummary ? (
    <div className="pointer-events-none absolute bottom-16 right-3 z-[22]">
      {cartOpen ? (
        <div className="pointer-events-auto mb-2 w-[292px] overflow-hidden rounded-2xl border border-[rgba(17,17,16,0.10)] bg-white/96 shadow-[0_22px_44px_rgba(15,23,42,0.2)] backdrop-blur-md">
          <div className="bg-gradient-to-r from-[rgba(29,78,216,0.08)] via-[rgba(14,165,233,0.07)] to-[rgba(16,185,129,0.08)] px-3 py-2.5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-700">Carrito</p>
                <p className="mt-0.5 text-[10px] text-ink-500">{cartItemCount} item(s) - {cartTotalLabel}</p>
              </div>
              {cartLocked ? (
                <span className="rounded-full border border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.14)] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.09em] text-emerald-700">
                  Confirmado
                </span>
              ) : null}
            </div>
          </div>
          <div className="px-3 pt-2">
            {cartLocked ? (
              <p className="rounded-lg border border-[rgba(16,185,129,0.2)] bg-[rgba(16,185,129,0.08)] px-2.5 py-1.5 text-[10px] font-medium text-emerald-700">
                Pedido confirmado. Ya no puedes quitar productos de este carrito.
              </p>
            ) : null}
          </div>
          <div className="flex items-center justify-between px-3 py-2">
            <button
              type="button"
              onClick={() => setCartOpen(false)}
              className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-ink-500 transition hover:bg-[rgba(17,17,16,0.06)]"
            >
              Cerrar
            </button>
            <span className="text-[10px] font-medium text-ink-400">Resumen rapido</span>
          </div>
          <div className="max-h-[186px] space-y-2 overflow-y-auto px-3 pb-2">
            {cartSummary.cart_items.map((item, index) => (
              <div
                key={`${item.product_id || item.title}-${index}`}
                className="rounded-xl border border-[rgba(17,17,16,0.08)] bg-[linear-gradient(155deg,rgba(255,255,255,0.92),rgba(248,250,252,0.9))] px-2.5 py-2.5"
              >
                <p className="line-clamp-2 text-[12px] font-semibold text-ink-800">{item.title}</p>
                <div className="mt-1 flex items-center justify-between text-[11px] text-ink-500">
                  <span className="rounded-full bg-[rgba(17,17,16,0.06)] px-2 py-0.5 font-semibold">x{item.qty}</span>
                  <span className="font-semibold text-ink-900">${Math.round(item.subtotal || 0).toLocaleString()}</span>
                </div>
                {onRemoveCartItem ? (
                  <div className="mt-1.5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (cartLocked) return;
                        // Close the cart so the user lands back in the conversation,
                        // where the agent's reply about the removal appears.
                        setCartOpen(false);
                        onRemoveCartItem(item.product_id, item.title);
                      }}
                      disabled={cartLocked}
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition ${
                        cartLocked
                          ? 'cursor-not-allowed border-[rgba(148,163,184,0.4)] bg-slate-100 text-slate-400'
                          : 'border-[rgba(220,38,38,0.25)] bg-red-50 text-red-700 hover:bg-red-100'
                      }`}
                    >
                      {cartLocked ? 'Bloqueado' : 'Quitar'}
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
          <div className="border-t border-[rgba(17,17,16,0.08)] px-3 pb-2 pt-2">
            <p className="text-[12px] font-semibold text-ink-900">Total: {cartTotalLabel}</p>
          </div>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setCartOpen((open) => !open)}
        className={`pointer-events-auto relative flex h-11 w-11 items-center justify-center rounded-full border border-[rgba(17,17,16,0.12)] bg-white text-ink-800 shadow-[0_10px_24px_rgba(15,23,42,0.16)] transition hover:-translate-y-0.5 ${cartPulse ? 'animate-bounce' : ''}`}
        aria-label="Abrir carrito"
      >
        <ShoppingBag size={16} />
        <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">
          {cartItemCount}
        </span>
      </button>
    </div>
  ) : null;

  const identityBlock = (
    <div className={layoutTemplate === 'split' ? 'text-left' : 'text-center'}>
      <p className="text-[1.76rem] font-semibold tracking-[-0.06em] text-ink-950">{config.app_name}</p>
      <p className="mt-2 text-[10px] uppercase tracking-[0.3em] text-ink-400">{config.launcher_label || 'Virtual Store'}</p>
    </div>
  );

  const socialRow = socialItems.length > 0 ? (
    <div className={`flex items-center gap-3 text-ink-500 ${layoutTemplate === 'split' ? 'justify-start' : 'justify-center'}`}>
      {socialItems.map((item, index) => (
        <a
          key={`${item.href}-${index}`}
          href={item.href}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${skin.social}`}
          style={skin.socialStyle}
        >
          {item.icon}
        </a>
      ))}
    </div>
  ) : null;

  const featuredBlock = config.show_featured_products && getPromoCards(products).length > 0 ? (
    <div className="mt-4 -mx-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex gap-1.5">
        {getPromoCards(products).map((product, index) => (
          <a
            key={product.id}
            href={`/shop/${orgSlug}/${product.id}`}
            className={`group shrink-0 overflow-hidden ${carouselCardClass} ${skin.card}`}
            style={{ ...skin.cardStyle, width: `${productCardWidth}px` }}
          >
            <img
              src={getPromoCardImage(product, index)}
              alt={product.title}
              className="aspect-[0.74] h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
            />
          </a>
        ))}
        <button
          type="button"
          onClick={onOpenCatalog}
          aria-label="Ver tienda"
          className="relative flex h-[30px] w-[30px] shrink-0 items-center justify-center self-center rounded-full border border-[rgba(17,17,16,0.16)] text-ink-700 transition hover:opacity-90"
        >
          <span className="pointer-events-none absolute inset-0 animate-shop-ring rounded-full border border-[rgba(17,17,16,0.35)] motion-reduce:animate-none" />
          <ShoppingBag size={13} className="relative animate-shop-hint motion-reduce:animate-none" />
        </button>
      </div>
    </div>
  ) : null;

  const miniStoreButton = !config.show_featured_products ? (
    <div className={`mt-3 flex ${layoutTemplate === 'split' ? 'justify-start' : 'justify-center'}`}>
      <button
        type="button"
        onClick={onOpenCatalog}
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] transition hover:opacity-95 ${storeButtonClass}`}
        style={{ color: config.primary_color }}
      >
        <ShoppingBag size={12} />
        Ver tienda
      </button>
    </div>
  ) : null;

  const logoEl = config.header_logo_url ? (
    <img
      src={config.header_logo_url}
      alt={config.app_name}
      className="rounded-full border-[6px] object-cover shadow-[0_16px_30px_rgba(15,23,42,0.14)]"
      style={{
        height: `${logoSize}px`,
        width: `${logoSize}px`,
        borderColor: config.page_background_color,
        backgroundColor: config.page_background_color,
      }}
    />
  ) : (
    <div
      className="flex items-center justify-center rounded-full border-[6px] font-semibold tracking-[-0.08em] shadow-[0_16px_30px_rgba(15,23,42,0.14)]"
      style={{
        color: config.accent_color,
        height: `${logoSize}px`,
        width: `${logoSize}px`,
        fontSize: logoSize >= 108 ? '1.9rem' : logoSize <= 84 ? '1.45rem' : '1.7rem',
        borderColor: config.page_background_color,
        backgroundColor: config.page_background_color,
      }}
    >
      {config.app_name.slice(0, 4).toUpperCase()}
    </div>
  );

  const compactLogoEl = config.header_logo_url ? (
    <img
      src={config.header_logo_url}
      alt={config.app_name}
      className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-[rgba(17,17,16,0.06)]"
    />
  ) : (
    <div
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tracking-[-0.04em]"
      style={{ color: config.accent_color, backgroundColor: `${config.primary_color}18` }}
    >
      {config.app_name.slice(0, 2).toUpperCase()}
    </div>
  );

  const compactHeader = (
    <div
      className="relative z-10 flex shrink-0 items-center gap-2.5 px-4"
      style={{ height: '58px', backgroundColor: config.page_background_color, borderBottom: '1px solid rgba(17,17,16,0.06)' }}
    >
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        aria-label="Ver portada"
      >
        {compactLogoEl}
        <span className="min-w-0">
          <span className="block truncate text-[14px] font-semibold tracking-[-0.02em] text-ink-950">{config.app_name}</span>
          <span className="block truncate text-[9px] uppercase tracking-[0.24em] text-ink-400">{config.launcher_label || 'Virtual Store'}</span>
        </span>
      </button>
      <button
        type="button"
        onClick={onOpenCatalog}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[rgba(17,17,16,0.08)] bg-white/70 transition hover:bg-white"
        style={{ color: config.primary_color }}
        aria-label="Ver tienda"
      >
        <ShoppingBag size={15} />
      </button>
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-400 transition hover:bg-[rgba(17,17,16,0.05)]"
        aria-label="Expandir portada"
      >
        <ChevronDown size={16} />
      </button>
    </div>
  );

  const minimizeButton = userMessageCount > 0 && !collapsed ? (
    <button
      type="button"
      onClick={() => setCollapsed(true)}
      className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-[rgba(17,17,16,0.08)] bg-white/85 text-ink-500 shadow-[0_6px_16px_rgba(15,23,42,0.12)] backdrop-blur-sm transition hover:bg-white"
      aria-label="Contraer portada"
    >
      <ChevronUp size={15} />
    </button>
  ) : null;

  const chatZoneClass = collapsed
    ? 'flex min-h-0 flex-1 flex-col overflow-hidden'
    : 'mt-4 flex min-h-0 flex-1 flex-col overflow-hidden border-t border-[rgba(17,17,16,0.05)] pt-4';

  if (layoutTemplate === 'triptych') {
    const stripItems = products.length === 0
      ? (new Array(12).fill(null) as null[])
      : [...products, ...products, ...products].slice(0, 14);

    return (
      <div style={{ background: shellBackground, fontFamily: getFontStack(config.font_family), height: surfaceHeight }}>
        <div className={`relative mx-auto w-full max-w-[430px] overflow-hidden ${phoneClassName}`.trim()} style={{ backgroundColor: config.page_background_color, height: surfaceHeight, ...phoneStyle }}>
          <div
            className="absolute inset-x-0 top-0 overflow-hidden"
            style={{ height: heroHeight, backgroundImage: heroBackground, backgroundRepeat: 'no-repeat', backgroundSize: config.background_image_url ? 'cover' : undefined, backgroundPosition: 'center', zIndex: 0 }}
          >
            {config.ticker_enabled && config.ticker_text ? (
              <svg viewBox="0 0 100 24" className="pointer-events-none absolute inset-x-0 bottom-[-1px] z-10 w-full" style={{ height: `${bannerHeight}px` }} preserveAspectRatio="none" aria-hidden="true">
                <defs><path id="appchatTickerArcT" d="M 4 15 Q 50 1 96 15" /></defs>
                <path d="M 0 24 Q 50 -1 100 24 L 100 24 L 0 24 Z" fill={config.page_background_color} fillOpacity="0.98" />
                <text fill={`rgba(17,17,16,${bannerTextOpacity})`} fontSize={bannerTextSize} fontWeight="600" letterSpacing="0.35"><textPath href="#appchatTickerArcT" startOffset={primaryTickerOffset}>{tickerLoop}</textPath></text>
                <text fill={`rgba(17,17,16,${bannerTextOpacity})`} fontSize={bannerTextSize} fontWeight="600" letterSpacing="0.35"><textPath href="#appchatTickerArcT" startOffset={secondaryTickerOffset}>{tickerLoop}</textPath></text>
              </svg>
            ) : null}
            <div className={`absolute inset-x-0 bottom-[-1px] ${curveHeight} ${curveRadius}`} style={{ backgroundColor: config.page_background_color }} />
          </div>

          <div className="absolute left-0 top-0 overflow-hidden" style={{ width: '22%', bottom: '52px', zIndex: 2 }}>
            <div className="flex flex-col">
              {stripItems.map((product, i) => product ? (
                <a key={`ls-${i}`} href={`/shop/${orgSlug}/${product.id}`} className="block w-full shrink-0 overflow-hidden">
                  <img src={getPromoCardImage(product, i)} alt={product.title} className="aspect-[0.72] w-full object-cover" />
                </a>
              ) : (
                <div key={`ls-${i}`} className="aspect-[0.72] w-full shrink-0" style={{ backgroundColor: `${config.primary_color}14` }} />
              ))}
            </div>
          </div>

          <div className="absolute right-0 top-0 overflow-hidden" style={{ width: '22%', bottom: '52px', zIndex: 2 }}>
            <div className="flex flex-col" style={{ marginTop: '-22%' }}>
              {[...stripItems].reverse().map((product, i) => product ? (
                <a key={`rs-${i}`} href={`/shop/${orgSlug}/${product.id}`} className="block w-full shrink-0 overflow-hidden">
                  <img src={getPromoCardImage(product, i)} alt={product.title} className="aspect-[0.72] w-full object-cover" />
                </a>
              ) : (
                <div key={`rs-${i}`} className="aspect-[0.72] w-full shrink-0" style={{ backgroundColor: `${config.accent_color}14` }} />
              ))}
            </div>
          </div>

          <button type="button" onClick={onOpenCatalog} className="absolute left-0 top-0 z-[15] flex items-center justify-center" style={{ width: '22%', height: '52px' }} aria-label="Ver tienda">
            <span className="flex h-8 w-8 items-center justify-center rounded-full shadow-sm backdrop-blur-sm" style={{ backgroundColor: `${config.page_background_color}cc` }}>
              <ShoppingBag size={13} style={{ color: config.primary_color }} />
            </span>
          </button>

          <div className="pointer-events-none absolute z-[12] flex -translate-y-1/2 justify-center" style={{ top: `${heroHeight}px`, left: '22%', right: '22%' }}>
            {logoEl}
          </div>

          <div className="absolute z-[5] flex flex-col overflow-hidden" style={{ left: '22%', right: '22%', top: `${heroHeight}px`, bottom: '52px', backgroundColor: config.page_background_color, paddingTop: `${Math.max(logoSize / 2 + 8, 48)}px` }}>
            <div className="px-3">
              <div className="text-center">
                <p className="text-[1.15rem] font-semibold leading-tight tracking-[-0.06em] text-ink-950">{config.app_name}</p>
                <p className="mt-1 text-[8.5px] uppercase tracking-[0.28em] text-ink-400">{config.launcher_label || 'Virtual Store'}</p>
              </div>
              {socialItems.length > 0 ? (
                <div className="mt-2.5 flex items-center justify-center gap-2">
                  {socialItems.map((item, index) => (
                    <a key={`${item.href}-${index}`} href={item.href} target="_blank" rel="noreferrer" className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${skin.social}`} style={skin.socialStyle}>
                      {item.icon}
                    </a>
                  ))}
                </div>
              ) : null}
              {!config.show_featured_products ? (
                <div className="mt-2.5 flex justify-center">
                  <button type="button" onClick={onOpenCatalog} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] transition hover:opacity-90 ${storeButtonClass}`} style={{ color: config.primary_color }}>
                    <ShoppingBag size={10} />
                    Ver tienda
                  </button>
                </div>
              ) : null}
              {config.show_featured_products && getPromoCards(products).length > 0 ? (
                <div className="mt-2.5 -mx-3 overflow-x-auto px-3 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <div className="flex gap-1">
                    {getPromoCards(products).map((product, index) => (
                      <a key={product.id} href={`/shop/${orgSlug}/${product.id}`} className={`group shrink-0 overflow-hidden ${carouselCardClass} ${skin.card}`} style={{ ...skin.cardStyle, width: `${productCardWidth - 14}px` }}>
                        <img src={getPromoCardImage(product, index)} alt={product.title} className="aspect-[0.74] h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]" />
                      </a>
                    ))}
                    <button
                      type="button"
                      onClick={onOpenCatalog}
                      aria-label="Ver tienda"
                      className="relative flex h-[26px] w-[26px] shrink-0 items-center justify-center self-center rounded-full border border-[rgba(17,17,16,0.16)] text-ink-700"
                    >
                      <span className="pointer-events-none absolute inset-0 animate-shop-ring rounded-full border border-[rgba(17,17,16,0.35)] motion-reduce:animate-none" />
                      <ShoppingBag size={11} className="relative animate-shop-hint motion-reduce:animate-none" />
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="mx-3 mt-3 flex min-h-0 flex-1 flex-col overflow-hidden border-t border-[rgba(17,17,16,0.05)] pt-3">
              <AppChatMessageList {...messageListProps} />
              <div className="shrink-0 border-t border-[rgba(17,17,16,0.05)] pt-2.5">
                {quickReplyRow}
                {error ? <p className="mb-1.5 text-xs text-rose-600">{error}</p> : null}
                <AppChatChatInput {...chatInputProps} showGradientLine />
              </div>
            </div>
          </div>

          <AppChatCatalogPanel
            open={catalogOpen}
            catalogQuery={catalogQuery}
            products={filteredProducts}
            orgSlug={orgSlug}
            heroHeight={heroHeight}
            scrollerRef={catalogScrollerRef}
            catalogStyle={config.catalog_style}
            categoryOptions={categoryOptions}
            categoryFilter={categoryFilter}
            onQueryChange={onCatalogQueryChange}
            onCategoryFilterChange={setCategoryFilter}
            onClose={onCloseCatalog}
            onAskAbout={onAskAbout}
            onAddToCart={onAddToCart}
          />
          {cartWidget}

          <div className="absolute inset-x-0 bottom-0 z-[15] flex h-[52px] items-center justify-around border-t border-[rgba(17,17,16,0.06)]" style={{ backgroundColor: config.page_background_color }}>
            <button type="button" onClick={onOpenCatalog} className="flex h-9 w-9 items-center justify-center rounded-full transition hover:opacity-70" style={{ color: config.primary_color }} aria-label="Abrir tienda">
              <ShoppingBag size={16} />
            </button>
            {socialItems[0] ? <a href={socialItems[0].href} target="_blank" rel="noreferrer" className="flex h-9 w-9 items-center justify-center rounded-full text-ink-500 transition hover:opacity-70">{socialItems[0].icon}</a> : <span className="flex h-9 w-9 items-center justify-center"><span className="h-1.5 w-1.5 rounded-full bg-ink-200" /></span>}
            {socialItems[1] ? <a href={socialItems[1].href} target="_blank" rel="noreferrer" className="flex h-9 w-9 items-center justify-center rounded-full text-ink-500 transition hover:opacity-70">{socialItems[1].icon}</a> : <span className="flex h-9 w-9 items-center justify-center"><span className="h-1.5 w-1.5 rounded-full bg-ink-200" /></span>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: shellBackground, fontFamily: getFontStack(config.font_family), height: surfaceHeight }}>
      <div className={`relative mx-auto flex w-full max-w-[430px] flex-col overflow-hidden shadow-[0_18px_48px_rgba(15,23,42,0.08)] ${phoneClassName}`.trim()} style={{ backgroundColor: config.page_background_color, height: surfaceHeight, ...phoneStyle }}>
        {minimizeButton}

        {/* Compact header — expands in as the portada tucks away */}
        <div
          className="grid shrink-0 transition-[grid-template-rows] duration-[450ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ gridTemplateRows: collapsed ? '1fr' : '0fr' }}
        >
          <div className="min-h-0 overflow-hidden">
            {compactHeader}
          </div>
        </div>

        {/* Full portada (hero) — collapses upward when the conversation starts */}
        <div
          className="grid shrink-0 transition-[grid-template-rows] duration-[450ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ gridTemplateRows: collapsed ? '0fr' : '1fr' }}
        >
          <div className="min-h-0 overflow-hidden">
            <section
              className="group relative overflow-hidden"
              style={{ backgroundImage: heroBackground, backgroundRepeat: 'no-repeat', backgroundSize: config.background_image_url ? 'cover' : undefined, backgroundPosition: 'center', height: `${heroHeight}px`, cursor: onHeroClick ? 'pointer' : undefined }}
              onClick={onHeroClick}
            >
              {config.ticker_enabled && config.ticker_text ? (
                <svg viewBox="0 0 100 24" className="pointer-events-none absolute inset-x-0 bottom-[-1px] z-10 w-full" style={{ height: `${bannerHeight}px` }} preserveAspectRatio="none" aria-hidden="true">
                  <defs><path id="appchatTickerArc" d="M 4 15 Q 50 1 96 15" /></defs>
                  <path d="M 0 24 Q 50 -1 100 24 L 100 24 L 0 24 Z" fill={config.page_background_color} fillOpacity="0.98" />
                  <text fill={`rgba(17,17,16,${bannerTextOpacity})`} fontSize={bannerTextSize} fontWeight="600" letterSpacing="0.35"><textPath href="#appchatTickerArc" startOffset={primaryTickerOffset}>{tickerLoop}</textPath></text>
                  <text fill={`rgba(17,17,16,${bannerTextOpacity})`} fontSize={bannerTextSize} fontWeight="600" letterSpacing="0.35"><textPath href="#appchatTickerArc" startOffset={secondaryTickerOffset}>{tickerLoop}</textPath></text>
                </svg>
              ) : null}
              <div className={`absolute inset-x-0 bottom-[-1px] ${curveHeight} ${curveRadius}`} style={{ backgroundColor: config.page_background_color }} />
              {onHeroClick ? (
                <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-150 group-hover:opacity-100" style={{ background: 'rgba(0,0,0,0.22)' }}>
                  <div className="flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 shadow-lg backdrop-blur-sm">
                    <Camera size={14} className="text-ink-700" />
                    <span className="text-[12px] font-semibold text-ink-700">Cambiar fondo</span>
                  </div>
                </div>
              ) : null}
            </section>
          </div>
        </div>

        <div
          className="pointer-events-none absolute inset-x-0 z-10 flex justify-center transition-all duration-[450ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{
            top: collapsed ? '29px' : `${heroHeight}px`,
            opacity: collapsed ? 0 : 1,
            transform: collapsed ? 'translateY(-58%) scale(0.5)' : 'translateY(-50%) scale(1)',
          }}
        >
          <div className="group/avatar relative pointer-events-auto" style={{ cursor: onAvatarClick ? 'pointer' : undefined }} onClick={onAvatarClick}>
            {logoEl}
            {onAvatarClick ? (
              <div className="absolute inset-0 flex items-center justify-center rounded-full opacity-0 transition-opacity duration-150 group-hover/avatar:opacity-100" style={{ background: 'rgba(0,0,0,0.28)' }}>
                <Camera size={18} className="text-white drop-shadow" />
              </div>
            ) : null}
          </div>
        </div>

        <section className="relative flex min-h-0 flex-1 flex-col overflow-hidden px-5 pb-4 pt-0" style={{ backgroundColor: config.page_background_color }}>
          <div
            className="grid shrink-0 transition-[grid-template-rows] duration-[450ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ gridTemplateRows: collapsed ? '0fr' : '1fr' }}
          >
          <div className="min-h-0 overflow-hidden">
          <div style={{ paddingTop: `${Math.max(logoSize / 2 + 8, 52)}px` }}>
            {layoutTemplate === 'split' ? (
              <div className="grid grid-cols-[minmax(0,1fr)_108px] gap-3">
                <div>
                  {identityBlock}
                  <div className="mt-3">{socialRow}</div>
                  {miniStoreButton}
                </div>
                <div className={`rounded-[26px] p-2 ${skin.softCard}`} style={skin.softCardStyle}>
                  {featuredBlock ? (
                    <div className="-mx-1 overflow-x-hidden px-1">
                      <div className="grid gap-1.5">
                        {getPromoCards(products).slice(0, 2).map((product, index) => (
                          <a key={product.id} href={`/shop/${orgSlug}/${product.id}`} className={`overflow-hidden ${carouselCardClass} ${skin.card}`} style={skin.cardStyle}>
                            <img src={getPromoCardImage(product, index)} alt={product.title} className="aspect-square w-full object-cover" />
                          </a>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className={`flex h-full min-h-[120px] items-center justify-center rounded-[18px] text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500 ${skin.card}`} style={skin.cardStyle}>
                      Links
                    </div>
                  )}
                </div>
              </div>
            ) : layoutTemplate === 'spotlight' ? (
              <>
                <div className="mt-4">{identityBlock}</div>
                <div className="mt-3">{socialRow}</div>
                {featuredBlock}
                {miniStoreButton}
              </>
            ) : layoutTemplate === 'column_story' ? (
              <>
                <div className="text-center">
                  {identityBlock}
                  <div className="mt-3">{socialRow}</div>
                  {miniStoreButton}
                </div>
                {featuredBlock}
              </>
            ) : layoutTemplate === 'swipe_story' ? (
              <>
                <div className="text-center">
                  {identityBlock}
                  <div className="mt-3">{socialRow}</div>
                  {miniStoreButton}
                </div>
                {featuredBlock}
              </>
            ) : layoutTemplate === 'storefront' ? (
              <>
                <div className={`rounded-[24px] px-4 py-4 ${skin.softCard}`} style={skin.softCardStyle}>
                  {identityBlock}
                  <div className="mt-3">{socialRow}</div>
                </div>
                {featuredBlock}
                {miniStoreButton}
              </>
            ) : (
              <>
                <div className="text-center">
                  {identityBlock}
                  <div className="mt-3">{socialRow}</div>
                  {miniStoreButton}
                </div>
                {featuredBlock}
              </>
            )}
          </div>
          </div>
          </div>

          <div className={chatZoneClass}>
            <AppChatMessageList {...messageListProps} />
            <div className="shrink-0 border-t border-[rgba(17,17,16,0.05)] pt-3">
              {quickReplyRow}
              {error ? <p className="mb-2 text-sm text-rose-600">{error}</p> : null}
              <AppChatChatInput {...chatInputProps} showGradientLine />
            </div>
          </div>

          <AppChatCatalogPanel
            open={catalogOpen}
            catalogQuery={catalogQuery}
            products={filteredProducts}
            orgSlug={orgSlug}
            heroHeight={collapsed ? 0 : heroHeight}
            scrollerRef={catalogScrollerRef}
            catalogStyle={config.catalog_style}
            categoryOptions={categoryOptions}
            categoryFilter={categoryFilter}
            onQueryChange={onCatalogQueryChange}
            onCategoryFilterChange={setCategoryFilter}
            onClose={onCloseCatalog}
            onAskAbout={onAskAbout}
            onAddToCart={onAddToCart}
          />
          {cartWidget}
        </section>
      </div>
    </div>
  );
}
