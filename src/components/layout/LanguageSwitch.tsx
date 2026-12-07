import { languages, type Lang } from '../../config';
import { useI18n } from '../../i18n/context';
import { cn } from '../../lib/cn';

const labels: Record<Lang, { short: string; name: string }> = {
  ky: { short: 'KG', name: 'Кыргызча' },
  ru: { short: 'RU', name: 'Русский' },
};

export default function LanguageSwitch() {
  const { lang, setLang, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t.common.language}
      className="inline-flex rounded-lg bg-slate-100 p-0.5"
    >
      {languages.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={lang === l}
          aria-label={labels[l].name}
          onClick={() => setLang(l)}
          className={cn(
            'rounded-md px-2.5 py-1 text-xs font-bold transition-colors',
            lang === l
              ? 'text-brand-800 bg-white shadow-sm'
              : 'text-slate-500 hover:text-slate-800',
          )}
        >
          {labels[l].short}
        </button>
      ))}
    </div>
  );
}
