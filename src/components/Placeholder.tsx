import { Link } from 'react-router-dom';

type Props = { title: string; route: string };

/** Temporary page body used until each screen is built. */
export default function Placeholder({ title, route }: Props) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <p className="text-sm text-slate-500">{route}</p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-4 text-slate-600">Placeholder — coming in a later step.</p>
      <Link to="/" className="mt-6 inline-block text-teal-700 underline">
        ← Home
      </Link>
    </main>
  );
}
