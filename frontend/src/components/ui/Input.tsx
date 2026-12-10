import { useId, type InputHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';
import Field, { controlClass } from './Field';

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
};

export default function Input({ label, hint, error, id, className, ...rest }: Props) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <Field id={inputId} label={label} hint={hint} error={error}>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
        className={cn(
          controlClass,
          'h-11',
          error ? 'border-rose-500' : 'border-slate-300',
          className,
        )}
        {...rest}
      />
    </Field>
  );
}
