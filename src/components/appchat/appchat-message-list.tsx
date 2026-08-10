import { useState } from 'react';
import type { RefObject } from 'react';
import type { AppChatPublicConfig, ChatCheckoutCompactPayload, ChatCheckoutShippingFormPayload, MessageItem, PublicProductApiItem } from '../../services/api';
import { AppChatProductCards } from './appchat-product-cards';
import { formatTime, renderRichMessage } from './appchat-utils';
import './appchat-escalation.css';

function ShippingFormCard({
  payload,
  onSubmit,
}: {
  payload: ChatCheckoutShippingFormPayload;
  onSubmit: (data: Partial<Record<'full_name' | 'phone' | 'email' | 'identification_number' | 'payment_method' | 'city' | 'address_line1' | 'address_line2' | 'postal_code' | 'reference', string>>) => void;
}) {
  const [values, setValues] = useState<Partial<Record<'full_name' | 'phone' | 'email' | 'identification_number' | 'payment_method' | 'city' | 'address_line1' | 'address_line2' | 'postal_code' | 'reference', string>>>(payload.initial_values || {});
  const [error, setError] = useState('');

  function handleSubmit(event: { preventDefault: () => void }) {
    event.preventDefault();
    const missing = payload.required_fields.filter((field) => !String(values[field] || '').trim());
    if (missing.length > 0) {
      setError('Completa los campos obligatorios antes de enviar.');
      return;
    }
    setError('');
    onSubmit(values);
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 rounded-xl border border-[rgba(17,17,16,0.08)] bg-white/85 p-2.5">
      <p className="text-[11px] font-semibold text-ink-700">{payload.title}</p>
      <div className="mt-2 grid gap-2">
        {payload.fields.map((field) => (
          <label key={field.key} className="block">
            <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-500">
              {field.label}{field.required ? ' *' : ''}
            </span>
            <input
              type={field.input_type === 'tel' ? 'tel' : 'text'}
              value={values[field.key] || ''}
              placeholder={field.placeholder}
              onChange={(e) => setValues((current) => ({ ...current, [field.key]: e.target.value }))}
              className="w-full rounded-lg border border-[rgba(17,17,16,0.10)] bg-white px-2.5 py-2 text-[12px] text-ink-800 outline-none focus:border-brand-400"
            />
          </label>
        ))}
      </div>
      {error ? <p className="mt-2 text-[11px] font-medium text-red-600">{error}</p> : null}
      <button
        type="submit"
        className="mt-2 rounded-full bg-brand-500 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-brand-600"
      >
        {payload.submit_label || 'Enviar datos'}
      </button>
    </form>
  );
}

