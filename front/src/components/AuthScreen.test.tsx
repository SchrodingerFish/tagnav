import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthScreen } from './AuthScreen';

const { login, register } = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
}));

vi.mock('@/components/AuthProvider', () => ({
  useAuth: () => ({ user: null, loading: false, login, register, logout: vi.fn(), updateProfile: vi.fn() }),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

function renderScreen() {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthScreen />
    </QueryClientProvider>
  );
}

describe('AuthScreen', () => {
  it('submits login credentials', async () => {
    const user = userEvent.setup();
    login.mockResolvedValue(undefined);
    renderScreen();

    await user.type(screen.getByPlaceholderText('auth.usernamePlaceholder'), 'alice');
    await user.type(screen.getByPlaceholderText('auth.passwordPlaceholder'), 'password123');
    await user.click(screen.getByRole('button', { name: 'auth.loginSubmit' }));

    await waitFor(() => {
      expect(login).toHaveBeenCalledWith({ username: 'alice', password: 'password123' });
    });
  });

  it('switches to registration and submits profile fields', async () => {
    const user = userEvent.setup();
    register.mockResolvedValue(undefined);
    renderScreen();

    await user.click(screen.getByRole('button', { name: 'auth.registerTab' }));
    await user.type(screen.getByPlaceholderText('auth.usernamePlaceholder'), 'bob');
    await user.type(screen.getByPlaceholderText('auth.emailPlaceholder'), 'bob@example.com');
    await user.type(screen.getByPlaceholderText('auth.phonePlaceholder'), '13800138000');
    await user.type(screen.getByPlaceholderText('auth.passwordPlaceholder'), 'password123');
    await user.click(screen.getByRole('button', { name: 'auth.registerSubmit' }));

    await waitFor(() => {
      expect(register).toHaveBeenCalledWith({
        username: 'bob',
        password: 'password123',
        email: 'bob@example.com',
        phone: '13800138000',
      });
    });
  });
});
