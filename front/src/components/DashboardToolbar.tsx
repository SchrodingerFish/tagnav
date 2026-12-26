import { SearchBar } from './SearchBar';
import type { Category } from '@/lib/api';
import { useTranslation } from 'react-i18next';

interface ToolbarProps {
  categories: Category[];
  activeCategory: number | null;
  categoriesFailed: boolean;
  reloadCategories: () => void;
  onSearch: (keyword: string) => void;
  onSelect: (id: number | null) => void;
  onDelete: (category: Category) => void;
  onNewCategory: () => void;
  onNewTag: () => void;
}

export function DashboardToolbar({
  categories, activeCategory, categoriesFailed, reloadCategories,
  onSearch, onSelect, onDelete, onNewCategory, onNewTag,
}: ToolbarProps) {
  const { t } = useTranslation();
  return (
    <div className="sticky top-16 z-40 bg-[var(--background)]/80 backdrop-blur-md py-2 sm:py-4 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 mb-4 sm:mb-6 transition-all duration-300">
      <SearchBar onSearch={onSearch} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
        {/* Category Filter */}
        <div className="flex items-center gap-3 overflow-x-auto scrollbar-hide w-[calc(100%+2rem)] sm:w-auto sm:flex-1 -mx-4 px-5 py-2 sm:mx-0 sm:px-2 sm:py-2">
          <button
            aria-pressed={activeCategory === null}
            onClick={() => onSelect(null)}
            className={`shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
              activeCategory === null
                ? 'bg-[var(--foreground)] text-[var(--background)] shadow-md'
                : 'bg-[var(--card-bg)] text-[var(--foreground)] border border-[var(--border-color)] hover:bg-[var(--secondary)]'
            }`}
          >
            {t('category.all')}
          </button>
          {categoriesFailed && (
            <button type="button" className="text-sm underline shrink-0" onClick={reloadCategories}>
              {t('common.retryCategories')}
            </button>
          )}
          {categories.map((category) => (
            <div key={category.id} className="relative group/cat shrink-0">
              <button
                aria-pressed={activeCategory === category.id}
                onClick={() => onSelect(category.id)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                  activeCategory === category.id
                    ? 'bg-[var(--foreground)] text-[var(--background)] shadow-md'
                    : 'bg-[var(--card-bg)] text-[var(--foreground)] border border-[var(--border-color)] hover:bg-[var(--secondary)]'
                }`}
              >
                {category.name}
              </button>
              {!category.isSystem && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(category);
                  }}
                  className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full opacity-100 lg:opacity-0 lg:group-hover/cat:opacity-100 lg:focus-visible:opacity-100 transition-all flex items-center justify-center text-xs shadow-sm hover:scale-110 z-10"
                  title={t('common.delete')}
                  aria-label={`${t('common.delete')} ${category.name}`}
                >
                  ×
                </button>
              )}
            </div>
          ))}
          <button
            onClick={onNewCategory}
            className="w-9 h-9 rounded-xl bg-[var(--card-bg)] border border-[var(--border-color)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-all ml-2 shrink-0"
            title={t('category.new')}
            aria-label={t('category.new')}
          >
            <span className="text-xl leading-none">+</span>
          </button>

          {/* Mobile New Tag Button */}
          <button
            onClick={onNewTag}
            className="sm:hidden shrink-0 btn-primary px-4 py-2 flex items-center gap-2 text-sm shadow-sm whitespace-nowrap ml-2"
          >
            <span className="text-lg leading-none">+</span> {t('tag.new')}
          </button>
        </div>

        {/* Actions (Desktop) */}
        <div className="hidden sm:flex justify-end shrink-0">
          <button
            onClick={onNewTag}
            className="btn-primary px-5 py-2.5 flex items-center gap-2 text-sm shadow-sm shadow-blue-500/20 whitespace-nowrap"
          >
            <span className="text-lg leading-none">+</span> {t('tag.new')}
          </button>
        </div>
      </div>
    </div>
  );
}
