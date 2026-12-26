'use client';

import { authService } from '@/lib/api';
import type { LoginPayload, RegisterPayload, UpdateProfilePayload, User } from '@/lib/api';
import {
  AUTH_EVENTS,
  clearAuthToken,
  getAuthToken,
  saveAuthToken,
  subscribeAuthToken,
} from '@/lib/auth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const meKey = ['auth', 'me'] as const;

export function AuthProvider({
  children,
  initialHasToken = false,
}: {
  children: React.ReactNode;
  initialHasToken?: boolean;
}) {
  const queryClient = useQueryClient();
  const getServerToken = useCallback(
    () => (initialHasToken ? '__session__' : ''),
    [initialHasToken]
  );
  const clearLists = useCallback(() => {
    queryClient.removeQueries({ queryKey: ['tags'] });
    queryClient.removeQueries({ queryKey: ['categories'] });
  }, [queryClient]);
  const subscribe = useCallback((notify: () => void) => subscribeAuthToken(() => {
    // Clear the previous session before React reads the new token, including storage events.
    queryClient.removeQueries({ queryKey: meKey });
    clearLists();
    notify();
  }), [queryClient, clearLists]);
  const token = useSyncExternalStore(subscribe, getAuthToken, getServerToken);
  const hasToken = Boolean(token);

  const meQuery = useQuery({
    queryKey: meKey,
    queryFn: ({ signal }) => authService.me(signal),
    enabled: hasToken,
    retry: false,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    const handleUnauthorized = () => {
      void queryClient.cancelQueries({ queryKey: meKey });
      queryClient.setQueryData(meKey, null);
      clearLists();
    };
    window.addEventListener(AUTH_EVENTS.required, handleUnauthorized);
    return () => window.removeEventListener(AUTH_EVENTS.required, handleUnauthorized);
  }, [queryClient, clearLists]);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const response = await authService.login(payload);
      saveAuthToken(response.token);
      queryClient.setQueryData(meKey, response.user);
    },
    [queryClient]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const response = await authService.register(payload);
      saveAuthToken(response.token);
      queryClient.setQueryData(meKey, response.user);
    },
    [queryClient]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local session even if the server request fails.
    } finally {
      if (getAuthToken() === token) clearAuthToken();
    }
  }, [token]);

  const updateProfile = useCallback(
    async (payload: UpdateProfilePayload) => {
      const updated = await authService.updateProfile(payload);
      if (getAuthToken() !== token) return;
      await queryClient.cancelQueries({ queryKey: meKey });
      if (getAuthToken() === token) queryClient.setQueryData(meKey, updated);
    },
    [queryClient, token]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user: hasToken ? meQuery.data ?? null : null,
      loading: hasToken && meQuery.isPending,
      login,
      register,
      logout,
      updateProfile,
    }),
    [meQuery.data, meQuery.isPending, hasToken, login, register, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
