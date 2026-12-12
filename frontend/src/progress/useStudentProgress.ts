import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import type { Progress } from './types';

type Loaded = { id: number; progress: Progress | null };

/** One student's progress, for a parent (GET /api/progress/<id>/). id null = nothing to load. */
export function useStudentProgress(id: number | null) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (id === null) return;
    let active = true;
    apiFetch<Progress>(`/api/progress/${id}/`).then((answer) => {
      if (active) setLoaded({ id, progress: answer.ok ? answer.data : null });
    });
    return () => {
      active = false;
    };
  }, [id, attempt]);

  const mine = id !== null && loaded?.id === id ? loaded : null;
  return {
    progress: mine?.progress ?? null,
    loading: id !== null && !mine,
    failed: mine !== null && mine.progress === null,
    reload: () => setAttempt((n) => n + 1),
  };
}
