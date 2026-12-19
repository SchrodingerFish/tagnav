import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
  HomeClient: () => <div>home-dashboard</div>,
}));

const initialData = { categories: [], tags: [] };

describe('HomeShell', () => {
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

  it('renders the dashboard when authenticated', () => {
    authState.user = { id: 1, username: 'alice', role: 'USER' };
    render(<HomeShell initialData={initialData} />);

    expect(screen.getByText('home-dashboard')).toBeInTheDocument();
    expect(screen.queryByText('auth-screen')).not.toBeInTheDocument();
  });
});
