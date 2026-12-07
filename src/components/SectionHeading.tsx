import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

export default function SectionHeading({
  title,
  text,
  action,
  id,
  className,
}: {
  title: string;
  text?: string;
  action?: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'mb-6 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="max-w-2xl">
        <h2
          id={id}
          className="scroll-mt-24 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
        >
          {title}
        </h2>
        {text && <p className="mt-2 text-slate-600">{text}</p>}
      </div>
      {action}
    </div>
  );
}
