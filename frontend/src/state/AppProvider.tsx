import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadJSON, removeKey, saveJSON } from '../lib/storage';
import { AppContext } from './context';
import type { AppState } from './types';

const STORAGE_KEY = 'state';
const emptyState: AppState = { profile: null, diagnostic: null, purchase: null };

/** Demo app state, persisted to localStorage (safe wrappers, see lib/storage). */
export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => ({
    ...emptyState,
    ...loadJSON<Partial<AppState>>(STORAGE_KEY, {}),
  }));

  useEffect(() => {
    saveJSON(STORAGE_KEY, state);
  }, [state]);

  const update = useCallback((patch: Partial<AppState>) => {
    setState((s) => ({ ...s, ...patch }));
  }, []);

  const reset = useCallback(() => {
    removeKey(STORAGE_KEY);
    setState(emptyState);
  }, []);

  const value = useMemo(() => ({ state, update, reset }), [state, update, reset]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
