import { createContext, useContext } from 'react';
import type { ApiResult } from '../lib/api';
import type { Me, ParentSignUp, StudentSignUp } from './types';

type UserResult = ApiResult<{ user: Me | null }>;

export type AuthValue = {
  /** null = not logged in. */
  user: Me | null;
  /** false until we've asked the server who is logged in. */
  ready: boolean;
  login: (phone: string, password: string) => Promise<UserResult>;
  logout: () => Promise<void>;
  registerStudent: (data: StudentSignUp) => Promise<UserResult>;
  registerParent: (data: ParentSignUp) => Promise<UserResult>;
  linkChild: (inviteCode: string) => Promise<UserResult>;
  /** Students: replace the invite code (the old one stops working). */
  renewInviteCode: () => Promise<UserResult>;
  /** Students: stop a parent from seeing their results. */
  removeParent: (parentId: number) => Promise<UserResult>;
};

export const AuthContext = createContext<AuthValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

/** Where to go after logging in, by role. */
export function homeFor(user: Me): string {
  if (user.role === 'parent') return '/parent';
  if (user.role === 'tutor') return '/tutor-panel';
  return '/dashboard';
}
