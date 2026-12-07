import Icon from './Icon';

/** A mock Telegram chat bubble — purely visual, nothing is sent. */
export default function TelegramPreview({
  botName,
  lines,
  time = '19:42',
  variant = 'telegram',
}: {
  botName: string;
  lines: string[];
  time?: string;
  variant?: 'telegram' | 'whatsapp';
}) {
  const wa = variant === 'whatsapp';
  return (
    <div
      className={
        wa ? 'overflow-hidden rounded-2xl bg-[#efeae2]' : 'overflow-hidden rounded-2xl bg-[#c9dcbf]'
      }
    >
      <div
        className={
          wa
            ? 'flex items-center gap-2 bg-[#075e54] px-4 py-2.5 text-white'
            : 'flex items-center gap-2 bg-[#517da2] px-4 py-2.5 text-white'
        }
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-white/20">
          <svg aria-hidden viewBox="0 0 32 32" className="size-5">
            <path d="M5 24 L13 11 L17 17 L20 13 L27 24 Z" fill="#fff" />
          </svg>
        </span>
        <div className="leading-tight">
          <p className="text-sm font-semibold">{botName}</p>
          <p className="text-xs text-white/70">{wa ? 'WhatsApp' : 'bot'}</p>
        </div>
      </div>
      <div className="p-3 sm:p-4">
        <div className="max-w-[92%] rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-sm">
          {lines.map((line, i) => (
            <p key={i} className={i === 0 ? 'font-semibold' : 'mt-1.5 whitespace-pre-line'}>
              {line}
            </p>
          ))}
          <p className="mt-1 flex items-center justify-end gap-1 text-[11px] text-slate-400">
            {time}
            <Icon name="check" className="size-3.5 text-sky-500" />
          </p>
        </div>
      </div>
    </div>
  );
}
