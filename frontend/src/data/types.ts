import type { Localized } from '../i18n/types';

export type { Localized };

/** The four sections of the ORT main test. */
export type SectionId = 'math' | 'analogies' | 'reading' | 'grammar';

export type TopicId =
  | 'math-fractions'
  | 'math-powers'
  | 'math-geometry'
  | 'math-statistics'
  | 'math-equations'
  | 'math-percent'
  | 'math-proportions'
  | 'analogies'
  | 'sentence-completion'
  | 'reading-main-idea'
  | 'reading-details'
  | 'grammar-cases'
  | 'grammar-morphology'
  | 'grammar-syntax';

export type Topic = { id: TopicId; section: SectionId; name: Localized };

/**
 * A test question.
 * - `comparison`: math Part I. Compare column A and B; options are the 4 fixed answers.
 * - `choice`: five options А–Д.
 * Grammar and verbal questions are written separately per language (not translated),
 * because the Kyrgyz and Russian tests check different language rules.
 */
export type Question = {
  id: string;
  section: SectionId;
  topic: TopicId;
  type: 'comparison' | 'choice';
  /** Shared reading passage id (reading questions only). */
  passageId?: string;
  prompt: Localized;
  /** Comparison questions only. */
  columnA?: Localized;
  columnB?: Localized;
  /** 5 options for `choice`; omitted for `comparison` (fixed options are used). */
  options?: Localized[];
  /** Index of the correct option (0 = А). */
  correct: number;
  explanation: Localized;
};

export type Passage = { id: string; title: Localized; text: Localized };

export type SubjectId = 'math' | 'kyrgyz' | 'russian' | 'english';
export type TeachingLang = 'ky' | 'ru';
export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type Tutor = {
  id: string;
  name: string;
  initials: string;
  /** Tailwind classes for the initials avatar. */
  avatarClass: string;
  ortScore: number;
  ortYear: number;
  university: Localized;
  city: Localized;
  subjects: SubjectId[];
  languages: TeachingLang[];
  rating: number;
  reviews: number;
  studentsTaught: number;
  /** Average score gain of their students across one season. */
  avgGain: number;
  headline: Localized;
  bio: Localized;
  /** 1:1 price per hour set in the admin (server only; else config.ts). */
  hourlyRate?: number;
};

export type Group = {
  id: string;
  subject: SubjectId;
  level: 1 | 2 | 3;
  tutorId: string;
  language: TeachingLang;
  days: Weekday[];
  time: string;
  capacity: number;
  seatsLeft: number;
  /** Score range this level is for (main-test scale). */
  targetRange: [number, number];
  regions?: boolean;
  startDate: string;
  /** Monthly price set in the admin (server only; else config.ts by level). */
  monthlyPrice?: number;
};

export type PackageId = 'free' | 'pass' | 'group' | 'group-regions' | 'one-on-one';
export type PriceUnit = 'free' | 'month' | 'season' | 'pack';

export type Package = {
  id: PackageId;
  price: number;
  /** Optional upper bound shown as "from–to". */
  priceMax?: number;
  unit: PriceUnit;
  name: Localized;
  description: Localized;
  features: Localized[];
  popular?: boolean;
  installments?: boolean;
  includesLessons: boolean;
};

export type SectionScores = Record<SectionId, number>;

export type MockResult = {
  id: string;
  date: string;
  label: Localized;
  score: number;
  /** Percent correct per section (0–100). */
  sections: SectionScores;
};

export type RegionId =
  | 'bishkek'
  | 'osh-city'
  | 'chui'
  | 'osh'
  | 'jalal-abad'
  | 'issyk-kul'
  | 'naryn'
  | 'talas'
  | 'batken';

export type Region = { id: RegionId; name: Localized; city: Localized };

export type HomeworkItem = {
  id: string;
  title: Localized;
  topic: TopicId;
  due: string;
  done: boolean;
  questions: number;
};

export type Lesson = {
  id: string;
  groupId: string;
  date: string;
  time: string;
  topic: Localized;
};

export type Student = {
  id: string;
  name: string;
  firstName: string;
  grade: 10 | 11;
  region: RegionId;
  testLanguage: TeachingLang;
  groupId: string;
  targetScore: number;
  streakDays: number;
  results: MockResult[];
  weakTopics: TopicId[];
  parent: { name: string; telegram: string; relation: Localized };
  attendance: { attended: number; total: number };
  homework: HomeworkItem[];
  lessons: Lesson[];
  tutorComment: Localized;
};

/** Lighter record used for group rosters in the tutor panel. */
export type RosterStudent = {
  id: string;
  name: string;
  region: RegionId;
  groupId: string;
  latestScore: number;
  previousScore: number;
  weakTopics: TopicId[];
  homeworkDone: number;
  homeworkTotal: number;
};
