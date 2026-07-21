import { MessageSquarePlus, Send } from 'lucide-react';
import { Button } from '../ui/primitives';

export function ConversationComposer({
  value,
  disabled,
  sending,
  placeholder,
  onChange,
  onSend,
  onAddNote,
}: {
  value: string;
  disabled?: boolean;
  sending?: boolean;
  placeholder: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onAddNote: () => void;
}) {
  return (
    <div className="shrink-0 border-t border-[rgba(17,17,16,0.08)] bg-white/80 p-2 xl:p-2.5">
      <div className="flex flex-col gap-2 xl:flex-row xl:items-end">
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={1}
          placeholder={placeholder}
          disabled={disabled}
          className="min-h-[40px] w-full min-w-0 flex-1 resize-none rounded-2xl border border-[rgba(17,17,16,0.10)] bg-white/80 px-3.5 py-2.5 text-[13px] text-ink-800 placeholder:text-ink-300 outline-none transition focus:border-[rgba(17,17,16,0.20)] disabled:cursor-not-allowed disabled:opacity-60 xl:px-4 xl:py-3"
        />
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="secondary" size="sm" className="flex-1 xl:flex-none" onClick={onAddNote}>
            <MessageSquarePlus size={14} />
            Nota
          </Button>
          <Button size="sm" className="flex-1 xl:flex-none" onClick={onSend} disabled={disabled || sending || !value.trim()}>
            <Send size={14} />
            {sending ? 'Enviando' : 'Enviar'}
          </Button>
        </div>
      </div>
      <p className="mt-1.5 hidden text-[11px] text-ink-400 xl:block">
        Responde rapido, comparte contexto util y usa notas internas para no perder seguimiento.
      </p>
    </div>
  );
}
