import type { RegionId, SectionScores, TeachingLang, TopicId } from '../data';

/** One finished test, as the server saved it (GET /api/progress/). */
export type TestResult = {
  id: number;
  kind: 'diagnostic';
  /** Day it was finished, YYYY-MM-DD (Bishkek time). */
  date: string;
  startedAt: string;
  finishedAt: string;
  durationSec: number;
  /** Counted by the server (backend/progress/scoring.py). */
  score: number;
  low: number;
  high: number;
  correct: number;
  total: number;
  /** Percent correct per section (0–100). */
  sections: SectionScores;
  weakTopics: TopicId[];
  questionIds: string[];
  answers: (number | null)[];
};

/** A student and all their results, oldest first. */
export type Progress = {
  student: {
    id: number;
    name: string;
    grade: 10 | 11 | null;
    region: RegionId | null;
    testLanguage: TeachingLang | null;
    targetScore: number | null;
  };
  results: TestResult[];
};
