import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useI18n } from '../../i18n/context';
import { cn } from '../../lib/cn';
import Button from '../ui/Button';
import Container from './Container';
import LanguageSwitch from './LanguageSwitch';
import Logo from './Logo';

export default function Header() {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();
  const nav = [
    { to: '/packages', label: t.nav.packages },
    { to: '/dashboard', label: t.nav.dashboard },
    { to: '/parent', label: t.nav.parents },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link to="/" aria-label={t.common.home} onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        <nav aria-label={t.nav.main} className="hidden items-center gap-1 md:flex">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-3 py-2 text-sm font-medium',
                  isActive ? 'text-brand-800' : 'text-slate-600 hover:text-slate-900',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitch />
          <span className="hidden sm:block">
            <Button to="/diagnostic" size="sm">
              {t.common.freeTest}
            </Button>
          </span>
          <button
            type="button"
            className="-mr-2 rounded-lg p-2 text-slate-700 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={t.common.menu}
            onClick={() => setOpen((o) => !o)}
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </Container>

      {open && (
        <nav
          id="mobile-nav"
          aria-label={t.nav.main}
          className="border-t border-slate-200 bg-white md:hidden"
        >
          <Container className="flex flex-col py-2">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-3 text-base font-medium text-slate-700"
              >
                {item.label}
              </NavLink>
            ))}
            <Button to="/diagnostic" fullWidth className="my-2" onClick={() => setOpen(false)}>
              {t.common.freeTest}
            </Button>
          </Container>
        </nav>
      )}
    </header>
  );
}
