import { Plus, Search } from 'lucide-react';
import type { RefObject } from 'react';
import type { PublicProductApiItem } from '../../services/api';
import {
  formatCop,
  getProductImage,
  getProductPrice,
  getProductPromotion,
  getProductStockBadge,
  getPromotionBadgeLabel,
  getPromotionalPrice,
} from './appchat-utils';

function PriceBlock({ product, size = 'sm' }: { product: PublicProductApiItem; size?: 'sm' | 'md' }) {
  const basePrice = getProductPrice(product);
  const promotion = getProductPromotion(product);
  const promoPrice = getPromotionalPrice(basePrice, promotion);
  const nowClass = size === 'md' ? 'text-[13px]' : 'text-[12px]';
  const wasClass = size === 'md' ? 'text-[10.5px]' : 'text-[10px]';
  if (promotion?.active && promoPrice > 0) {
    return (
      <div className="mt-1.5 flex flex-wrap items-baseline gap-1.5">
        <span className={`font-bold text-rose-600 ${nowClass}`}>{formatCop(promoPrice)}</span>
        <span className={`text-ink-400 line-through ${wasClass}`}>{formatCop(basePrice)}</span>
      </div>
    );
  }
  return <p className={`mt-1.5 font-bold text-ink-900 ${nowClass}`}>{formatCop(basePrice)}</p>;
}

