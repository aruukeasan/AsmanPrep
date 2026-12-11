import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { brand } from '../../config';
import { useI18n } from '../../i18n/context';
import Footer from './Footer';
import Header from './Header';

export default function Layout() {
  const { pathname, hash } = useLocation();
  const { t, lang } = useI18n();

  // Browser tab title per page, in the current language.
  useEffect(() => {
    const titles: Record<string, string> = {
      signup: pathname.startsWith('/signup/parent') ? t.auth.parentTitle : t.pages.signup,
      login: t.auth.loginTitle,
      diagnostic: t.pages.diagnostic,
      results: t.pages.results,
      packages: t.pages.packages,
      tutors: t.pages.tutor,
      checkout: t.pages.checkout,
      dashboard: t.pages.dashboard,
      parent: t.pages.parent,
      'tutor-panel': t.pages.tutorPanel,
      dev: 'Design system',
    };
    const first = pathname.split('/')[1];
    const page = first === '' ? null : (titles[first] ?? t.pages.notFound);
    document.title = page ? `${page} · ${brand.name}` : `${brand.name} — ${brand.tagline[lang]}`;
  }, [pathname, t, lang]);
  // New page → scroll to top, or to the #anchor if the link has one.
  useEffect(() => {
    if (hash) {
      requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2"
      >
        {t.nav.skip}
      </a>
      <Header />
      <main id="main" className="flex-1">
        <Suspense
          fallback={
            <div className="flex min-h-[50vh] items-center justify-center" aria-busy="true">
              <span className="border-brand-100 border-t-brand-700 size-8 animate-spin rounded-full border-4" />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
