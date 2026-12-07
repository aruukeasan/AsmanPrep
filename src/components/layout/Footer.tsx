import { Link } from 'react-router-dom';
import { brand } from '../../config';
import Badge from '../ui/Badge';
import Container from './Container';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <Container className="flex flex-col gap-6 py-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-slate-500">{brand.tagline.ky}</p>
          <Badge tone="warning">Прототип — демо маалыматтар</Badge>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
          <Link to="/diagnostic" className="text-slate-600 hover:text-slate-900">
            Акысыз тест
          </Link>
          <Link to="/packages" className="text-slate-600 hover:text-slate-900">
            Тарифтер
          </Link>
          <Link to="/parent" className="text-slate-600 hover:text-slate-900">
            Ата-энелерге
          </Link>
          <Link to="/tutor-panel" className="text-slate-600 hover:text-slate-900">
            Тьюторлорго
          </Link>
          <Link to="/dev" className="text-slate-600 hover:text-slate-900">
            Design system
          </Link>
        </nav>
      </Container>
      <Container className="border-t border-slate-100 py-4 text-xs text-slate-400">
        © 2026 {brand.name}. {brand.telegram}
      </Container>
    </footer>
  );
}
