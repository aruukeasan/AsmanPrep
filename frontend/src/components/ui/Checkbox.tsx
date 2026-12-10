import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: ReactNode;
  error?: string;
};

export default function Checkbox({ label, error, id, ...rest }: Props) {
  const autoId = useId();
  const boxId = id ?? autoId;
  return (
    <div>
      <label
        htmlFor={boxId}
        className="flex cursor-pointer items-start gap-3 text-sm text-slate-700"
      >
        <input
          id={boxId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${boxId}-error` : undefined}
          className="accent-brand-700 mt-0.5 size-5 shrink-0 cursor-pointer rounded"
          {...rest}
        />
        <span>{label}</span>
      </label>
      {error && (
        <p id={`${boxId}-error`} className="mt-1.5 ml-8 text-sm text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}
