import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '../auth/context';
import { apiFetch } from '../lib/api';
import { useApp } from '../state/context';
import type { DiagnosticState } from '../state/types';
import { ProgressContext, type ProgressValue } from './context';
import type { Progress, TestResult } from './types';

type Loaded = { userId: number; progress: Progress | null; failed: boolean };

/** A finished test on this device that isn't on the server yet. */
function waitingTest(d: DiagnosticState | null): DiagnosticState | null {
  return d?.finishedAt && d.questionIds && !d.savedId && !d.saveRefused ? d : null;
}

/**
 * For a logged-in student:
 * 1. Saves a finished diagnostic to the server (POST /api/results/). Also the one taken
 *    BEFORE signing up: sign up after the test and the result moves into the new account.
 * 2. Loads all their results (GET /api/progress/) for the dashboard and results page.
 */
export function ProgressProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { state, update } = useApp();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const userId = user?.role === 'student' ? user.id : null;
  const waiting = waitingTest(state.diagnostic);
  const waitingKey = userId !== null && waiting ? waiting.startedAt : null;

  // The effect below reads the newest state through refs, without restarting on every answer.
  const latest = useRef({ diagnostic: state.diagnostic, update });
  useEffect(() => {
    latest.current = { diagnostic: state.diagnostic, update };
  });

  useEffect(() => {
    if (userId === null) return;
    let active = true;

    const markTest = (startedAt: string, patch: Partial<DiagnosticState>) => {
      const { diagnostic, update } = latest.current;
      // Only if it's still the same test (not a retake started meanwhile).
      if (diagnostic?.startedAt === startedAt) update({ diagnostic: { ...diagnostic, ...patch } });
    };

    (async () => {
      const test = waitingTest(latest.current.diagnostic);
      if (test) {
        const saved = await apiFetch<{ result: TestResult }>('/api/results/', {
          method: 'POST',
          body: {
            kind: 'diagnostic',
            questionIds: test.questionIds,
            answers: test.answers,
            startedAt: test.startedAt,
            durationSec: test.durationSec ?? 0,
          },
        });
        if (saved.ok) markTest(test.startedAt, { savedId: saved.data.result.id });
        // 400: the server will never take it (e.g. a question was deleted). Don't keep trying.
        else if (saved.status === 400) markTest(test.startedAt, { saveRefused: true });
        if (!active) return;
        setSaveFailed(!saved.ok && saved.status !== 400);
      }
      const answer = await apiFetch<Progress>('/api/progress/');
      if (!active) return;
      setLoaded({ userId, progress: answer.ok ? answer.data : null, failed: !answer.ok });
    })();

    return () => {
      active = false;
    };
  }, [userId, waitingKey, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  const value = useMemo<ProgressValue>(() => {
    const mine = userId !== null && loaded?.userId === userId ? loaded : null;
    return {
      progress: mine?.progress ?? null,
      loading: userId !== null && !mine,
      failed: mine?.failed ?? false,
      saveFailed: userId !== null && saveFailed && waiting !== null,
      reload,
    };
  }, [userId, loaded, saveFailed, waiting, reload]);

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}
