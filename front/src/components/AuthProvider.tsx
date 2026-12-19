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
  const token = useSyncExternalStore(subscribeAuthToken, getAuthToken, getServerToken);
  const hasToken = Boolean(token);

  const meQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => authService.me(),
    enabled: hasToken,
    retry: false,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    const handleUnauthorized = () => {
      queryClient.setQueryData(['auth', 'me'], null);
    };
    window.addEventListener(AUTH_EVENTS.required, handleUnauthorized);
    return () => window.removeEventListener(AUTH_EVENTS.required, handleUnauthorized);
  }, [queryClient]);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const response = await authService.login(payload);
      saveAuthToken(response.token);
      queryClient.setQueryData(['auth', 'me'], response.user);
    },
    [queryClient]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const response = await authService.register(payload);
      saveAuthToken(response.token);
      queryClient.setQueryData(['auth', 'me'], response.user);
    },
    [queryClient]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local session even if the server request fails.
    } finally {
      clearAuthToken();
      queryClient.setQueryData(['auth', 'me'], null);
      queryClient.removeQueries({ queryKey: ['tags'] });
      queryClient.removeQueries({ queryKey: ['categories'] });
    }
  }, [queryClient]);

  const updateProfile = useCallback(
    async (payload: UpdateProfilePayload) => {
      const updated = await authService.updateProfile(payload);
      queryClient.setQueryData(['auth', 'me'], updated);
    },
    [queryClient]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user: meQuery.data ?? null,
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
