import type { RegionId, TeachingLang } from '../data';

export type Role = 'student' | 'parent' | 'tutor' | 'staff';

/** The logged-in person, as GET /api/auth/me/ returns it. */
export type Me = {
  id: number;
  name: string;
  phone: string;
  role: Role;
  student?: {
    grade: 10 | 11;
    region: RegionId;
    testLanguage: TeachingLang;
    parentContact: string;
    isAdult: boolean;
    parentConsent: boolean;
    inviteCode: string;
    targetScore: number;
  };
  children?: { id: number; name: string; grade: 10 | 11 | null }[];
  tutorId?: string;
};

export type StudentSignUp = {
  name: string;
  phone: string;
  password: string;
  grade: 10 | 11;
  region: RegionId;
  testLanguage: TeachingLang;
  parentContact: string;
  isAdult: boolean;
  parentConsent: boolean;
};

export type ParentSignUp = { name: string; phone: string; password: string; inviteCode: string };
