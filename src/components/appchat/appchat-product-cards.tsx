import { useEffect, useState } from 'react';
import type { ChatProductCard, ChatProductListPayload } from '../../services/api';
import { formatCop } from './appchat-utils';

function formatCardPrice(card: ChatProductCard) {
  if (card.price_min == null && card.price_max == null) return 'A cotizar';
  const min = card.price_min ?? card.price_max ?? 0;
  const max = card.price_max ?? card.price_min ?? 0;
  if (!min && !max) return 'A cotizar';
  if (min && max && min !== max) return `${formatCop(min)} - ${formatCop(max)}`;
  return formatCop(min || max);
}

const AUTO_ADVANCE_MS = 2600;

export function AppChatProductCards({
  payload,
  onSelect,
}: {
  payload: ChatProductListPayload;
  onSelect: (card: ChatProductCard) => void;
}) {
  const products = payload.products.slice(0, 3);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [payload.title, products.length]);

  useEffect(() => {
    if (products.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % products.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [products.length]);

  if (products.length === 0) return null;

  return (
    <div className="mt-3 border-t border-[rgba(17,17,16,0.06)] pt-3">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-500">{payload.title}</p>
      <div className="w-[132px]">
        <div className="relative aspect-[0.95] overflow-hidden rounded-[14px] border border-[rgba(17,17,16,0.08)] shadow-[0_4px_10px_rgba(15,23,42,0.05)]">
          <div
            className="flex h-full transition-transform duration-500 ease-in-out motion-reduce:transition-none"
            style={{ width: `${products.length * 100}%`, transform: `translateX(-${(index * 100) / products.length}%)` }}
          >
            {products.map((card, i) => (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelect(card)}
                className="relative h-full shrink-0 text-left"
                style={{ width: `${100 / products.length}%` }}
              >
                {card.image_url ? (
                  <img
                    src={card.image_url}
                    alt={card.title}
                    className="h-full w-full object-cover"
                    loading={i === 0 ? 'eager' : 'lazy'}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[rgba(17,17,16,0.04)] text-[10px] font-medium text-ink-400">
                    Sin imagen
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent px-2 pb-1.5 pt-5">
                  <p className="line-clamp-1 text-[10.5px] font-semibold text-white">{card.title}</p>
                  <p className="text-[10.5px] font-bold text-white">{formatCardPrice(card)}</p>
                  {!card.is_available ? (
                    <p className="mt-0.5 text-[8.5px] font-medium text-amber-300">
                      {card.availability_label || 'Sujeto a validacion'}
                    </p>
                  ) : null}
                </div>
              </button>
            ))}
          </div>
        </div>
        {products.length > 1 ? (
          <div className="mt-1.5 flex justify-center gap-1">
            {products.map((card, i) => (
              <span
                key={card.id}
                className={`h-[5px] rounded-full transition-all ${i === index ? 'w-3.5 bg-[#111110]' : 'w-[5px] bg-[rgba(17,17,16,0.18)]'}`}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
