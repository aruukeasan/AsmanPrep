import { Link } from 'react-router-dom';
import { brand } from '../../config';
import { useI18n } from '../../i18n/context';
import Badge from '../ui/Badge';
import Container from './Container';
import Logo from './Logo';

export default function Footer() {
  const { t, lang } = useI18n();
  const links = [
    { to: '/diagnostic', label: t.common.freeTest },
    { to: '/packages', label: t.nav.packages },
    { to: '/parent', label: t.nav.parents },
    { to: '/tutor-panel', label: t.nav.tutors },
    { to: '/dev', label: t.footer.devLink },
  ];
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <Container className="flex flex-col gap-6 py-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-slate-600">{brand.tagline[lang]}</p>
          <Badge tone="warning">{t.common.demoBadge}</Badge>
          <p className="max-w-xs text-xs text-slate-500">{t.footer.note}</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
          {links.map((l) => (
            <Link key={l.to} to={l.to} className="py-1 text-slate-600 hover:text-slate-900">
              {l.label}
            </Link>
          ))}
        </nav>
      </Container>
      <Container className="border-t border-slate-100 py-4 text-xs text-slate-500">
        © 2026 {brand.name}. {t.footer.rights} · {brand.telegram}
      </Container>
    </footer>
  );
}
