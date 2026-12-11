import {
  diagnosticQuestions as demoDiagnosticQuestions,
  groups as demoGroups,
  packages as demoPackages,
  passages as demoPassages,
  questions as demoQuestions,
  sections,
  topics,
  tutors as demoTutors,
  type Group,
  type Package,
  type PackageId,
  type Passage,
  type Question,
  type Tutor,
} from '../data';

/** What GET /api/content/ returns (the same shapes as the mock data in src/data). */
export type ContentPayload = {
  questions: Question[];
  diagnosticQuestionIds: string[];
  passages: Passage[];
  tutors: Tutor[];
  groups: Group[];
  packages: Package[];
};

/** Catalog content the pages read through useContent(), plus quick lookups by id. */
export type Content = {
  /** "server" = loaded from the Python backend; "demo" = built-in mock data. */
  source: 'server' | 'demo';
  questions: Question[];
  questionsById: Record<string, Question | undefined>;
  diagnosticQuestions: Question[];
  passagesById: Record<string, Passage | undefined>;
  tutors: Tutor[];
  tutorsById: Record<string, Tutor | undefined>;
  groups: Group[];
  groupsById: Record<string, Group | undefined>;
  packages: Package[];
  packagesById: Partial<Record<PackageId, Package>>;
};

const knownPackages = new Set<string>(demoPackages.map((p) => p.id));
const knownSections = new Set<string>(sections.map((s) => s.id));

function byId<T extends { id: string }>(items: T[]): Record<string, T | undefined> {
  return Object.fromEntries(items.map((item) => [item.id, item]));
}

/**
 * Build the content object. Items the website cannot show yet are dropped, e.g. a question
 * with a topic added in the admin that the website doesn't know, or a group whose tutor is hidden.
 * Returns null if something essential is missing (no diagnostic questions or no packages).
 */
export function buildContent(payload: ContentPayload, source: Content['source']): Content | null {
  const questions = payload.questions.filter(
    (q) => q.topic in topics && knownSections.has(q.section),
  );
  const questionsById = byId(questions);
  const diagnosticQuestions = payload.diagnosticQuestionIds
    .map((id) => questionsById[id])
    .filter((q): q is Question => q !== undefined);
  const tutors = payload.tutors;
  const tutorsById = byId(tutors);
  const groups = payload.groups.filter((g) => tutorsById[g.tutorId]);
  const packages = payload.packages.filter((p) => knownPackages.has(p.id));

  if (diagnosticQuestions.length === 0 || packages.length === 0) return null;

  return {
    source,
    questions,
    questionsById,
    diagnosticQuestions,
    passagesById: byId(payload.passages),
    tutors,
    tutorsById,
    groups,
    groupsById: byId(groups),
    packages,
    packagesById: byId(packages) as Partial<Record<PackageId, Package>>,
  };
}

/** The built-in mock data, used when no server is set up or it doesn't answer. */
export const demoContent = buildContent(
  {
    questions: demoQuestions,
    diagnosticQuestionIds: demoDiagnosticQuestions.map((q) => q.id),
    passages: demoPassages,
    tutors: demoTutors,
    groups: demoGroups,
    packages: demoPackages,
  },
  'demo',
)!;
