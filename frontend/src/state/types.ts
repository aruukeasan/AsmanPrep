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
