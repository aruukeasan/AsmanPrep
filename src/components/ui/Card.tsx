import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

type Props = HTMLAttributes<HTMLDivElement> & { padded?: boolean; highlight?: boolean };

export default function Card({ padded = true, highlight, className, ...rest }: Props) {
  return (
    <div
      {...rest}
      className={cn(
        'rounded-2xl border bg-white shadow-sm',
        highlight ? 'border-brand-600 ring-brand-600 ring-1' : 'border-slate-200',
        padded && 'p-5 sm:p-6',
        className,
      )}
    />
  );
}
