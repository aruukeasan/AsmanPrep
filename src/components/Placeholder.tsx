import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/context';
import type { Dict } from '../i18n/types';

type Props = { page: keyof Dict['pages']; route: string };

/** Temporary page body used until each screen is built. */
export default function Placeholder({ page, route }: Props) {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <p className="text-sm text-slate-500">{route}</p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">{t.pages[page]}</h1>
      <p className="mt-4 text-slate-600">{t.common.placeholder}</p>
      <Link to="/" className="text-brand-700 mt-6 inline-block underline">
        ← {t.common.home}
      </Link>
    </div>
  );
}
