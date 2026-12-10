import { useId } from 'react';
import { cn } from '../../lib/cn';

type Option<T extends string> = { value: T; label: string; hint?: string };

/** Accessible radio group rendered as selectable cards (fieldset + legend). */
export default function ChoiceGroup<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  error,
  columns = 2,
}: {
  legend: string;
  name: string;
  options: Option<T>[];
  value: T | '';
  onChange: (value: T) => void;
  error?: string;
  columns?: 2 | 3;
}) {
  const errorId = useId();
  return (
    <fieldset className="min-w-0" aria-describedby={error ? errorId : undefined}>
      <legend className="mb-1.5 text-sm font-medium text-slate-800">{legend}</legend>
      <div className={cn('grid gap-2', columns === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              'has-[:focus-visible]:outline-brand-600 flex cursor-pointer flex-col rounded-xl border px-3.5 py-2.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
              value === o.value
                ? 'border-brand-600 bg-brand-50 text-brand-900'
                : error
                  ? 'border-rose-500 bg-white'
                  : 'border-slate-300 bg-white hover:border-slate-400',
            )}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            <span className="text-sm font-semibold">{o.label}</span>
            {o.hint && <span className="text-xs text-slate-500">{o.hint}</span>}
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-rose-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}
