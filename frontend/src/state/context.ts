import { createContext, useContext } from 'react';
import type { AppState } from './types';

export type AppValue = {
  state: AppState;
  update: (patch: Partial<AppState>) => void;
  reset: () => void;
};

export const AppContext = createContext<AppValue | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}
