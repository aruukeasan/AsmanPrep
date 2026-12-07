import { brand } from '../../config';

export default function Logo({ className }: { className?: string }) {
  return (
    <span className={className ?? 'inline-flex items-center gap-2'}>
      <svg aria-hidden viewBox="0 0 32 32" className="size-8 shrink-0">
        <rect width="32" height="32" rx="9" className="fill-brand-700" />
        <path d="M5 24 L13 11 L17 17 L20 13 L27 24 Z" fill="#fff" />
        <circle cx="23" cy="8" r="2.5" className="fill-brand-200" />
      </svg>
      <span className="text-lg font-extrabold tracking-tight text-slate-900">{brand.name}</span>
    </span>
  );
}
