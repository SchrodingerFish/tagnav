'use client';

import { useAuth } from '@/components/AuthProvider';
import { useClickOutside, useEscapeKey } from '@/lib/hooks';
import { openAdminUsersDialog, openProfileDialog } from '@/lib/userEvents';
import { cn } from '@/lib/utils';
import { Command, Languages, LogOut, Moon, ShieldCheck, Sun, UserRound } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

function subscribeScroll(callback: () => void) {
  window.addEventListener('scroll', callback, { passive: true });
  return () => window.removeEventListener('scroll', callback);
}

function getScrollSnapshot() {
  return window.scrollY > 0;
}

function getScrollServerSnapshot() {
  return false;
}

function subscribeTheme(callback: () => void) {
  window.addEventListener('themechange', callback);
  return () => window.removeEventListener('themechange', callback);
}

function getThemeSnapshot() {
  return document.documentElement.classList.contains('dark');
}

function getThemeServerSnapshot() {
  return false;
}

export function Navbar() {
  const isScrolled = useSyncExternalStore(subscribeScroll, getScrollSnapshot, getScrollServerSnapshot);
  const isDark = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getThemeServerSnapshot);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isUserOpen, setIsUserOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const userTriggerRef = useRef<HTMLButtonElement>(null);
  const closeUserMenu = () => {
    setIsUserOpen(false);
    userTriggerRef.current?.focus();
  };
  const { user, logout } = useAuth();
  const { t, i18n } = useTranslation();

  useClickOutside(isLangOpen, langMenuRef, () => setIsLangOpen(false));
  useEscapeKey(isLangOpen, () => setIsLangOpen(false));
  useClickOutside(isUserOpen, userMenuRef, () => setIsUserOpen(false));
  useEscapeKey(isUserOpen, closeUserMenu);

  useEffect(() => {
    const syncLang = (lng: string) => {
      document.documentElement.lang = lng.split('-')[0];
    };
    syncLang(i18n.language);
    i18n.on('languageChanged', syncLang);
    return () => {
      i18n.off('languageChanged', syncLang);
    };
  }, [i18n]);

  const toggleTheme = () => {
    const nextIsDark = !isDark;
    document.documentElement.classList.toggle('dark', nextIsDark);
    localStorage.theme = nextIsDark ? 'dark' : 'light';
    window.dispatchEvent(new Event('themechange'));
  };

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
    setIsLangOpen(false);
  };

  return (
    <nav
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        isScrolled ? "glass" : "bg-transparent"
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative flex items-center justify-center h-16">
          {/* Logo - Centered */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[var(--foreground)] rounded-lg flex items-center justify-center text-[var(--background)]">
              <Command className="w-5 h-5" />
            </div>
            <span className="text-xl font-semibold tracking-tight text-[var(--foreground)]">
              {t('navbar.title')}
            </span>
          </div>

          {/* Right Actions */}
          <div className="absolute right-0 flex items-center gap-2">
            {/* Language Switcher */}
            <div className="relative" ref={langMenuRef}>
              <button 
                onClick={() => setIsLangOpen(!isLangOpen)}
                aria-haspopup="menu"
                aria-expanded={isLangOpen}
                aria-label={t('navbar.language')}
                className="p-2 rounded-full hover:bg-[var(--secondary)] transition-colors text-[var(--foreground)]" 
                title={t('navbar.language')}
              >
                <Languages className="w-5 h-5" />
              </button>
              <div role="menu" className={cn(
                "absolute right-0 mt-2 w-32 bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl shadow-lg overflow-hidden transition-all duration-200 transform origin-top-right z-50",
                isLangOpen ? "opacity-100 visible scale-100" : "opacity-0 invisible scale-95"
              )}>
                <button role="menuitem" onClick={() => changeLanguage('zh')} className="w-full px-4 py-2 text-left text-sm hover:bg-[var(--secondary)] text-[var(--foreground)]">中文</button>
                <button role="menuitem" onClick={() => changeLanguage('en')} className="w-full px-4 py-2 text-left text-sm hover:bg-[var(--secondary)] text-[var(--foreground)]">English</button>
                <button role="menuitem" onClick={() => changeLanguage('ja')} className="w-full px-4 py-2 text-left text-sm hover:bg-[var(--secondary)] text-[var(--foreground)]">日本語</button>
                <button role="menuitem" onClick={() => changeLanguage('ko')} className="w-full px-4 py-2 text-left text-sm hover:bg-[var(--secondary)] text-[var(--foreground)]">한국어</button>
              </div>
            </div>

            {/* User Menu */}
            {user && (
              <div className="relative" ref={userMenuRef}>
                <button
                  ref={userTriggerRef}
                  onClick={() => setIsUserOpen(!isUserOpen)}
                  aria-haspopup="menu"
                  aria-expanded={isUserOpen}
                  aria-label={t('navbar.account')}
                  className="flex items-center gap-1.5 p-2 rounded-full hover:bg-[var(--secondary)] transition-colors text-[var(--foreground)]"
                  title={user.username}
                >
                  <UserRound className="w-5 h-5" />
                  <span className="hidden sm:inline text-sm font-medium max-w-24 truncate">
                    {user.username}
                  </span>
                </button>
                <div
                  role="menu"
                  className={cn(
                    "absolute right-0 mt-2 w-52 bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl shadow-lg overflow-hidden transition-all duration-200 transform origin-top-right z-50",
                    isUserOpen ? "opacity-100 visible scale-100" : "opacity-0 invisible scale-95"
                  )}
                >
                  <div className="px-4 py-3 border-b border-[var(--border-color)]">
                    <p className="text-sm font-medium text-[var(--foreground)] truncate">{user.username}</p>
                    <p className="text-xs text-[var(--muted)] mt-0.5">
                      {user.role === 'ADMIN' ? t('admin.roleAdmin') : t('admin.roleUser')}
                    </p>
                  </div>
                  <button
                    role="menuitem"
                    onClick={() => {
                      closeUserMenu();
                      openProfileDialog();
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm hover:bg-[var(--secondary)] text-[var(--foreground)] flex items-center gap-2 transition-colors"
                  >
                    <UserRound className="w-4 h-4" />
                    {t('profile.title')}
                  </button>
                  {user.role === 'ADMIN' && (
                    <button
                      role="menuitem"
                      onClick={() => {
                        closeUserMenu();
                        openAdminUsersDialog();
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm hover:bg-[var(--secondary)] text-[var(--foreground)] flex items-center gap-2 transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      {t('admin.title')}
                    </button>
                  )}
                  <button
                    role="menuitem"
                    onClick={() => {
                      setIsUserOpen(false);
                      logout();
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-red-500 hover:bg-[var(--secondary)] flex items-center gap-2 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    {t('auth.logout')}
                  </button>
                </div>
              </div>
            )}

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              aria-label={t('navbar.theme')}
              className="p-2 rounded-full hover:bg-[var(--secondary)] transition-colors text-[var(--foreground)]"
              title={t('navbar.theme')}
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
