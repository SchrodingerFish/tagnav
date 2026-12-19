import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Navbar } from './Navbar';

const { mockI18n, changeLanguage } = vi.hoisted(() => {
  const changeLanguage = vi.fn();
  const mockI18n = {
    language: 'zh',
    changeLanguage,
    on: vi.fn(),
    off: vi.fn(),
  };
  return { mockI18n, changeLanguage };
});

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: mockI18n }),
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
});
