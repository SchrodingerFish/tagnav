import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from './AuthProvider';
import { authService } from '@/lib/api';
import { clearAuthToken, getAuthToken, requestAuth, saveAuthToken } from '@/lib/auth';

vi.mock('@/lib/api', () => ({
  authService: {
    login: vi.fn(),
    register: vi.fn(),
    me: vi.fn(),
    logout: vi.fn(),
    updateProfile: vi.fn(),
  },
}));

const alice = { id: 1, username: 'alice', email: 'alice@example.com', role: 'USER' as const };

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    );
  };
}

describe('AuthProvider', () => {
  afterEach(() => {
    act(() => clearAuthToken());
  });

  it('logs in, stores the token and exposes the current user', async () => {
    vi.mocked(authService.login).mockResolvedValue({ token: 'session-token', user: alice });
    const { result } = renderHook(() => useAuth(), { wrapper: createWrapper() });

    expect(result.current.user).toBeNull();
    expect(result.current.loading).toBe(false);

    await act(async () => {
      await result.current.login({ username: 'alice', password: 'password123' });
    });

    await waitFor(() => {
      expect(result.current.user?.username).toBe('alice');
    });
    expect(getAuthToken()).toBe('session-token');
    expect(authService.login).toHaveBeenCalledWith({ username: 'alice', password: 'password123' });
  });

  it('restores the session from an existing stored token', async () => {
    saveAuthToken('stored-token');
    vi.mocked(authService.me).mockResolvedValue(alice);
    const { result } = renderHook(() => useAuth(), { wrapper: createWrapper() });

    expect(result.current.loading).toBe(true);
    await waitFor(() => {
      expect(result.current.user?.username).toBe('alice');
    });
    expect(result.current.loading).toBe(false);
    expect(authService.me).toHaveBeenCalledTimes(1);
  });

  it('updates the cached user after profile changes', async () => {
    vi.mocked(authService.login).mockResolvedValue({ token: 'session-token', user: alice });
    vi.mocked(authService.updateProfile).mockResolvedValue({
      ...alice,
      email: 'new@example.com',
    });
    const { result } = renderHook(() => useAuth(), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.login({ username: 'alice', password: 'password123' });
    });
    await act(async () => {
      await result.current.updateProfile({ username: 'alice', email: 'new@example.com' });
    });

    await waitFor(() => {
      expect(result.current.user?.email).toBe('new@example.com');
    });
  });

  it('clears local state on logout and on unauthorized events', async () => {
    vi.mocked(authService.login).mockResolvedValue({ token: 'session-token', user: alice });
    vi.mocked(authService.logout).mockResolvedValue(undefined);
    const { result } = renderHook(() => useAuth(), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.login({ username: 'alice', password: 'password123' });
    });
    await act(async () => {
      await result.current.logout();
    });

    await waitFor(() => {
      expect(result.current.user).toBeNull();
    });
    expect(getAuthToken()).toBe('');

    await act(async () => {
      await result.current.login({ username: 'alice', password: 'password123' });
    });
    await act(async () => {
      requestAuth();
    });

    await waitFor(() => {
      expect(result.current.user).toBeNull();
    });
  });
});