function StockTag({ product }: { product: PublicProductApiItem }) {
  const badge = getProductStockBadge(product);
  if (!badge) return null;
  return (
    <span
      className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.06em] ${
        badge.low ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
      }`}
    >
      {badge.label}
    </span>
  );
}

export function AppChatCatalogGrid({
  products,
  orgSlug,
  onAskAbout,
  onAddToCart,
}: {
  products: PublicProductApiItem[];
  orgSlug: string;
  onAskAbout?: (product: PublicProductApiItem) => void;
  onAddToCart?: (product: PublicProductApiItem) => void;
}) {
  if (products.length === 0) {
    return (
      <div className="col-span-2 rounded-[18px] border border-[rgba(17,17,16,0.06)] bg-[rgba(17,17,16,0.02)] px-4 py-6 text-center text-[13px] text-ink-500">
        No encontre nada con esa busqueda.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2.5">
      {products.map((product, index) => {
        const promotion = getProductPromotion(product);
        return (
          <div
            key={product.id}
            className="group overflow-hidden rounded-[16px] bg-[rgba(17,17,16,0.025)] shadow-[0_8px_18px_rgba(15,23,42,0.06)]"
          >
            <div className="relative aspect-[0.78] overflow-hidden">
              {promotion?.active ? (
                <span className="absolute left-2 top-2 z-10 rounded-full bg-rose-600 px-2 py-0.5 text-[9px] font-bold text-white">
                  {getPromotionBadgeLabel(promotion)}
                </span>
              ) : null}
              <a href={`/shop/${orgSlug}/${product.id}`}>
                <img
                  src={getProductImage(product, index)}
                  alt={product.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                />
              </a>
            </div>
            <div className="px-2.5 py-2.5">
              <p className="line-clamp-2 text-[11.5px] font-medium leading-4 text-ink-900">{product.title}</p>
              <PriceBlock product={product} />
              <StockTag product={product} />
              {onAskAbout ? (
                <div className="mt-2 flex items-center gap-1">
                  <a
                    href={`/shop/${orgSlug}/${product.id}/comprar`}
                    className="min-w-0 flex-1 truncate rounded-full bg-[#111110] px-1.5 py-1.5 text-center text-[9px] font-semibold uppercase tracking-[0.04em] text-white"
                  >
                    Comprar
                  </a>
                  <button
                    type="button"
                    onClick={() => onAskAbout(product)}
                    className="min-w-0 flex-1 truncate rounded-full border border-[rgba(17,17,16,0.10)] bg-white px-1.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.04em] text-ink-700"
                  >
                    Preguntar
                  </button>
                  {onAddToCart ? (
                    <button
                      type="button"
                      onClick={() => onAddToCart(product)}
                      className="inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full border border-[rgba(17,17,16,0.12)] bg-white text-ink-800 transition hover:bg-[rgba(17,17,16,0.05)]"
                      aria-label={`Agregar ${product.title} al carrito`}
                      title="Agregar al carrito"
                    >
                      <Plus size={11} />
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AppChatCatalogList({
  products,
  orgSlug,
  onAskAbout,
}: {
  products: PublicProductApiItem[];
  orgSlug: string;
  onAskAbout?: (product: PublicProductApiItem) => void;
}) {
  if (products.length === 0) {
    return (
      <div className="rounded-[18px] border border-[rgba(17,17,16,0.06)] bg-[rgba(17,17,16,0.02)] px-4 py-6 text-center text-[13px] text-ink-500">
        No encontre nada con esa busqueda.
      </div>
    );
  }

  return (
    <div className="flex flex-col divide-y divide-[rgba(17,17,16,0.06)]">
      {products.map((product, index) => {
        const promotion = getProductPromotion(product);
        const badge = getProductStockBadge(product);
        return (
          <button
            key={product.id}
            type="button"
            onClick={() => onAskAbout?.(product)}
            className="flex items-center gap-3 py-3 text-left transition hover:bg-[rgba(17,17,16,0.02)]"
          >
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[rgba(17,17,16,0.04)]">
              <img src={getProductImage(product, index)} alt={product.title} className="h-full w-full object-cover" />
              {promotion?.active ? (
                <span className="absolute left-1 top-1 rounded-full bg-rose-600 px-1.5 py-0.5 text-[7px] font-bold text-white">
                  {getPromotionBadgeLabel(promotion)}
                </span>
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold text-ink-900">{product.title}</p>
              <p className="mt-0.5 truncate text-[10px] text-ink-500">
                {product.category || 'Sin categoria'}
                {badge ? ` · ${badge.label}` : ''}
              </p>
              <PriceBlock product={product} size="md" />
            </div>
            <a
              href={`/shop/${orgSlug}/${product.id}`}
              onClick={(e) => e.stopPropagation()}
              className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-500 transition hover:text-ink-900"
            >
              Ver
            </a>
          </button>
        );
      })}
    </div>
  );
}

export function AppChatCatalogPanel({
  open,
  catalogQuery,
  products,
  orgSlug,
  heroHeight,
  scrollerRef,
  catalogStyle = 'grid',
  categoryOptions = [],
  categoryFilter = '',
  onQueryChange,
  onCategoryFilterChange,
  onClose,
  onAskAbout,
  onAddToCart,
}: {
  open: boolean;
  catalogQuery: string;
  products: PublicProductApiItem[];
  orgSlug: string;
  heroHeight: number;
  scrollerRef: RefObject<HTMLDivElement | null>;
  catalogStyle?: string;
  categoryOptions?: string[];
  categoryFilter?: string;
  onQueryChange: (v: string) => void;
  onCategoryFilterChange?: (v: string) => void;
  onClose: () => void;
  onAskAbout: (product: PublicProductApiItem) => void;
  onAddToCart?: (product: PublicProductApiItem) => void;
}) {
  return (
    <div
      className={`absolute inset-x-0 bottom-0 z-20 flex flex-col bg-white px-5 pb-4 pt-4 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        open ? 'translate-y-0' : 'translate-y-full'
      }`}
      style={{ top: `${heroHeight + 16}px` }}
    >
      <div className="shrink-0">
        <div className="flex items-center gap-3 border-b border-[rgba(17,17,16,0.08)] pb-2">
          <Search size={15} className="text-ink-400" />
          <input
            value={catalogQuery}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Buscar por producto, categoria o color"
            className="h-10 flex-1 bg-transparent text-[14px] text-ink-900 outline-none placeholder:text-ink-400"
          />
          <button
            type="button"
            onClick={onClose}
            className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-500 transition hover:text-ink-900"
          >
            Cerrar
          </button>
        </div>
        {categoryOptions.length > 0 && onCategoryFilterChange ? (
          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => onCategoryFilterChange('')}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[10px] font-semibold whitespace-nowrap transition ${
                categoryFilter === ''
                  ? 'bg-[#111110] text-white'
                  : 'border border-[rgba(17,17,16,0.12)] text-ink-500'
              }`}
            >
              Todo
            </button>
            {categoryOptions.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => onCategoryFilterChange(category)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[10px] font-semibold whitespace-nowrap transition ${
                  categoryFilter === category
                    ? 'bg-[#111110] text-white'
                    : 'border border-[rgba(17,17,16,0.12)] text-ink-500'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div ref={scrollerRef} id="catalogo" className="min-h-0 flex-1 overflow-y-auto pt-4">
        {catalogStyle === 'list' ? (
          <AppChatCatalogList products={products} orgSlug={orgSlug} onAskAbout={onAskAbout} />
        ) : (
          <AppChatCatalogGrid products={products} orgSlug={orgSlug} onAskAbout={onAskAbout} onAddToCart={onAddToCart} />
        )}
      </div>
    </div>
  );
}
