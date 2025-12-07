'use client';

import { cn } from '@/lib/utils';
import { Command, Languages, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const { t, i18n } = useTranslation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 0);
    };

    // Check system preference and local storage
    if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      setIsDark(true);
      document.documentElement.classList.add('dark');
    } else {
      setIsDark(false);
      document.documentElement.classList.remove('dark');
    }

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.remove('dark');
      localStorage.theme = 'light';
      setIsDark(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.theme = 'dark';
      setIsDark(true);
    }
  };

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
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
            <div className="relative">
              <button 
                onClick={() => setIsLangOpen(!isLangOpen)}
                onBlur={() => setTimeout(() => setIsLangOpen(false), 200)}
                className="p-2 rounded-full hover:bg-[var(--secondary)] transition-colors text-[var(--foreground)]" 
                title={t('navbar.language')}
              >
                <Languages className="w-5 h-5" />
              </button>
              <div className={cn(
                "absolute right-0 mt-2 w-32 bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl shadow-lg overflow-hidden transition-all duration-200 transform origin-top-right z-50",
                isLangOpen ? "opacity-100 visible scale-100" : "opacity-0 invisible scale-95"
              )}>
                <button onClick={() => changeLanguage('zh')} className="w-full px-4 py-2 text-left text-sm hover:bg-[var(--secondary)] text-[var(--foreground)]">中文</button>
                <button onClick={() => changeLanguage('en')} className="w-full px-4 py-2 text-left text-sm hover:bg-[var(--secondary)] text-[var(--foreground)]">English</button>
                <button onClick={() => changeLanguage('ja')} className="w-full px-4 py-2 text-left text-sm hover:bg-[var(--secondary)] text-[var(--foreground)]">日本語</button>
                <button onClick={() => changeLanguage('ko')} className="w-full px-4 py-2 text-left text-sm hover:bg-[var(--secondary)] text-[var(--foreground)]">한국어</button>
              </div>
            </div>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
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
