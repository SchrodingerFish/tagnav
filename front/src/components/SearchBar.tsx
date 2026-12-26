'use client';

import { X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

const searchUrls: Record<string, string> = {
  google: 'https://www.google.com/search?q=',
  baidu: 'https://www.baidu.com/s?wd=',
  duckduckgo: 'https://duckduckgo.com/?q=',
};

export function SearchBar({ onSearch }: { onSearch: (keyword: string) => void }) {
  const [searchEngine, setSearchEngine] = useState('tags');
  const [localQuery, setLocalQuery] = useState('');
  const [webQuery, setWebQuery] = useState('');
  const isLocal = searchEngine === 'tags';
  const searchQuery = isLocal ? localQuery : webQuery;
  const inputRef = useRef<HTMLInputElement>(null);
  const { t } = useTranslation();
  const placeholder = t('search.placeholder.' + searchEngine);

  const handleSearch = () => {
    const query = searchQuery.trim();
    if (isLocal) {
      onSearch(query);
      return;
    }
    if (!query) return;
    const url = searchUrls[searchEngine];
    if (url) window.open(url + encodeURIComponent(query), '_blank', 'noopener,noreferrer');
  };

  const handleQueryChange = (value: string) => {
    if (!isLocal) {
      setWebQuery(value);
      return;
    }
    setLocalQuery(value);
    if (!value.trim()) onSearch('');
  };

  const handleClearSearch = () => {
    handleQueryChange('');
    inputRef.current?.focus();
  };

  return (
    <div className="flex justify-center mb-4 sm:mb-6">
      <div className="relative w-full max-w-2xl group">
        <div className="flex items-center bg-[var(--card-bg)] border border-[var(--border-color)] rounded-2xl shadow-sm transition-all duration-300 group-hover:shadow-md group-hover:border-[var(--primary)]/30 overflow-hidden">
          {/* Search Engine Selector */}
          <div className="relative">
            <select
              aria-label={t('search.engine')}
              value={searchEngine}
              onChange={(e) => setSearchEngine(e.target.value)}
              className="appearance-none pl-4 pr-8 py-3.5 bg-transparent border-none outline-none text-sm font-medium text-[var(--foreground)] cursor-pointer hover:bg-[var(--secondary)]/50 transition-colors"
            >
              <option value="tags" className="bg-[var(--card-bg)] text-[var(--foreground)]">{t('search.tags')}</option>
              <option value="google" className="bg-[var(--card-bg)] text-[var(--foreground)]">Google</option>
              <option value="baidu" className="bg-[var(--card-bg)] text-[var(--foreground)]">Baidu</option>
              <option value="duckduckgo" className="bg-[var(--card-bg)] text-[var(--foreground)]">DuckDuckGo</option>
            </select>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
              <svg className="w-3 h-3 text-[var(--muted)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>

          <div className="w-px h-6 bg-[var(--border-color)] mx-1"></div>

          {/* Search Input */}
          <input
            ref={inputRef}
            type="text"
            aria-label={placeholder}
            maxLength={100}
            placeholder={placeholder}
            value={searchQuery}
            onChange={(e) => handleQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.nativeEvent.keyCode !== 229) {
                handleSearch();
              }
            }}
            className="flex-1 px-4 py-3.5 bg-transparent border-none outline-none text-sm text-[var(--foreground)] placeholder-[var(--muted)] min-w-0"
          />

          {searchQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label={t('common.clear')}
              title={t('common.clear')}
              className="shrink-0 p-2 mr-1 rounded-full text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Search Button */}
          <button
            type="button"
            onClick={handleSearch}
            className="shrink-0 px-4 sm:px-6 py-3.5 text-[var(--primary)] hover:bg-[var(--primary)]/10 font-medium text-sm transition-colors"
          >
            {t('search.button')}
          </button>
        </div>
      </div>
    </div>
  );
}
