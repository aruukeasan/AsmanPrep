import { useEffect, useState, type ReactNode } from 'react';
import { useI18n } from '../i18n/context';
import { API_URL, fetchContent } from './api';
import { demoContent, type Content } from './build';
import { ContentContext } from './context';

/**
 * Loads the catalog once, when the website opens.
 * - No VITE_API_URL: uses the demo data right away (no waiting).
 * - With VITE_API_URL: shows a short loading screen, then the server's content;
 *   if the server fails or is slow (5 s), falls back to the demo data.
 * Content never changes after that, so a test in progress is never disturbed.
 */
export function ContentProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [content, setContent] = useState<Content | null>(API_URL ? null : demoContent);

  useEffect(() => {
    if (!API_URL) return;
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
