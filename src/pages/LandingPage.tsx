import { Link } from 'react-router-dom';

const screens = [
  ['/signup', 'Sign up'],
  ['/diagnostic', 'Diagnostic test'],
  ['/results', 'Results'],
  ['/packages', 'Packages & tutors'],
  ['/tutors/aibek', 'Tutor profile'],
  ['/checkout/group-math', 'Checkout'],
  ['/dashboard', 'Student dashboard'],
  ['/parent', 'Parent report'],
  ['/tutor-panel', 'Tutor panel'],
  ['/dev', 'Design system'],
] as const;

export default function LandingPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-bold text-slate-900">AsmanPrep</h1>
      <p className="mt-2 text-slate-600">Scaffold — all screens:</p>
      <ul className="mt-6 grid gap-2 sm:grid-cols-2">
        {screens.map(([to, label]) => (
          <li key={to}>
            <Link
              to={to}
              className="block rounded-xl border border-slate-200 p-4 hover:bg-slate-50"
            >
              {label} <span className="text-sm text-slate-400">{to}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
