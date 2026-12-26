'use client';

import { CategoryModal } from '@/components/CategoryModal';
import { TagCard } from '@/components/TagCard';
import { TagModal } from '@/components/TagModal';
import { categoryService, tagService } from '@/lib/api';
import type { Category, Tag } from '@/lib/api';
import { modal } from '@/lib/modal';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { BookmarkX, SearchX, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

export interface InitialData {
  categories: Category[];
  tags: Tag[];
}

export function HomeClient({ initialData }: { initialData: InitialData | null }) {
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tagToEdit, setTagToEdit] = useState<Tag | undefined>(undefined);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [searchEngine, setSearchEngine] = useState('tags');
  const [searchQuery, setSearchQuery] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const {
    data: categories = [],
    isLoadingError: categoriesFailed,
    refetch: reloadCategories,
  } = useQuery({
    queryKey: ['categories'],
    queryFn: ({ signal }) => categoryService.getAll(signal),
    initialData: initialData?.categories,
    staleTime: 60_000,
  });

  const isDefaultTagsQuery = activeCategory === null && appliedKeyword === '';
  const {
    data: tags = [],
    isLoading,
    isFetching,
    isPlaceholderData,
    isLoadingError: tagsFailed,
    refetch: reloadTags,
  } = useQuery({
    queryKey: ['tags', activeCategory, appliedKeyword],
    queryFn: ({ signal }) =>
      tagService.getAll(activeCategory ?? undefined, appliedKeyword || undefined, signal),
    initialData: isDefaultTagsQuery ? initialData?.tags : undefined,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const categoryNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );
  const showSkeleton = isLoading && !isPlaceholderData;

  const invalidateTags = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ['tags'] }),
    [queryClient]
  );

  const handleEdit = useCallback((tag: Tag) => {
    setTagToEdit(tag);
    setIsModalOpen(true);
  }, []);

  const handleDeleteTag = useCallback(
    (tag: Tag) => {
      modal.confirm(
        t('tag.deleteConfirm'),
        async () => {
          try {
            await tagService.delete(tag.id);
            toast.success(t('common.deleteSuccess'));
            await invalidateTags();
          } catch (error) {
            console.error('Failed to delete tag:', error);
          }
        },
        undefined,
        undefined,
        'danger'
      );
    },
    [t, invalidateTags]
  );

  const handleDeleteCategory = (categoryId: number) => {
    modal.confirm(
      t('category.deleteConfirm'),
      async () => {
        try {
          await categoryService.delete(categoryId);
          if (activeCategory === categoryId) {
            setActiveCategory(null);
          }
          toast.success(t('category.deleteSuccess'));
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: ['categories'] }),
            queryClient.invalidateQueries({ queryKey: ['tags'] }),
          ]);
        } catch (error) {
          console.error('Failed to delete category:', error);
        }
      },
      undefined,
      undefined,
      'danger'
    );
  };

  const handleSearch = () => {
    const query = searchQuery.trim();
    if (!query) {
      setAppliedKeyword('');
      return;
    }

    if (searchEngine === 'tags') {
      setAppliedKeyword(query);
      return;
    }

    const searchUrls: Record<string, string> = {
      google: `https://www.google.com/search?q=${encodeURIComponent(query)}`,
      baidu: `https://www.baidu.com/s?wd=${encodeURIComponent(query)}`,
      duckduckgo: `https://duckduckgo.com/?q=${encodeURIComponent(query)}`,
    };

    const url = searchUrls[searchEngine];
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleQueryChange = (value: string) => {
    setSearchQuery(value);
    if (value.trim() === '' && appliedKeyword !== '') {
      setAppliedKeyword('');
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setAppliedKeyword('');
  };

  return (
    <main className="min-h-screen pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        
        {/* Sticky Header Section */}
        <div className="sticky top-16 z-40 bg-[var(--background)]/80 backdrop-blur-md py-2 sm:py-4 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 mb-4 sm:mb-6 transition-all duration-300">
          {/* Search Bar - Centered */}
          <div className="flex justify-center mb-4 sm:mb-6">
            <div className="relative w-full max-w-2xl group">
              <div className="flex items-center bg-[var(--card-bg)] border border-[var(--border-color)] rounded-2xl shadow-sm transition-all duration-300 group-hover:shadow-md group-hover:border-[var(--primary)]/30 overflow-hidden">
                {/* Search Engine Selector */}
                <div className="relative">
                  <select
                    value={searchEngine}
                    onChange={(e) => setSearchEngine(e.target.value)}
                    className="appearance-none pl-4 pr-8 py-3.5 bg-transparent border-none outline-none text-sm font-medium text-[var(--foreground)] cursor-pointer hover:bg-[var(--secondary)]/50 transition-colors"
                  >
                    <option value="tags" className="bg-[var(--card-bg)] text-[var(--foreground)]">Tags</option>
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
                  type="text"
                  maxLength={100}
                  placeholder={t(`search.placeholder.${searchEngine}`, { defaultValue: t('search.placeholder.tags') })}
                  value={searchQuery}
                  onChange={(e) => handleQueryChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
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

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
            {/* Category Filter */}
            <div className="flex items-center gap-3 overflow-x-auto scrollbar-hide w-[calc(100%+2rem)] sm:w-auto sm:flex-1 -mx-4 px-5 py-2 sm:mx-0 sm:px-2 sm:py-2">
              <button
                onClick={() => setActiveCategory(null)}
                className={`shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                  activeCategory === null
                    ? 'bg-[var(--foreground)] text-[var(--background)] shadow-md'
                    : 'bg-[var(--card-bg)] text-[var(--foreground)] border border-[var(--border-color)] hover:bg-[var(--secondary)]'
                }`}
              >
                {t('category.all')}
              </button>
              {categoriesFailed && (
                <button type="button" className="text-sm underline shrink-0" onClick={() => reloadCategories()}>
                  {t('common.retryCategories')}
                </button>
              )}
              {categories.map((category) => (
                <div key={category.id} className="relative group/cat shrink-0">
                  <button
                    onClick={() => setActiveCategory(category.id)}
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
                        handleDeleteCategory(category.id);
                      }}
                      className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full opacity-100 lg:opacity-0 lg:group-hover/cat:opacity-100 transition-all flex items-center justify-center text-xs shadow-sm hover:scale-110 z-10"
                      title={t('common.delete')}
                      aria-label={`${t('common.delete')} ${category.name}`}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={() => setIsCategoryModalOpen(true)}
                className="w-9 h-9 rounded-xl bg-[var(--card-bg)] border border-[var(--border-color)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-all ml-2 shrink-0"
                title={t('category.new')}
                aria-label={t('category.new')}
              >
                <span className="text-xl leading-none">+</span>
              </button>
              
              {/* Mobile New Tag Button */}
              <button 
                onClick={() => setIsModalOpen(true)}
                className="sm:hidden shrink-0 btn-primary px-4 py-2 flex items-center gap-2 text-sm shadow-sm whitespace-nowrap ml-2"
              >
                <span className="text-lg leading-none">+</span> {t('tag.new')}
              </button>
            </div>

            {/* Actions (Desktop) */}
            <div className="hidden sm:flex justify-end shrink-0">
              <button 
                onClick={() => setIsModalOpen(true)}
                className="btn-primary px-5 py-2.5 flex items-center gap-2 text-sm shadow-sm shadow-blue-500/20 whitespace-nowrap"
              >
                <span className="text-lg leading-none">+</span> {t('tag.new')}
              </button>
            </div>
          </div>
        </div>

        {/* Grid */}
        {showSkeleton ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="h-52 rounded-2xl border border-[var(--border-color)] bg-[var(--card-bg)] p-5 animate-pulse"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-[var(--secondary)]" />
                  <div className="w-8 h-8 rounded-full bg-[var(--secondary)]" />
                </div>
                <div className="h-5 w-2/3 bg-[var(--secondary)] rounded mb-2" />
                <div className="h-3 w-1/3 bg-[var(--secondary)] rounded mb-3" />
                <div className="h-3 w-full bg-[var(--secondary)] rounded mb-1.5" />
                <div className="h-3 w-4/5 bg-[var(--secondary)] rounded" />
              </div>
            ))}
          </div>
        ) : tagsFailed ? (
          <div className="py-24 text-center" role="alert">
            <button type="button" className="text-sm underline" onClick={() => reloadTags()}>
              {t('common.retryTags')}
            </button>
          </div>
        ) : tags.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[var(--card-bg)] border border-[var(--border-color)] flex items-center justify-center mb-4 text-[var(--muted)]">
              {appliedKeyword ? <SearchX className="w-8 h-8" /> : <BookmarkX className="w-8 h-8" />}
            </div>
            <p className="text-[var(--muted)] text-sm">
              {appliedKeyword
                ? t('tag.emptySearch')
                : activeCategory !== null
                  ? t('tag.emptyCategory')
                  : t('tag.empty')}
            </p>
          </div>
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            style={{ opacity: isFetching && isPlaceholderData ? 0.6 : 1 }}
            transition={{ opacity: { duration: 0.2 } }}
          >
            <AnimatePresence mode="popLayout">
              {tags.map((tag) => (
                <motion.div
                  key={tag.id}
                  layout
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="h-52"
                >
                  <TagCard
                    tag={tag}
                    category={
                      (tag.categoryId != null ? categoryNameById.get(tag.categoryId) : undefined) ||
                      t('category.uncategorized')
                    }
                    onDelete={handleDeleteTag}
                    onEdit={handleEdit}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        <TagModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setTagToEdit(undefined);
          }}
          onSuccess={invalidateTags}
          categories={categories}
          tagToEdit={tagToEdit}
          defaultCategoryId={activeCategory}
        />

        <CategoryModal
          isOpen={isCategoryModalOpen}
          onClose={() => setIsCategoryModalOpen(false)}
          onSuccess={() => queryClient.invalidateQueries({ queryKey: ['categories'] })}
        />
      </div>
    </main>
  );
}
