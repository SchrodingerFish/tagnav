'use client';

import { openTokenDialog } from '@/lib/auth';
import { useClickOutside, useEscapeKey } from '@/lib/hooks';
import { cn } from '@/lib/utils';
import { Command, KeyRound, Languages, Moon, Sun } from 'lucide-react';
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
  const langMenuRef = useRef<HTMLDivElement>(null);
  const { t, i18n } = useTranslation();

  useClickOutside(isLangOpen, langMenuRef, () => setIsLangOpen(false));
  useEscapeKey(isLangOpen, () => setIsLangOpen(false));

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

            {/* API Token */}
            <button
              onClick={openTokenDialog}
              aria-label={t('auth.title')}
              className="p-2 rounded-full hover:bg-[var(--secondary)] transition-colors text-[var(--foreground)]"
              title={t('auth.title')}
            >
              <KeyRound className="w-5 h-5" />
            </button>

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
