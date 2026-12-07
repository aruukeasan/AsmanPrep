import { useState } from 'react';
import { languages, type Lang } from '../../config';
import { cn } from '../../lib/cn';

const labels: Record<Lang, string> = { ky: 'KG', ru: 'RU' };

export default function LanguageSwitch() {
  const [lang, setLang] = useState<Lang>('ky');
  return (
    <div role="group" aria-label="Тил / Язык" className="inline-flex rounded-lg bg-slate-100 p-0.5">
      {languages.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          onClick={() => setLang(l)}
          className={cn(
            'rounded-md px-2.5 py-1 text-xs font-bold transition-colors',
            lang === l
              ? 'text-brand-800 bg-white shadow-sm'
              : 'text-slate-500 hover:text-slate-800',
          )}
        >
          {labels[l]}
        </button>
      ))}
    </div>
  );
}
