import { TagCard } from './TagCard';
import { tagService, type Category, type Tag, type TagPage } from '@/lib/api';
import { useInfiniteQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { BookmarkX, SearchX } from 'lucide-react';
import { memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

interface TagGridProps {
  categories: Category[];
  activeCategory: number | null;
  appliedKeyword: string;
  initialPage?: TagPage;
  onEdit: (tag: Tag) => void;
  onDelete: (tag: Tag) => void;
}

export function TagGrid({
  categories, activeCategory, appliedKeyword, initialPage, onEdit, onDelete,
}: TagGridProps) {
  const { t } = useTranslation();
  const isDefaultTagsQuery = activeCategory === null && appliedKeyword === '';
  const {
    data,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    isRefetchError,
    isLoading,
    isFetching,
    isPlaceholderData,
    isLoadingError: tagsFailed,
    refetch: reloadTags,
  } = useInfiniteQuery({
    queryKey: ['tags', activeCategory, appliedKeyword],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ signal, pageParam }) =>
      tagService.getPage(activeCategory ?? undefined, appliedKeyword || undefined, pageParam, signal),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    initialData: isDefaultTagsQuery && initialPage
      ? { pages: [initialPage], pageParams: [undefined] }
      : undefined,
    placeholderData: (previous) => previous?.pages[0]?.items.length ? previous : undefined,
    staleTime: 30_000,
  });

  const tags = useMemo(() => data?.pages.flatMap((page) => page.items) ?? [], [data]);
  const showRetry = tagsFailed || isRefetchError;
  const showSkeleton = isLoading && !isPlaceholderData;

  return (
    <>
      {showRetry && (
        <div className={tagsFailed ? 'py-24 text-center' : 'mb-4 text-center'} role="alert">
          <button
            type="button"
            className="text-sm underline"
            disabled={isFetching}
            onClick={() => void reloadTags({ cancelRefetch: false })}
          >
            {t('common.retryTags')}
          </button>
        </div>
      )}
      {showSkeleton ? (
        <div aria-busy="true" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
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
      ) : showRetry && !tags.length ? null : tags.length === 0 ? (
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
          aria-busy={isFetching}
          inert={isPlaceholderData}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          style={{ opacity: isFetching && isPlaceholderData ? 0.6 : 1 }}
          transition={{ opacity: { duration: 0.2 } }}
        >
          <TagCards tags={tags} categories={categories} onEdit={onEdit} onDelete={onDelete} />
        </motion.div>
      )}
      {hasNextPage && !showRetry && !isPlaceholderData && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            className="btn-primary px-5 py-2.5 text-sm disabled:opacity-60"
            disabled={isFetching}
            aria-live="polite"
            onClick={() => void fetchNextPage({ cancelRefetch: false })}
          >
            {isFetchingNextPage ? t('tag.loadingMore')
              : isFetchNextPageError ? t('common.retryTags') : t('tag.loadMore')}
          </button>
        </div>
      )}
    </>
  );
}

type TagCardsProps = Pick<TagGridProps, 'categories' | 'onEdit' | 'onDelete'> & { tags: Tag[] };

const TagCards = memo(function TagCards({ tags, categories, onEdit, onDelete }: TagCardsProps) {
  const { t } = useTranslation();
  const categoryNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  return (
    <AnimatePresence mode="popLayout">
      {tags.map((tag) => (
        <motion.div
          key={tag.id}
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
            onDelete={onDelete}
            onEdit={onEdit}
          />
        </motion.div>
      ))}
    </AnimatePresence>
  );
});
