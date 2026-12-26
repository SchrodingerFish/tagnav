import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SessionDialogs } from './SessionDialogs';
import { USER_EVENTS } from '@/lib/userEvents';
import { adminService } from '@/lib/api';
import { AUTH_EVENTS } from '@/lib/auth';
import type { User } from '@/lib/api';

const { toastSuccess, currentUser } = vi.hoisted(() => ({
  toastSuccess: vi.fn(),
  currentUser: { id: 1, username: 'alice', role: 'ADMIN' },
}));

vi.mock('@/components/AuthProvider', () => ({
  useAuth: () => ({
    user: currentUser,
    loading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateProfile: vi.fn(),
  }),
}));

vi.mock('@/lib/api', () => ({
  adminService: {
    listUsers: vi.fn(),
    updateRole: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: { success: toastSuccess, error: vi.fn() },
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const users = [
  { id: 1, username: 'alice', email: 'alice@example.com', phone: null, role: 'ADMIN' as const },
  { id: 2, username: 'bob', email: null, phone: '13800138000', role: 'USER' as const },
];

describe('UserManagementModal', () => {
  it('discards the list and stops listening when the current user loses admin access', async () => {
    vi.mocked(adminService.listUsers).mockResolvedValue(users);
    const { rerender } = render(<SessionDialogs />);
    act(() => { window.dispatchEvent(new Event(USER_EVENTS.openAdminUsers)); });
    expect(await screen.findByText('bob')).toBeInTheDocument();
    await waitFor(() => expect(adminService.listUsers).toHaveBeenCalledTimes(1));
    const signal = vi.mocked(adminService.listUsers).mock.calls[0][0];
    try {
      currentUser.role = 'USER';
      rerender(<SessionDialogs />);
      expect(signal?.aborted).toBe(true);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      act(() => { window.dispatchEvent(new Event(USER_EVENTS.openAdminUsers)); });
      expect(adminService.listUsers).toHaveBeenCalledTimes(1);
    } finally {
      currentUser.role = 'ADMIN';
    }
  });

  it('cancels a closed list request and ignores its late response after reopening', async () => {
    const user = userEvent.setup();
    let resolveOld!: (result: User[]) => void;
    vi.mocked(adminService.listUsers)
      .mockReturnValueOnce(new Promise((resolve) => { resolveOld = resolve; }))
      .mockResolvedValueOnce(users);
    render(<SessionDialogs />);
    act(() => { window.dispatchEvent(new Event(USER_EVENTS.openAdminUsers)); });
    await waitFor(() => expect(adminService.listUsers).toHaveBeenCalledTimes(1));
    const signal = vi.mocked(adminService.listUsers).mock.calls[0][0];
    expect(signal?.aborted).toBe(false);
    await user.keyboard('{Escape}');
    expect(signal?.aborted).toBe(true);
    act(() => { window.dispatchEvent(new Event(USER_EVENTS.openAdminUsers)); });
    expect(await screen.findByText('bob')).toBeInTheDocument();
    await act(async () => resolveOld([]));
    expect(screen.getByText('bob')).toBeInTheDocument();
  });

  it('offers a retry instead of an empty list when loading fails', async () => {
    const user = userEvent.setup();
    vi.mocked(adminService.listUsers).mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce(users);
    render(<SessionDialogs />);
    act(() => { window.dispatchEvent(new Event(USER_EVENTS.openAdminUsers)); });
    expect(await screen.findByRole('alert')).toHaveTextContent('admin.retryUsers');
    expect(screen.queryByText('admin.empty')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'admin.retryUsers' }));
    expect(await screen.findByText('bob')).toBeInTheDocument();
    expect(adminService.listUsers).toHaveBeenCalledTimes(2);
  });

  it('serializes role changes and ignores a late result after authentication expires', async () => {
    const user = userEvent.setup();
    let finish!: (result: User) => void;
    vi.mocked(adminService.listUsers).mockResolvedValue([...users, { ...users[1], id: 3, username: 'carol' }]);
    vi.mocked(adminService.updateRole).mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    render(<SessionDialogs />);
    act(() => { window.dispatchEvent(new Event(USER_EVENTS.openAdminUsers)); });
    const buttons = await screen.findAllByRole('button', { name: 'admin.makeAdmin' });
    await user.click(buttons[0]);
    expect(buttons[1]).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-busy', 'true');
    act(() => { window.dispatchEvent(new Event(AUTH_EVENTS.required)); });
    await act(async () => finish({ ...users[1], role: 'ADMIN' }));
    expect(toastSuccess).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('lists users and updates another user role', async () => {
    const user = userEvent.setup();
    vi.mocked(adminService.listUsers).mockResolvedValue(users);
    vi.mocked(adminService.updateRole).mockResolvedValue({ ...users[1], role: 'ADMIN' });
    render(<SessionDialogs />);

    act(() => {
      window.dispatchEvent(new Event(USER_EVENTS.openAdminUsers));
    });

    expect(await screen.findByText('bob')).toBeInTheDocument();
    const buttons = screen.getAllByRole('button', { name: 'admin.makeAdmin' });
    expect(buttons).toHaveLength(1);

    await user.click(buttons[0]);

    await waitFor(() => {
      expect(adminService.updateRole).toHaveBeenCalledWith(2, 'ADMIN');
    });
    expect(toastSuccess).toHaveBeenCalledWith('admin.roleUpdated');
    await waitFor(() => {
      expect(screen.queryAllByRole('button', { name: 'admin.makeAdmin' })).toHaveLength(0);
      expect(screen.getAllByRole('button', { name: 'admin.makeUser' })).toHaveLength(2);
    });
  });
});
