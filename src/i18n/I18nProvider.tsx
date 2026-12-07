import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { defaultLang, languages, type Lang } from '../config';
import { loadJSON, saveJSON } from '../lib/storage';
import { I18nContext } from './context';
import ky from './ky';
import ru from './ru';
import type { Dict } from './types';

const dictionaries: Record<Lang, Dict> = { ky, ru };

function initialLang(): Lang {
  const saved = loadJSON<string>('lang', defaultLang);
  return (languages as readonly string[]).includes(saved) ? (saved as Lang) : defaultLang;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    saveJSON('lang', next);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, t: dictionaries[lang] }), [lang, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
