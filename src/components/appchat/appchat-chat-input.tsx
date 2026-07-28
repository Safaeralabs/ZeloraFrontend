import { useRef } from 'react';
import type { RefObject } from 'react';
import { ImagePlus, SendHorizonal } from 'lucide-react';

export function AppChatChatInput({
  input,
  sending,
  inputRef,
  inputHeightClass,
  componentStyle,
  primaryColor,
  placeholder,
  placeholderVisible,
  showGradientLine,
  onChange,
  onSend,
  onAttachImage,
  attachingImage,
}: {
  input: string;
  sending: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  inputHeightClass: string;
  componentStyle: string;
  primaryColor: string;
  placeholder: string;
  placeholderVisible: boolean;
  showGradientLine?: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
  onAttachImage?: (file: File) => void;
  attachingImage?: boolean;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const shellClass =
    componentStyle === 'neo_brutalism'
      ? 'rounded-[18px] border-2 border-[#111110] bg-white/82 px-3 shadow-[4px_4px_0_#111110]'
      : componentStyle === 'outline_minimal'
        ? 'rounded-[18px] border border-[rgba(17,17,16,0.18)] bg-white/82 px-3'
        : componentStyle === 'glass'
          ? 'rounded-[22px] border border-white/70 bg-white/58 px-3 shadow-[0_12px_28px_rgba(15,23,42,0.08)] backdrop-blur-md'
          : 'rounded-[20px] border border-[rgba(17,17,16,0.08)] bg-white/82 px-3 shadow-[0_10px_24px_rgba(15,23,42,0.06)]';

  const sendButtonClass =
    componentStyle === 'neo_brutalism'
      ? 'border-2 border-[#111110] bg-white/82 shadow-[3px_3px_0_#111110]'
      : componentStyle === 'outline_minimal'
        ? 'border border-[rgba(17,17,16,0.18)] bg-white/82'
        : componentStyle === 'glass'
          ? 'border border-white/70 bg-white/70 shadow-[0_10px_20px_rgba(15,23,42,0.08)] backdrop-blur-md'
          : 'bg-[rgba(17,17,16,0.04)]';

  return (
    <div className={`flex items-center gap-3 ${shellClass}`}>
      {onAttachImage ? (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) onAttachImage(file);
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={sending || attachingImage}
            aria-label="Adjuntar foto"
            title="Adjuntar foto"
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition disabled:opacity-40 ${sendButtonClass}`}
            style={{ color: primaryColor }}
          >
            <ImagePlus size={16} className={attachingImage ? 'animate-pulse' : ''} />
          </button>
        </>
      ) : null}
      <div className="relative flex-1">
        {!input ? (
          <span
            className={`pointer-events-none absolute left-0 top-1 text-[14px] text-[rgba(17,17,16,0.34)] transition-opacity duration-700 ${placeholderVisible ? 'opacity-100' : 'opacity-0'}`}
          >
            {placeholder}
          </span>
        ) : null}
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSend(); } }}
          placeholder=""
          className={`w-full border-0 border-b border-[rgba(17,17,16,0.16)] bg-transparent px-0 pb-2 pt-1 text-ink-900 outline-none focus:border-[rgba(17,17,16,0.48)] ${inputHeightClass}`}
        />
        {showGradientLine ? (
          <span
            className="pointer-events-none absolute bottom-0 left-0 h-px w-full"
            style={{
              background: `linear-gradient(90deg, ${primaryColor}00 0%, ${primaryColor}66 20%, ${primaryColor} 50%, ${primaryColor}66 80%, ${primaryColor}00 100%)`,
            }}
          />
        ) : null}
      </div>
      <button
        onClick={onSend}
        disabled={sending || !input.trim()}
        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition disabled:opacity-40 ${sendButtonClass}`}
        style={{ color: primaryColor }}
      >
        <SendHorizonal size={16} />
      </button>
    </div>
  );
}
