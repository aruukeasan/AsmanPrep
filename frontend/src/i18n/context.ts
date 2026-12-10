import { createContext, useContext } from 'react';
import type { Lang } from '../config';
import type { Dict, Localized } from './types';

export type I18nValue = { lang: Lang; setLang: (l: Lang) => void; t: Dict };

export const I18nContext = createContext<I18nValue | null>(null);

/** Access the current language, a setter and the translation dictionary `t`. */
export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}

/** Replace {name} placeholders: fmt('{n} of {total}', { n: 1, total: 5 }) */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
}

/** Pick the current language from a { ky, ru } object. */
export function useLocalize() {
  const { lang } = useI18n();
  return (value: Localized) => value[lang];
}
