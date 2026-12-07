import { cn } from '../../lib/cn';

type Props = {
  value: number;
  max?: number;
  label?: string;
  /** Accessible name when no visible label is shown. */
  ariaLabel?: string;
  showValue?: boolean;
  size?: 'sm' | 'md';
  className?: string;
};

export default function ProgressBar({
  value,
  max = 100,
  label,
  ariaLabel,
  showValue,
  size = 'md',
  className,
}: Props) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={className}>
      {(label || showValue) && (
        <div className="mb-1.5 flex justify-between text-sm">
          {label && <span className="text-slate-600">{label}</span>}
          {showValue && <span className="font-semibold text-slate-900">{Math.round(pct)}%</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-label={label ?? ariaLabel}
        className={cn(
          'w-full overflow-hidden rounded-full bg-slate-200',
          size === 'sm' ? 'h-1.5' : 'h-2.5',
        )}
      >
        <div
          className="bg-brand-600 h-full rounded-full transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
