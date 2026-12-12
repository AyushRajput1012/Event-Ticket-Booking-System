/**
 * Holds the logged-in user and exposes login / register / logout.
 * The session is persisted in localStorage so a refresh keeps the user signed in.
 */
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as authApi from '../api/auth';
import { setUnauthorizedHandler } from '../lib/apiClient';
import { clearSession, loadSession, saveSession } from '../lib/session';
import type { AuthUser, Session } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  isAdmin: boolean;
  login: (credentials: { email: string; password: string }) => Promise<AuthUser>;
  register: (input: { name: string; email: string; password: string }) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(() => loadSession());

  const startSession = useCallback((next: Session) => {
    saveSession(next);
    setSession(next);
    return next.user;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setSession(null);
    queryClient.clear();
  }, [queryClient]);

  // If the API rejects our token (expired), sign the user out.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      isAdmin: session?.user.role === 'ADMIN',
      login: async (credentials) => startSession(await authApi.login(credentials)),
      register: async (input) => startSession(await authApi.register(input)),
      logout,
    }),
    [session, startSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
