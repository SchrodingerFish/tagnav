import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SessionDialogs } from './SessionDialogs';
import { USER_EVENTS } from '@/lib/userEvents';

const { updateProfile, toastSuccess } = vi.hoisted(() => ({
  updateProfile: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock('@/components/AuthProvider', () => ({
  useAuth: () => ({
    user: {
      id: 1,
      username: 'alice',
      email: 'alice@example.com',
      phone: '13800138000',
      role: 'USER',
    },
    loading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateProfile,
  }),
}));

vi.mock('react-hot-toast', () => ({
  default: { success: toastSuccess, error: vi.fn() },
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe('ProfileModal', () => {
  it('updates email and phone from the opened profile form', async () => {
    const user = userEvent.setup();
    updateProfile.mockResolvedValue(undefined);
    render(<SessionDialogs />);

    act(() => {
      window.dispatchEvent(new Event(USER_EVENTS.openProfile));
    });

    const emailInput = await screen.findByDisplayValue('alice@example.com');
    await user.clear(emailInput);
    await user.type(emailInput, 'new@example.com');
    const phoneInput = screen.getByDisplayValue('13800138000');
    await user.clear(phoneInput);
    await user.type(phoneInput, '13900139000');
    await user.click(screen.getByRole('button', { name: 'profile.save' }));

    await waitFor(() => {
      expect(updateProfile).toHaveBeenCalledWith({
        username: 'alice',
        email: 'new@example.com',
        phone: '13900139000',
        currentPassword: undefined,
        newPassword: undefined,
      });
    });
    expect(toastSuccess).toHaveBeenCalledWith('profile.saved');
  });

  it('requires current password when setting a new password', async () => {
    const user = userEvent.setup();
    render(<SessionDialogs />);

    act(() => {
      window.dispatchEvent(new Event(USER_EVENTS.openProfile));
    });

    await user.type(await screen.findByPlaceholderText('profile.newPasswordPlaceholder'), 'newpassword123');
    await user.click(screen.getByRole('button', { name: 'profile.save' }));

    expect(screen.getByRole('alert')).toHaveTextContent('profile.currentPasswordRequired');
    expect(updateProfile).not.toHaveBeenCalled();
  });

  it('protects the draft while saving and allows retry after failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let fail!: (error: Error) => void;
    updateProfile.mockReturnValueOnce(new Promise((_, reject) => { fail = reject; }))
      .mockResolvedValueOnce(undefined);
    const user = userEvent.setup();
    render(<SessionDialogs />);
    act(() => { window.dispatchEvent(new Event(USER_EVENTS.openProfile)); });
    const name = await screen.findByLabelText('profile.username');
    expect(name).toHaveFocus();
    await user.type(name, '2');
    await user.click(screen.getByRole('button', { name: 'profile.save' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-busy', 'true');
    expect(name).toBeDisabled();
    expect(screen.getByRole('button', { name: 'common.close' })).toBeDisabled();
    fireEvent.submit(dialog.querySelector('form')!);
    await user.keyboard('{Escape}');
    fireEvent.click(dialog.parentElement!);
    expect(updateProfile).toHaveBeenCalledTimes(1);

    await act(async () => fail(new Error('Save failed')));
    expect(name).toHaveValue('alice2');
    expect(name).toBeEnabled();
    expect(toastSuccess).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'profile.save' }));
    expect(updateProfile).toHaveBeenCalledTimes(2);
    expect(toastSuccess).toHaveBeenCalledWith('profile.saved');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('resets discarded changes and password fields on a quick reopen', async () => {
    const user = userEvent.setup();
    render(<SessionDialogs />);
    act(() => { window.dispatchEvent(new Event(USER_EVENTS.openProfile)); });
    await user.clear(await screen.findByLabelText('profile.email'));
    await user.type(screen.getByLabelText('profile.newPassword'), 'newpassword123');
    await user.keyboard('{Escape}');
    act(() => { window.dispatchEvent(new Event(USER_EVENTS.openProfile)); });
    expect(screen.getByLabelText('profile.email')).toHaveValue('alice@example.com');
    expect(screen.getByLabelText('profile.newPassword')).toHaveValue('');
  });
});
