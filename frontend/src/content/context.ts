import { createContext, useContext } from 'react';
import type { Question } from '../data';
import type { DiagnosticState } from '../state/types';
import { demoContent, type Content } from './build';

export const ContentContext = createContext<Content>(demoContent);

/** Questions, tutors, groups and packages — from the server, or the demo data. */
export function useContent() {
  return useContext(ContentContext);
}

/**
 * The questions a saved diagnostic was taken with, in the same order as its answers.
 * Returns null if they no longer match (e.g. a question was unpublished in the admin):
 * then the page offers a fresh test instead of showing wrong results.
 */
export function diagnosticQuestionsFor(
  diagnostic: DiagnosticState,
  content: Content,
): Question[] | null {
  const ids = diagnostic.questionIds ?? content.diagnosticQuestions.map((q) => q.id);
  const questions = ids.map((id) => content.questionsById[id]);
  if (questions.length !== diagnostic.answers.length) return null;
  if (questions.some((q) => q === undefined)) return null;
  return questions as Question[];
}
