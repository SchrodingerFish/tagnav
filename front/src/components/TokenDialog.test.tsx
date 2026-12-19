import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TokenDialog } from './TokenDialog';
import { clearApiToken, requestAuth, TOKEN_COOKIE } from '@/lib/auth';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
}));

function renderDialog() {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <TokenDialog />
    </QueryClientProvider>
  );
}

describe('TokenDialog', () => {
  afterEach(() => {
    clearApiToken();
  });

  it('opens on auth required event and saves the token', async () => {
    const user = userEvent.setup();
    renderDialog();

    act(() => {
      requestAuth();
    });
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const input = screen.getByPlaceholderText('auth.placeholder');
    await user.type(input, '  secret-token  ');
    await user.click(screen.getByRole('button', { name: 'auth.save' }));

    expect(localStorage.getItem('tagnav_api_token')).toBe('secret-token');
    expect(document.cookie).toContain(`${TOKEN_COOKIE}=secret-token`);
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('shows an error when submitting an empty token', async () => {
    const user = userEvent.setup();
    renderDialog();

    act(() => {
      requestAuth();
    });
    await user.click(screen.getByRole('button', { name: 'auth.save' }));

    expect(screen.getByRole('alert')).toHaveTextContent('auth.required');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
