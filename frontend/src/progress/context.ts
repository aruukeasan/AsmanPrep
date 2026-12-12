import { createContext, useCallback, useContext } from 'react';
import { fmt, useI18n } from '../i18n/context';
import type { DiagnosticState } from '../state/types';
import type { Progress, TestResult } from './types';

export type ProgressValue = {
  /** The logged-in student's progress; null if not a student, or not loaded yet. */
  progress: Progress | null;
  /** True while a logged-in student's progress is first being loaded. */
  loading: boolean;
  /** True if the server couldn't be reached (asleep, no internet). */
  failed: boolean;
  /** True if the last finished test couldn't be saved yet (it will be tried again). */
  saveFailed: boolean;
  /** Try again: save the waiting test, then reload. */
  reload: () => void;
};

export const ProgressContext = createContext<ProgressValue | null>(null);

export function useMyProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useMyProgress must be used inside <ProgressProvider>');
  return ctx;
}

/** A saved result in the shape the diagnostic and results pages use. */
export function toDiagnostic(r: TestResult): DiagnosticState {
  return {
    questionIds: r.questionIds,
    answers: r.answers,
    startedAt: r.startedAt,
    finishedAt: r.finishedAt,
    durationSec: r.durationSec,
    savedId: r.id,
  };
}

/** Name of each result for charts and tables: "Диагностика", or "Диагностика 2" if there are several. */
export function useResultLabel() {
  const { t } = useI18n();
  return useCallback(
    (results: TestResult[], index: number) => {
      const diagnostics = results.filter((r) => r.kind === 'diagnostic').length;
      if (diagnostics < 2) return t.progress.diagnostic;
      const n = results.slice(0, index + 1).filter((r) => r.kind === 'diagnostic').length;
      return fmt(t.progress.diagnosticN, { n });
    },
    [t],
  );
}
