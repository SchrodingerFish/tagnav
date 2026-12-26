import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { authService } from '@/lib/api';
import { clearAuthToken, saveAuthToken } from '@/lib/auth';
import { modal } from '@/lib/modal';
import { USER_EVENTS } from '@/lib/userEvents';
import { useAuth } from './AuthProvider';
import { Providers } from './Providers';

vi.mock('@/lib/api', () => ({ authService: { me: vi.fn() } }));

function CurrentUser() {
  return <span>{useAuth().user?.username}</span>;
}

describe('session dialogs', () => {
  afterEach(() => { act(() => clearAuthToken()); });

  it('discards confirmations and profile drafts when another account takes over', async () => {
    saveAuthToken('first');
    vi.mocked(authService.me)
      .mockResolvedValueOnce({ id: 1, username: 'alice', role: 'USER' })
      .mockResolvedValueOnce({ id: 2, username: 'bob', role: 'USER' });
    render(<Providers><CurrentUser /></Providers>);
    await screen.findByText('alice');
    const confirm = vi.fn();
    act(() => modal.confirm('Delete tag?', confirm));
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument();
    act(() => { window.dispatchEvent(new Event(USER_EVENTS.openProfile)); });
    expect(await screen.findByDisplayValue('alice')).toBeInTheDocument();

    act(() => saveAuthToken('second'));
    await screen.findByText('bob');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue('alice')).not.toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
    act(() => { window.dispatchEvent(new Event(USER_EVENTS.openProfile)); });
    expect(await screen.findByDisplayValue('bob')).toBeInTheDocument();
  });
});
