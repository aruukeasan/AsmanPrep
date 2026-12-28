import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { apiFetch } from '../lib/api';
import { useApp } from '../state/context';
import { AuthContext, type AuthValue } from './context';
import type { Me, ParentSignUp, StudentSignUp } from './types';

type UserAnswer = { user: Me | null };

const hasCsrfCookie = () => /(?:^|;\s*)csrftoken=/.test(document.cookie);

/**
 * Knows who is logged in. Asks the server once when the website opens (GET /api/auth/me/,
 * which also gives the browser its CSRF cookie). Pages read it with useAuth().
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { update, reset } = useApp();
  const [user, setUser] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);

  /** Keep the demo app state in step with the real account (pages still read state.profile). */
  const remember = useCallback(
    (me: Me | null) => {
      setUser(me);
      if (me?.student) {
        const s = me.student;
        update({
          profile: {
            name: me.name,
            grade: s.grade,
            region: s.region,
            testLanguage: s.testLanguage,
            parentContact: s.parentContact,
            isAdult: s.isAdult,
            parentConsent: s.parentConsent,
            createdAt: new Date().toISOString(),
          },
        });
      }
    },
    [update],
  );

  useEffect(() => {
    let active = true;
    apiFetch<UserAnswer>('/api/auth/me/').then((result) => {
      if (!active) return;
      if (result.ok) remember(result.data.user);
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, [remember]);

  /** Send a form. Gets the CSRF cookie first if we don't have it yet (e.g. server was asleep). */
  const send = useCallback(
    async (path: string, body: unknown) => {
      if (!hasCsrfCookie()) await apiFetch('/api/auth/me/');
      const result = await apiFetch<UserAnswer>(path, { method: 'POST', body });
      if (result.ok) remember(result.data.user);
      return result;
    },
    [remember],
  );

  const value = useMemo<AuthValue>(
    () => ({
      user,
      ready,
      login: (phone, password) => send('/api/auth/login/', { phone, password }),
      registerStudent: (data: StudentSignUp) => send('/api/auth/register/student/', data),
      registerParent: (data: ParentSignUp) => send('/api/auth/register/parent/', data),
      linkChild: (inviteCode) => send('/api/auth/link-child/', { inviteCode }),
      renewInviteCode: () => send('/api/auth/invite-code/renew/', {}),
      removeParent: (parentId) => send(`/api/auth/parents/${parentId}/remove/`, {}),
      logout: async () => {
        await send('/api/auth/logout/', {});
        // A shared phone or computer: forget this person's demo progress too.
        reset();
        setUser(null);
      },
    }),
    [user, ready, send, reset],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
