import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/context';
import type { Dict } from '../i18n/types';

const screens = [
  ['/signup', 'signup'],
  ['/diagnostic', 'diagnostic'],
  ['/results', 'results'],
  ['/packages', 'packages'],
  ['/tutors/aibek', 'tutor'],
  ['/checkout/group-math', 'checkout'],
  ['/dashboard', 'dashboard'],
  ['/parent', 'parent'],
  ['/tutor-panel', 'tutorPanel'],
] as const satisfies ReadonlyArray<readonly [string, keyof Dict['pages']]>;

export default function LandingPage() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-bold text-slate-900">AsmanPrep</h1>

      <ul className="mt-6 grid gap-2 sm:grid-cols-2">
        {screens.map(([to, page]) => (
          <li key={to}>
            <Link
              to={to}
              className="block rounded-xl border border-slate-200 p-4 hover:bg-slate-50"
            >
              {t.pages[page]} <span className="text-sm text-slate-400">{to}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
