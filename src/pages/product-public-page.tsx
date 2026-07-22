import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, ShoppingBag } from 'lucide-react';

import { api } from '../services/api';
import type { AppChatPublicConfig, PublicProductApiItem } from '../services/api';
import {
  formatCop,
  getBackgroundFill,
  getComponentSkin,
  getFontStack,
  getProductImage,
  getProductPrice,
  getProductPromotion,
  getPromotionBadgeLabel,
  getPromotionalPrice,
  getSocialItems,
} from '../components/appchat/appchat-utils';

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

export function ProductPublicPage() {
  const { orgSlug = '', productId = '' } = useParams();
  const [product, setProduct] = useState<PublicProductApiItem | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<PublicProductApiItem[]>([]);
  const [config, setConfig] = useState<AppChatPublicConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const galleryRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadProduct() {
      setLoading(true);
      try {
        const [productData, configData, allProducts] = await Promise.all([
          api.getPublicProduct(orgSlug, productId),
          api.getPublicAppChatConnection(orgSlug).catch(() => DEFAULT_CONFIG),
          api.getPublicProducts(orgSlug).catch(() => [] as PublicProductApiItem[]),
        ]);
        if (!cancelled) {
          setProduct(productData);
          setConfig(configData);
          setActiveImageIndex(0);
          const sameCategory = allProducts.filter(
            (item) =>
              item.id !== productData.id &&
              item.category &&
              productData.category &&
              item.category.trim().toLowerCase() === productData.category.trim().toLowerCase()
          );
          const fallback = allProducts.filter((item) => item.id !== productData.id);
          setRelatedProducts((sameCategory.length > 0 ? sameCategory : fallback).slice(0, 3));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'No se pudo cargar el producto.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadProduct();
    return () => {
      cancelled = true;
    };
  }, [orgSlug, productId]);

  const pricing = useMemo(() => (product ? getProductPrice(product) : 0), [product]);
  const promotion = product ? getProductPromotion(product) : undefined;
  const promotionalPrice = useMemo(() => getPromotionalPrice(pricing, promotion), [pricing, promotion]);
  const askPrompt = product
    ? `Me interesa ${product.title}. Quiero saber si me conviene, precio y disponibilidad.`
    : '';

  const socialItems = useMemo(() => getSocialItems(config), [config]);
  const skin = getComponentSkin(config.component_style, config.primary_color, config.accent_color, config.page_background_color);
  const shellBackground = getBackgroundFill(
    config.background_mode,
    config.background_treatment,
    config.page_background_color,
    config.primary_color,
    config.accent_color
  );

  function scrollToImage(index: number) {
    const el = galleryRef.current;
    if (!el) return;
    el.scrollTo({ left: index * el.clientWidth, behavior: 'smooth' });
  }

  function handleGalleryScroll() {
    const el = galleryRef.current;
    if (!el || el.clientWidth === 0) return;
    const next = Math.round(el.scrollLeft / el.clientWidth);
    setActiveImageIndex(next);
  }

  if (loading) {
    return <div className="flex h-dvh items-center justify-center bg-[rgba(17,17,16,0.025)] text-ink-400">Cargando producto...</div>;
  }

  if (!product || error) {
    return <div className="flex h-dvh items-center justify-center bg-[rgba(17,17,16,0.025)] px-6 text-center text-ink-400">{error || 'Producto no disponible.'}</div>;
  }

  const images = product.images && product.images.length > 0 ? product.images : [''];

  return (
    <div className="min-h-dvh" style={{ background: shellBackground, fontFamily: getFontStack(config.font_family) }}>
      <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col" style={{ backgroundColor: config.page_background_color }}>
        {/* Immersive gallery */}
        <div className="relative shrink-0">
          <div
            ref={galleryRef}
            onScroll={handleGalleryScroll}
            className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{ height: '340px' }}
          >
            {images.map((image, index) => (
              <div key={`${image}-${index}`} className="h-full w-full shrink-0 snap-center" style={{ background: `linear-gradient(160deg, ${config.primary_color}14 0%, ${config.accent_color}10 100%)` }}>
                {image ? (
                  <img src={image} alt={product.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-ink-300">
                    <ShoppingBag size={40} />
                  </div>
                )}
              </div>
            ))}
          </div>

          <Link
            to={`/${orgSlug}`}
            className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/92 text-ink-800 shadow-[0_6px_16px_rgba(15,23,42,0.14)] backdrop-blur-sm"
            aria-label="Volver al chat"
          >
            <ArrowLeft size={16} />
          </Link>

          {config.header_logo_url ? (
            <img
              src={config.header_logo_url}
              alt={config.app_name}
              className="absolute right-3 top-3 h-9 w-9 rounded-full border-2 object-cover shadow-[0_6px_16px_rgba(15,23,42,0.14)]"
              style={{ borderColor: '#fff' }}
            />
          ) : null}

          {images.length > 1 ? (
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
              {images.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => scrollToImage(index)}
                  aria-label={`Ver foto ${index + 1}`}
                  className={`h-[6px] rounded-full transition-all ${index === activeImageIndex ? 'w-4 bg-white' : 'w-[6px] bg-white/55'}`}
                />
              ))}
            </div>
          ) : null}
        </div>

        {/* Info sheet */}
        <div className="relative -mt-5 min-h-0 flex-1 rounded-t-[22px] px-5 pb-28 pt-5" style={{ backgroundColor: config.page_background_color }}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[rgba(17,17,16,0.06)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-700">
              {product.category || 'Sin categoria'}
            </span>
            {promotion?.active ? (
              <span className="rounded-full bg-rose-600 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
                {getPromotionBadgeLabel(promotion)}
              </span>
            ) : null}
          </div>

          <h1 className="mt-3 text-[1.6rem] font-semibold tracking-[-0.04em] text-ink-950">{product.title}</h1>
          <p className="mt-1 text-[12px] uppercase tracking-[0.18em] text-ink-400">{product.brand || 'Marca propia'}</p>

          {socialItems.length ? (
            <div className="mt-3 flex items-center gap-2 text-ink-500">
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
          ) : null}

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className={`rounded-[18px] border px-3 py-3 ${skin.card}`} style={{ ...skin.cardStyle, borderColor: `${config.primary_color}18` }}>
              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-ink-400">Precio</p>
              {promotion?.active && promotionalPrice > 0 ? (
                <div className="mt-1.5">
                  <p className="text-[12px] font-medium text-ink-400 line-through">{formatCop(pricing)}</p>
                  <p className="mt-0.5 text-[18px] font-bold text-rose-600">{formatCop(promotionalPrice)}</p>
                </div>
              ) : (
                <p className="mt-1.5 text-[16px] font-bold text-ink-950">{formatCop(pricing)}</p>
              )}
            </div>
            <div className={`rounded-[18px] border px-3 py-3 ${skin.card}`} style={{ ...skin.cardStyle, borderColor: `${config.primary_color}18` }}>
              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-ink-400">Entrega</p>
              <p className="mt-1.5 line-clamp-2 text-[12px] font-semibold leading-4 text-ink-900">{product.fulfillment_notes || 'A confirmar'}</p>
            </div>
          </div>

          <div className={`mt-3 rounded-[22px] px-3.5 py-3.5 ${skin.softCard}`} style={skin.softCardStyle}>
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-ink-400">Detalle</p>
            <p className="mt-2 text-[13px] leading-6 text-ink-600">
              {product.description || product.fulfillment_notes || 'Producto disponible para cotizar y vender por chat.'}
            </p>
          </div>

          {product.variants.length > 1 || (product.variants[0] && product.variants[0].name) ? (
            <div className={`mt-3 rounded-[22px] px-3.5 py-3.5 ${skin.card}`} style={{ ...skin.cardStyle, borderColor: `${config.primary_color}18` }}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-ink-400">Opciones</p>
                <p className="text-[10px] text-ink-400">{product.variants.length} disponibles</p>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {product.variants.slice(0, 8).map((variant) => (
                  <span
                    key={variant.id}
                    className="rounded-full border border-[rgba(17,17,16,0.12)] bg-white px-3 py-1.5 text-[11px] font-semibold text-ink-800"
                  >
                    {variant.name}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {relatedProducts.length > 0 ? (
            <div className="mt-5">
              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-ink-400">Tambien te puede interesar</p>
              <div className="mt-2.5 -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {relatedProducts.map((related, index) => {
                  const relatedPromotion = getProductPromotion(related);
                  const relatedPrice = getProductPrice(related);
                  const relatedPromoPrice = getPromotionalPrice(relatedPrice, relatedPromotion);
                  return (
                    <Link
                      key={related.id}
                      to={`/shop/${orgSlug}/${related.id}`}
                      className="w-[104px] shrink-0 overflow-hidden rounded-[14px] border border-[rgba(17,17,16,0.08)] bg-white shadow-[0_4px_10px_rgba(15,23,42,0.05)]"
                    >
                      <div className="relative aspect-square overflow-hidden">
                        {relatedPromotion?.active ? (
                          <span className="absolute left-1.5 top-1.5 z-10 rounded-full bg-rose-600 px-1.5 py-0.5 text-[7.5px] font-bold text-white">
                            {getPromotionBadgeLabel(relatedPromotion)}
                          </span>
                        ) : null}
                        <img src={getProductImage(related, index)} alt={related.title} className="h-full w-full object-cover" />
                      </div>
                      <div className="px-2 py-2">
                        <p className="line-clamp-1 text-[10.5px] font-semibold text-ink-900">{related.title}</p>
                        {relatedPromotion?.active && relatedPromoPrice > 0 ? (
                          <p className="mt-0.5 text-[10.5px] font-bold text-rose-600">{formatCop(relatedPromoPrice)}</p>
                        ) : (
                          <p className="mt-0.5 text-[10.5px] font-bold text-ink-900">{formatCop(relatedPrice)}</p>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        {/* Fixed action bar */}
        <div
          className="sticky bottom-0 grid shrink-0 grid-cols-[0.85fr_1.3fr_1fr] gap-2.5 border-t px-5 py-3.5"
          style={{ borderColor: `${config.primary_color}18`, backgroundColor: config.page_background_color }}
        >
          <Link
            to={`/${orgSlug}/?addProductId=${encodeURIComponent(productId)}`}
            className={`inline-flex min-h-11 items-center justify-center gap-1 rounded-[16px] px-3 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] ${skin.secondary}`}
            style={{ ...skin.secondaryStyle }}
          >
            <Plus size={13} />
            Agregar
          </Link>
          <Link
            to={`/shop/${orgSlug}/${productId}/comprar`}
            className="inline-flex min-h-11 items-center justify-center rounded-[16px] px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-white shadow-[0_10px_24px_rgba(17,17,16,0.18)]"
            style={{ backgroundColor: config.primary_color }}
          >
            <span className="text-white">Comprar</span>
          </Link>
          <Link
            to={`/${orgSlug}/?prefill=${encodeURIComponent(askPrompt)}`}
            className={`inline-flex min-h-11 items-center justify-center rounded-[16px] px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.12em] ${skin.secondary}`}
            style={{ ...skin.secondaryStyle }}
          >
            Preguntar
          </Link>
        </div>
      </div>
    </div>
  );
}
