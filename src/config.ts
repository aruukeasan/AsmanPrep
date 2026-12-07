/**
 * Single source of truth for brand, colors and prices.
 * Change a value here and it updates across the whole app.
 */

export const brand = {
  name: 'AsmanPrep',
  /** Short tagline per language (UI copy lives in i18n files; tagline is brand-level). */
  tagline: {
    ky: 'ЖРТда бийик балл — асмандай бийик максат', // TODO: native check
    ru: 'Высокий балл ОРТ — цель выше неба',
  },
  telegram: '@asmanprep_demo',
  phone: '+996 700 000 000',
  email: 'hello@asmanprep.demo',
} as const;

/**
 * Accent palette: mountain teal. Used by Tailwind via CSS variables in index.css
 * (keep the two in sync if you change the colors).
 */
export const colors = {
  accent: '#0f766e', // teal-700 — primary buttons, links
  accentDark: '#115e59', // teal-800 — hover
  accentLight: '#ccfbf1', // teal-100 — tints, badges
  ink: '#0f172a', // slate-900 — headings
  muted: '#64748b', // slate-500 — secondary text
} as const;

export const currency = 'сом';

/** All prices in som. */
export const prices = {
  /** Group lessons, per subject per month (6–8 students, 2 lessons/week). */
  group: { min: 2000, max: 3000, standard: 2500, byLevel: { 1: 2000, 2: 2500, 3: 3000 } },
  /** Cheaper online group option for students outside Bishkek. */
  groupRegions: 1500,
  /** 1:1 tutoring per hour, sold in packs. */
  oneOnOne: {
    min: 500,
    max: 800,
    standard: 650,
    packSize: 8,
    /** Hourly rate per tutor (within min–max). */
    byTutor: { nurlan: 800, aibek: 700, aizada: 600, begimai: 550, timur: 500 } as Record<
      string,
      number
    >,
  },
  /** Platform pass: practice + mock tests + tracking, no lessons, for Feb–May season. */
  platformPass: { min: 990, max: 1490, standard: 1290 },
  /** Free tier: diagnostic + 1 mock test per month. */
  free: 0,
  /** Season = number of months (Feb–May) used for season totals and installments. */
  seasonMonths: 4,
} as const;

/** Exam facts used by scoring and copy. */
export const exam = {
  mainMaxScore: 245,
  subjectMaxScore: 150,
  universityThreshold: 110,
  mainQuestions: 150,
  mainMinutes: 215,
  optionLabels: ['А', 'Б', 'В', 'Г', 'Д'] as const,
  studentsPerYear: 70000,
} as const;

/** Default and supported UI languages. Kyrgyz first. */
export const languages = ['ky', 'ru'] as const;
export type Lang = (typeof languages)[number];
export const defaultLang: Lang = 'ky';
