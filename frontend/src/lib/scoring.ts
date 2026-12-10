import { exam } from '../config';
import {
  diagnosticQuestions,
  sections,
  type Question,
  type SectionId,
  type TopicId,
} from '../data';

/**
 * Rough score model for the prototype — NOT the official ORT scaling.
 *
 * 1. Percent correct per section from the diagnostic.
 * 2. Weighted by how many questions each section has on the real main test
 *    (math 60, others 30 each → math counts double).
 * 3. Mapped onto the scaled range with a curve (score = MIN + SPAN × p^CURVE): a short,
 *    easier diagnostic overestimates strong students, so the top end is compressed.
 * 4. Shown as a range (± MARGIN) because 15 questions is a small sample.
 * These constants are the "calibration" that would be tuned with real ORT results.
 */
export const MIN_SCALED = 40;
export const MARGIN = 12;
export const SPAN = 195;
export const CURVE = 1.5;

export type SectionResult = { section: SectionId; correct: number; total: number; percent: number };
export type DiagnosticResult = {
  correctCount: number;
  total: number;
  sectionResults: SectionResult[];
  weightedPercent: number;
  point: number;
  low: number;
  high: number;
  weakTopics: TopicId[];
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function percentToScaled(fraction: number): number {
  return Math.min(exam.mainMaxScore, Math.round(MIN_SCALED + SPAN * fraction ** CURVE));
}

export function scoreDiagnostic(
  answers: (number | null)[],
  questions: Question[] = diagnosticQuestions,
): DiagnosticResult {
  const isCorrect = (i: number) => answers[i] === questions[i].correct;

  const sectionResults: SectionResult[] = sections.map((s) => {
    const idx = questions.map((q, i) => (q.section === s.id ? i : -1)).filter((i) => i >= 0);
    const correct = idx.filter(isCorrect).length;
    return {
      section: s.id,
      correct,
      total: idx.length,
      percent: idx.length ? Math.round((correct / idx.length) * 100) : 0,
    };
  });

  const weightSum = sections.reduce((sum, s) => sum + s.ortCount, 0);
  const weightedPercent =
    sections.reduce((sum, s, i) => {
      const r = sectionResults[i];
      return sum + (r.total ? r.correct / r.total : 0) * s.ortCount;
    }, 0) / weightSum;

  const point = percentToScaled(weightedPercent);

  // Weak topics: lowest accuracy first; ties broken by section weight (math matters most).
  const topicStats = new Map<TopicId, { correct: number; total: number; weight: number }>();
  questions.forEach((q, i) => {
    const weight = sections.find((s) => s.id === q.section)?.ortCount ?? 0;
    const stat = topicStats.get(q.topic) ?? { correct: 0, total: 0, weight };
    stat.total += 1;
    if (isCorrect(i)) stat.correct += 1;
    topicStats.set(q.topic, stat);
  });
  const weakTopics = [...topicStats.entries()]
    .filter(([, s]) => s.correct < s.total)
    .sort(
      (a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total || b[1].weight - a[1].weight,
    )
    .slice(0, 3)
    .map(([id]) => id);

  return {
    correctCount: questions.filter((_, i) => isCorrect(i)).length,
    total: questions.length,
    sectionResults,
    weightedPercent,
    point,
    low: clamp(point - MARGIN, MIN_SCALED, exam.mainMaxScore),
    high: clamp(point + MARGIN, MIN_SCALED, exam.mainMaxScore),
    weakTopics,
  };
}
