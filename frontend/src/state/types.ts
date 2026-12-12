import type { PackageId, RegionId, TeachingLang } from '../data';

export type Profile = {
  name: string;
  grade: 10 | 11;
  region: RegionId;
  testLanguage: TeachingLang;
  parentContact: string;
  isAdult: boolean;
  parentConsent: boolean;
  createdAt: string;
};

export type DiagnosticState = {
  /** Which questions this test used (saved since B3; older saves don't have it). */
  questionIds?: string[];
  /** Selected option index per question (null = skipped). Same order as questionIds. */
  answers: (number | null)[];
  startedAt: string;
  finishedAt?: string;
  durationSec?: number;
  /** Id on the server once saved there (logged-in students, since B5). */
  savedId?: number;
  /** The server refused it for good (e.g. a question was deleted): don't try again. */
  saveRefused?: boolean;
};

export type Purchase = {
  packageId: PackageId;
  method: string;
  amount: number;
  installments: boolean;
  orderId: string;
  paidAt: string;
};

export type AppState = {
  profile: Profile | null;
  diagnostic: DiagnosticState | null;
  purchase: Purchase | null;
};
