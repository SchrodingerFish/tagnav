import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Navbar } from './Navbar';

const { mockI18n, changeLanguage, logout, openProfile, openAdminUsers } = vi.hoisted(() => {
  const changeLanguage = vi.fn();
  const logout = vi.fn();
  const openProfile = vi.fn();
  const openAdminUsers = vi.fn();
  const mockI18n = {
    language: 'zh',
    changeLanguage,
    on: vi.fn(),
    off: vi.fn(),
  };
  return { mockI18n, changeLanguage, logout, openProfile, openAdminUsers };
});

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: mockI18n }),
}));

vi.mock('@/components/AuthProvider', () => ({
  useAuth: () => ({
    user: { id: 1, username: 'alice', role: 'USER' },
    loading: false,
    logout,
    login: vi.fn(),
    register: vi.fn(),
    updateProfile: vi.fn(),
  }),
}));

vi.mock('@/lib/userEvents', () => ({
  openProfileDialog: openProfile,
  openAdminUsersDialog: openAdminUsers,
}));

describe('Navbar', () => {
  beforeEach(() => {
    document.documentElement.classList.remove('dark');
    localStorage.clear();
  });

  it('toggles dark theme and persists the choice', () => {
    render(<Navbar />);
    const themeButton = screen.getByRole('button', { name: 'navbar.theme' });

    fireEvent.click(themeButton);
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.theme).toBe('dark');

    fireEvent.click(themeButton);
    expect(document.documentElement).not.toHaveClass('dark');
    expect(localStorage.theme).toBe('light');
  });

  it('changes language and closes the menu after selection', () => {
    render(<Navbar />);
    const trigger = screen.getByRole('button', { name: 'navbar.language' });

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(screen.getByRole('menuitem', { name: 'English' }));
    expect(changeLanguage).toHaveBeenCalledWith('en');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes the language menu on Escape', () => {
    render(<Navbar />);
    const trigger = screen.getByRole('button', { name: 'navbar.language' });

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens profile and logs out from the user menu', () => {
    render(<Navbar />);
    const trigger = screen.getByRole('button', { name: 'navbar.account' });

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('menuitem', { name: 'profile.title' }));
    expect(openProfile).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('menuitem', { name: 'auth.logout' }));
    expect(logout).toHaveBeenCalledTimes(1);
  });
});
