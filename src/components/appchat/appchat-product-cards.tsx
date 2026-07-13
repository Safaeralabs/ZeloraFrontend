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

export function AppChatProductCards({
  payload,
  onSelect,
}: {
  payload: ChatProductListPayload;
  onSelect: (card: ChatProductCard) => void;
}) {
  const products = payload.products.slice(0, 3);

  if (products.length === 0) return null;

  return (
    <div className="mt-3 border-t border-[rgba(17,17,16,0.06)] pt-3">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-500">{payload.title}</p>
      <div className="grid gap-2">
        {products.map((card, index) => (
          <div
            key={card.id}
            className="overflow-hidden rounded-[14px] border border-[rgba(17,17,16,0.08)] bg-[rgba(17,17,16,0.02)] shadow-[0_4px_10px_rgba(15,23,42,0.04)]"
          >
            <div className="grid grid-cols-[72px_1fr] gap-2 p-2">
              <div className="h-[72px] w-[72px] overflow-hidden rounded-xl bg-[rgba(17,17,16,0.04)]">
                {card.image_url ? (
                  <img
                    src={card.image_url}
                    alt={card.title}
                    className="h-full w-full object-cover"
                    loading={index === 0 ? 'eager' : 'lazy'}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[10px] font-medium text-ink-400">
                    Sin imagen
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="line-clamp-2 text-[12px] font-semibold leading-4 text-ink-900">{card.title}</p>
                {card.brand ? (
                  <p className="mt-0.5 truncate text-[10px] uppercase tracking-[0.10em] text-ink-500">{card.brand}</p>
                ) : null}
                <div className="mt-1.5 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-ink-800">{formatCardPrice(card)}</p>
                    <p className={`truncate text-[10px] font-medium ${card.is_available ? 'text-emerald-600' : 'text-amber-700'}`}>
                      {card.availability_label || (card.is_available ? 'Disponible' : 'Sujeto a validacion')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelect(card)}
                    className="shrink-0 rounded-full bg-[#111110] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.10em] text-white transition hover:opacity-90"
                  >
                    {card.cta_label || 'Seleccionar'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
