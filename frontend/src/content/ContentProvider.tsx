import { useEffect, useState, type ReactNode } from 'react';
import { useI18n } from '../i18n/context';
import { fetchContent } from './api';
import { demoContent, type Content } from './build';
import { ContentContext } from './context';

/**
 * Loads the catalog once, when the website opens: a short loading screen, then the server's
 * content. If the server fails or is slow (5 s, e.g. asleep on the free plan), the built-in
 * demo data is used instead. Content never changes after that, so a test is never disturbed.
 */
export function ContentProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [content, setContent] = useState<Content | null>(null);

  useEffect(() => {
    let active = true;
    fetchContent().then((loaded) => {
      if (active) setContent(loaded ?? demoContent);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!content) {
    return (
      <div className="flex min-h-dvh items-center justify-center" role="status" aria-busy="true">
        <span className="border-brand-100 border-t-brand-700 size-8 animate-spin rounded-full border-4" />
        <span className="sr-only">{t.common.loading}</span>
      </div>
    );
  }
  return <ContentContext.Provider value={content}>{children}</ContentContext.Provider>;
}
