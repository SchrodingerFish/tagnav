'use client';

import dynamic from 'next/dynamic';
import { DashboardToolbar } from './DashboardToolbar';
import { TagGrid } from './TagGrid';
import { categoryService, tagService } from '@/lib/api';
import type { Category, Tag, TagPage } from '@/lib/api';
import { modal } from '@/lib/modal';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

const TagModal = dynamic(() => import('./TagModal').then((m) => m.TagModal));
const CategoryModal = dynamic(() => import('./CategoryModal').then((m) => m.CategoryModal));

export interface InitialData {
  categories?: Category[];
  tags?: TagPage;
}

export function HomeClient({ initialData }: { initialData: InitialData | null }) {
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  // Once filters change, only the query cache may restore the default list.
  // Reusing the SSR page after cache eviction can resurrect deleted tags.
  const [initialPage, setInitialPage] = useState(initialData?.tags);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tagToEdit, setTagToEdit] = useState<Tag | undefined>(undefined);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const {
    data: categories = [],
    isError: categoriesFailed,
    refetch: reloadCategories,
  } = useQuery({
    queryKey: ['categories'],
    queryFn: ({ signal }) => categoryService.getAll(signal),
    initialData: initialData?.categories,
    staleTime: 60_000,
  });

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
        t('tag.deleteConfirm', { name: tag.title }),
        async () => {
          await tagService.delete(tag.id);
          toast.success(t('common.deleteSuccess'));
          void invalidateTags();
        },
        undefined,
        undefined,
        'danger'
      );
    },
    [t, invalidateTags]
  );

  const handleDeleteCategory = (category: Category) => {
    modal.confirm(
      t('category.deleteConfirm', { name: category.name }),
      async () => {
        await categoryService.delete(category.id);
        setActiveCategory((current) => current === category.id ? null : current);
        toast.success(t('category.deleteSuccess'));
        void queryClient.invalidateQueries({ queryKey: ['categories'] });
        void invalidateTags();
      },
      undefined,
      undefined,
      'danger'
    );
  };

  return (
    <main className="min-h-screen pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <DashboardToolbar
          categories={categories}
          activeCategory={activeCategory}
          categoriesFailed={categoriesFailed}
          reloadCategories={() => void reloadCategories({ cancelRefetch: false })}
          onSearch={(keyword) => {
            setInitialPage(undefined);
            setAppliedKeyword(keyword);
          }}
          onSelect={(id) => {
            setInitialPage(undefined);
            setActiveCategory(id);
          }}
          onDelete={handleDeleteCategory}
          onNewCategory={() => setIsCategoryModalOpen(true)}
          onNewTag={() => setIsModalOpen(true)}
        />
        <TagGrid
          categories={categories}
          activeCategory={activeCategory}
          appliedKeyword={appliedKeyword}
          initialPage={initialPage}
          onEdit={handleEdit}
          onDelete={handleDeleteTag}
        />
        {isModalOpen && (
          <TagModal
            isOpen
            onClose={() => {
              setIsModalOpen(false);
              setTagToEdit(undefined);
            }}
            onSuccess={invalidateTags}
            categories={categories}
            tagToEdit={tagToEdit}
            defaultCategoryId={activeCategory}
          />
        )}
        {isCategoryModalOpen && (
          <CategoryModal
            isOpen
            onClose={() => setIsCategoryModalOpen(false)}
            onSuccess={() => queryClient.invalidateQueries({ queryKey: ['categories'] })}
          />
        )}
      </div>
    </main>
  );
}