function CheckoutCompactCard({
  payload,
  onSubmit,
}: {
  payload: ChatCheckoutCompactPayload;
  onSubmit: (data: Partial<Record<'full_name' | 'phone' | 'email' | 'identification_number' | 'payment_method' | 'city' | 'address_line1' | 'address_line2' | 'postal_code' | 'reference', string>>) => void;
}) {
  if ((payload.cart_items || []).length === 0) {
    return (
      <div className="mt-2 rounded-xl border border-[rgba(17,17,16,0.08)] bg-white/90 p-2.5">
        <p className="text-[11px] font-semibold text-ink-700">{payload.title || 'Carrito vacio'}</p>
        <p className="mt-1 text-[12px] text-ink-600">Tu carrito quedo vacio. Si quieres, puedo ayudarte a volver a agregar el producto.</p>
      </div>
    );
  }

  const [values, setValues] = useState<Partial<Record<'full_name' | 'phone' | 'email' | 'identification_number' | 'payment_method' | 'city' | 'address_line1' | 'address_line2' | 'postal_code' | 'reference', string>>>(payload.initial_values || {});
  const [error, setError] = useState('');
  const paymentOptions = payload.payment_options || [];
  const selectedPaymentMethod = String(values.payment_method || '');

  function handleSubmit(event: { preventDefault: () => void }) {
    event.preventDefault();
    const missing = payload.required_fields.filter((field) => !String(values[field] || '').trim());
    if (missing.length > 0) {
      setError('Completa los campos obligatorios antes de confirmar.');
      return;
    }
    setError('');
    onSubmit(values);
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 rounded-xl border border-[rgba(17,17,16,0.08)] bg-white/90 p-2.5">
      <p className="text-[11px] font-semibold text-ink-700">{payload.title}</p>
      <div className="mt-2 rounded-lg border border-[rgba(17,17,16,0.08)] bg-[rgba(17,17,16,0.02)] p-2">
        {payload.cart_items.map((item) => (
          <div key={`${item.product_id}-${item.title}`} className="flex items-center justify-between py-1 text-[11px]">
            <span className="font-medium text-ink-700">{item.title} x{item.qty}</span>
            <span className="font-semibold text-ink-900">${Math.round(item.subtotal).toLocaleString()}</span>
          </div>
        ))}
        <div className="mt-1 border-t border-[rgba(17,17,16,0.08)] pt-1.5 text-[11px] font-semibold text-ink-900">
          Total: ${Math.round(payload.total || 0).toLocaleString()} {payload.currency}
        </div>
      </div>
      {paymentOptions.length > 0 ? (
        <div className="mt-2 rounded-lg border border-[rgba(17,17,16,0.08)] bg-white p-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-500">Metodo de pago</p>
          <div className="mt-1.5 grid gap-1.5">
            {paymentOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setValues((current) => ({ ...current, payment_method: option.id }))}
                className={`rounded-lg border px-2 py-1.5 text-left transition ${
                  selectedPaymentMethod === option.id
                    ? 'border-brand-300 bg-brand-50/70'
                    : 'border-[rgba(17,17,16,0.09)] bg-[rgba(17,17,16,0.02)]'
                }`}
              >
                <p className="text-[11px] font-semibold text-ink-800">{option.label}</p>
                {option.description ? <p className="mt-0.5 text-[10px] text-ink-500">{option.description}</p> : null}
              </button>
            ))}
          </div>
          {selectedPaymentMethod ? (
            <p className="mt-2 text-[10px] text-ink-600">
              {
                paymentOptions.find((option) => option.id === selectedPaymentMethod)?.instructions
                || 'Te compartiremos los pasos de pago al confirmar.'
              }
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="mt-2 grid gap-2">
        {payload.fields.map((field) => (
          <label key={field.key} className="block">
            <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-500">
              {field.label}{field.required ? ' *' : ''}
            </span>
            <input
              type={field.input_type === 'tel' ? 'tel' : field.input_type === 'email' ? 'email' : 'text'}
              value={values[field.key] || ''}
              placeholder={field.placeholder}
              onChange={(e) => setValues((current) => ({ ...current, [field.key]: e.target.value }))}
              className="w-full rounded-lg border border-[rgba(17,17,16,0.10)] bg-white px-2.5 py-2 text-[12px] text-ink-800 outline-none focus:border-brand-400"
            />
          </label>
        ))}
      </div>
      {error ? <p className="mt-2 text-[11px] font-medium text-red-600">{error}</p> : null}
      <button
        type="submit"
        className="mt-2 rounded-full bg-brand-500 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-brand-600"
      >
        {payload.submit_label || 'Confirmar pedido'}
      </button>
    </form>
  );
}

function BotAvatar({ config }: { config: Pick<AppChatPublicConfig, 'header_logo_url' | 'app_name' | 'primary_color'> }) {
  if (config.header_logo_url) {
    return (
      <img
        src={config.header_logo_url}
        alt={config.app_name}
        className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
      />
    );
  }
  return (
    <div
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white shadow-card"
      style={{ backgroundColor: config.primary_color }}
    >
      {config.app_name.slice(0, 2).toUpperCase()}
    </div>
  );
}

export function AppChatMessageList({
  messages,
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
}: {
  messages: MessageItem[];
  typingMessage: MessageItem | null;
  isBotTyping: boolean;
  scrollerRef: RefObject<HTMLDivElement | null>;
  messageGap: string;
  fontSize: string;
  bubbleRadius: string;
  bubblePadding: string;
  bubbleTextClass: string;
  productHrefMap: Map<string, PublicProductApiItem>;
  config: Pick<AppChatPublicConfig, 'user_bubble_color' | 'agent_bubble_color' | 'header_logo_url' | 'app_name' | 'primary_color' | 'component_style'>;
  orgSlug: string;
  onSubmitShippingForm?: (data: Partial<Record<'full_name' | 'phone' | 'email' | 'identification_number' | 'payment_method' | 'city' | 'address_line1' | 'address_line2' | 'postal_code' | 'reference', string>>) => void;
  onSubmitCompactCheckout?: (data: Partial<Record<'full_name' | 'phone' | 'email' | 'identification_number' | 'payment_method' | 'city' | 'address_line1' | 'address_line2' | 'postal_code' | 'reference', string>>) => void;
  onConfirmOrder?: () => void;
}) {
  const resolveProduct = (href: string) => productHrefMap.get(href);
  const userBubbleClass =
    config.component_style === 'neo_brutalism'
      ? `${bubbleRadius} border-2 border-[#111110] text-white shadow-[4px_4px_0_#111110] ${bubblePadding}`
      : config.component_style === 'outline_minimal'
        ? `${bubbleRadius} border border-[rgba(17,17,16,0.18)] text-white shadow-none ${bubblePadding}`
        : config.component_style === 'glass'
          ? `${bubbleRadius} border border-white/70 text-white shadow-[0_10px_24px_rgba(15,23,42,0.08)] backdrop-blur-md ${bubblePadding}`
          : `${bubbleRadius} text-white shadow-[0_6px_18px_rgba(15,23,42,0.08)] ${bubblePadding}`;
  const userBubbleStyle =
    config.component_style === 'glass'
      ? { backgroundColor: `${config.user_bubble_color}cc` }
      : { backgroundColor: config.user_bubble_color };
  const userTextClass = 'font-semibold text-white';

  return (
    <div ref={scrollerRef} className="min-h-0 flex-1 overflow-y-auto px-0.5 py-1">
      <div className={`mx-auto flex min-h-full w-full max-w-3xl flex-col justify-end ${messageGap}`} style={{ fontSize }}>
        {messages.map((message) => {
          const isUser = message.role === 'user';
          const isSystem = message.role === 'system';

          // System messages: render as centered divider with animation
          if (isSystem) {
            return (
              <div key={message.id} className="escalation-divider flex items-center gap-3 my-3 px-4">
                <div className="flex-1 h-px bg-gray-200" />
                <span className="escalation-text text-xs text-gray-400 whitespace-nowrap font-medium">
                  {message.content}
                </span>
                <div className="flex-1 h-px bg-gray-200" />
              </div>
            );
          }

          return (
            <div key={message.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              {isUser ? (
                <div className="flex max-w-[84%] flex-col items-end gap-1">
                  <div
                    className={userBubbleClass}
                    style={userBubbleStyle}
                  >
                    {message.media_url && message.media_type?.startsWith('image/') ? (
                      <img
                        src={message.media_url}
                        alt="Foto enviada"
                        className="mb-1.5 max-h-56 w-full rounded-[12px] object-cover"
                      />
                    ) : null}
                    {renderRichMessage(message.content, bubbleTextClass, userTextClass, resolveProduct)}
                  </div>
                  <span className="px-1 text-[10px] text-slate-400">{formatTime(message.timestamp)}</span>
                </div>
              ) : (
                <div className="flex max-w-[88%] items-end gap-2">
                  <BotAvatar config={config} />
                  <div className="flex min-w-0 flex-col gap-1">
                    <div
                      className={`${bubbleRadius} border border-[rgba(17,17,16,0.07)] text-ink-800 shadow-[0_4px_12px_rgba(15,23,42,0.022)] ${bubblePadding}`}
                      style={{ backgroundColor: config.agent_bubble_color || '#ffffff' }}
                    >
                      {renderRichMessage(message.content, bubbleTextClass, 'font-semibold text-ink-900', resolveProduct)}
                      {onConfirmOrder && message.ui_payload?.type === 'checkout_compact' && message.ui_payload.awaiting_confirmation ? (
                        <div className="mt-2">
                          <button
                            type="button"
                            onClick={onConfirmOrder}
                            className="rounded-full bg-brand-500 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-brand-600"
                          >
                            Confirmar pedido
                          </button>
                        </div>
                      ) : null}
                      {message.ui_payload?.type === 'product_list' ? (
                        <AppChatProductCards payload={message.ui_payload} orgSlug={orgSlug} />
                      ) : null}
                      {message.ui_payload?.type === 'checkout_shipping_form' && onSubmitShippingForm ? (
                        <ShippingFormCard payload={message.ui_payload} onSubmit={onSubmitShippingForm} />
                      ) : null}
                      {message.ui_payload?.type === 'checkout_compact' && onSubmitCompactCheckout ? (
                        <CheckoutCompactCard payload={message.ui_payload} onSubmit={onSubmitCompactCheckout} />
                      ) : null}
                    </div>
                    <span className="px-1 text-[10px] text-slate-400">{formatTime(message.timestamp)}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {typingMessage ? (
          <div className="flex justify-start">
            <div className="flex max-w-[88%] items-end gap-2">
              <BotAvatar config={config} />
              <div className="flex min-w-0 flex-col gap-1">
                <div
                  className={`${bubbleRadius} border border-[rgba(17,17,16,0.07)] text-ink-800 shadow-[0_4px_12px_rgba(15,23,42,0.022)] ${bubblePadding}`}
                  style={{ backgroundColor: config.agent_bubble_color || '#ffffff' }}
                >
                  {renderRichMessage(typingMessage.content, bubbleTextClass, 'font-semibold text-ink-900', resolveProduct)}
                </div>
                <span className="px-1 text-[10px] text-slate-400">{formatTime(typingMessage.timestamp)}</span>
              </div>
            </div>
          </div>
        ) : null}

        {isBotTyping ? (
          <div className="flex justify-start">
            <div className="flex max-w-[88%] items-end gap-2">
              <BotAvatar config={config} />
              <div
                className={`${bubbleRadius} border border-[rgba(17,17,16,0.07)] shadow-[0_4px_12px_rgba(15,23,42,0.022)] ${bubblePadding}`}
                style={{ backgroundColor: config.agent_bubble_color || '#ffffff' }}
              >
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ink-400" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ink-400 [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ink-400 [animation-delay:240ms]" />
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
