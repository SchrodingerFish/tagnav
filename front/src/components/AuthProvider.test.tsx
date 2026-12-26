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

function createWrapper(queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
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

  it('cancels the old session restore and clears dashboard queries on a cross-tab account change', async () => {
    saveAuthToken('old');
    const client = new QueryClient();
    client.setQueryData(['tags', 1, 'react'], []);
    client.setQueryData(['categories'], []);
    vi.mocked(authService.me).mockReturnValueOnce(new Promise(() => {})).mockResolvedValueOnce(alice);
    const { result } = renderHook(() => useAuth(), { wrapper: createWrapper(client) });
    const signal = vi.mocked(authService.me).mock.calls[0][0];
    expect(signal?.aborted).toBe(false);

    act(() => {
      localStorage.setItem('tagnav_session_token', 'new');
      window.dispatchEvent(new StorageEvent('storage', { key: 'tagnav_session_token' }));
    });
    expect(signal?.aborted).toBe(true);
    expect(client.getQueryData(['tags', 1, 'react'])).toBeUndefined();
    expect(client.getQueryData(['categories'])).toBeUndefined();
    await waitFor(() => expect(result.current.user).toEqual(alice));
    expect(authService.me).toHaveBeenCalledTimes(2);
  });

  it('keeps a new session when a previous logout finishes late', async () => {
    saveAuthToken('first');
    const bob = { ...alice, id: 2, username: 'bob' };
    vi.mocked(authService.me).mockResolvedValueOnce(alice).mockResolvedValueOnce(bob);
    let finish!: () => void;
    vi.mocked(authService.logout).mockReturnValueOnce(new Promise<void>((resolve) => { finish = resolve; }));
    const { result } = renderHook(() => useAuth(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.user).toEqual(alice));
    const logout = result.current.logout();
    act(() => saveAuthToken('second'));
    expect(result.current.user).toBeNull();
    await waitFor(() => expect(result.current.user).toEqual(bob));
    await act(async () => { finish(); await logout; });
    expect(getAuthToken()).toBe('second');
    expect(result.current.user).toEqual(bob);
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
