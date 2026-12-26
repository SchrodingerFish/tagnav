import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAuthToken, saveAuthToken } from '@/lib/auth';
import { HomeShell } from './HomeShell';

const { authState } = vi.hoisted(() => ({
  authState: {
    user: null as { id: number; username: string; role: 'ADMIN' | 'USER' } | null,
    loading: false,
  },
}));

vi.mock('@/components/AuthProvider', () => ({
  useAuth: () => ({
    ...authState,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateProfile: vi.fn(),
  }),
}));

vi.mock('@/components/AuthScreen', () => ({
  AuthScreen: () => <div>auth-screen</div>,
}));

vi.mock('@/components/HomeClient', () => ({
  HomeClient: ({ initialData }: { initialData: unknown }) => (
    <div data-seeded={Boolean(initialData)}>home-dashboard</div>
  ),
}));

const initialData = { categories: [], tags: { items: [], nextCursor: null } };

describe('HomeShell', () => {
  afterEach(() => { act(() => clearAuthToken()); });

  beforeEach(() => {
    authState.user = null;
    authState.loading = false;
  });

  it('shows a loading indicator while the session is being restored', () => {
    authState.loading = true;
    const { container } = render(<HomeShell initialData={null} />);

    expect(container.querySelector('.animate-spin')).toBeInTheDocument();
    expect(screen.queryByText('auth-screen')).not.toBeInTheDocument();
    expect(screen.queryByText('home-dashboard')).not.toBeInTheDocument();
  });

  it('renders the auth screen when unauthenticated', () => {
    render(<HomeShell initialData={null} />);

    expect(screen.getByText('auth-screen')).toBeInTheDocument();
    expect(screen.queryByText('home-dashboard')).not.toBeInTheDocument();
  });

  it('uses server data for restoration only, even if the same user signs back in', () => {
    saveAuthToken('original');
    authState.loading = true;
    const { rerender } = render(<HomeShell initialData={initialData} />);
    act(() => window.dispatchEvent(new StorageEvent('storage', { key: 'theme' })));
    authState.loading = false;
    authState.user = { id: 1, username: 'alice', role: 'USER' };
    rerender(<HomeShell initialData={initialData} />);
    expect(screen.getByText('home-dashboard')).toHaveAttribute('data-seeded', 'true');

    act(() => clearAuthToken());
    authState.user = null;
    rerender(<HomeShell initialData={initialData} />);
    act(() => saveAuthToken('new'));
    authState.user = { id: 1, username: 'alice', role: 'USER' };
    rerender(<HomeShell initialData={initialData} />);
    expect(screen.getByText('home-dashboard')).toHaveAttribute('data-seeded', 'false');
  });

  it('renders the dashboard when authenticated', () => {
    authState.user = { id: 1, username: 'alice', role: 'USER' };
    render(<HomeShell initialData={initialData} />);

    expect(screen.getByText('home-dashboard')).toBeInTheDocument();
    expect(screen.queryByText('auth-screen')).not.toBeInTheDocument();
  });
});
