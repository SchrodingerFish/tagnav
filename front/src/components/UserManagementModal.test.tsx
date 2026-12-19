import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { UserManagementModal } from './UserManagementModal';
import { USER_EVENTS } from '@/lib/userEvents';
import { adminService } from '@/lib/api';

const { toastSuccess } = vi.hoisted(() => ({ toastSuccess: vi.fn() }));

vi.mock('@/components/AuthProvider', () => ({
  useAuth: () => ({
    user: { id: 1, username: 'alice', role: 'ADMIN' },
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
  it('lists users and updates another user role', async () => {
    const user = userEvent.setup();
    vi.mocked(adminService.listUsers).mockResolvedValue(users);
    vi.mocked(adminService.updateRole).mockResolvedValue({ ...users[1], role: 'ADMIN' });
    render(<UserManagementModal />);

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
