'use client';

import { tagService } from '@/lib/api';
import type { Category, Tag, TagPayload } from '@/lib/api';
import { FormModal } from '@/components/FormModal';
import toast from 'react-hot-toast';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

interface TagModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  categories: Category[];
  tagToEdit?: Tag;
  defaultCategoryId?: number | null;
}

export function TagModal({
  isOpen,
  onClose,
  onSuccess,
  categories,
  tagToEdit,
  defaultCategoryId,
}: TagModalProps) {
  const { t } = useTranslation();
  const id = useId();
  const initialCategory = tagToEdit ? tagToEdit.categoryId : defaultCategoryId ?? categories[0]?.id;
  // Keep the same option key when the category list arrives after the dialog opens.
  const options = initialCategory != null && !categories.some((c) => c.id === initialCategory)
    ? [...categories, { id: initialCategory, name: '#' + initialCategory }]
    : categories;

  const handleSubmit = async (data: FormData) => {
    const categoryId = data.get('categoryId');
    const tagData: TagPayload = {
      title: String(data.get('title')).trim(),
      url: String(data.get('url')).trim(),
      description: String(data.get('description')),
      categoryId: categoryId ? Number(categoryId) : undefined,
      icon: String(data.get('icon')),
    };

    if (tagToEdit) {
      await tagService.update(tagToEdit.id, tagData);
      toast.success(t('common.saveSuccess'));
    } else {
      await tagService.create(tagData);
      toast.success(t('common.createSuccess'));
    }
    onSuccess();
    onClose();
  };

  return (
    <FormModal
      isOpen={isOpen}
      title={tagToEdit ? t('tag.edit') : t('tag.new')}
      submitLabel={t('tag.modal.submit')}
      submittingLabel={t('tag.modal.submitting')}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <div>
        <label htmlFor={id + '-title'} className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('tag.modal.titleLabel')}</label>
        <input
          id={id + '-title'}
          type="text"
          required
          data-initial-focus
          maxLength={255}
          name="title"
          defaultValue={tagToEdit?.title}
          className="w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] placeholder-[var(--muted)] transition-all"
          placeholder={t('tag.modal.titlePlaceholder')}
        />
      </div>

      <div>
        <label htmlFor={id + '-url'} className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('tag.modal.urlLabel')}</label>
        <input
          id={id + '-url'}
          type="url"
          required
          maxLength={2048}
          name="url"
          defaultValue={tagToEdit?.url}
          className="w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] placeholder-[var(--muted)] transition-all"
          placeholder={t('tag.modal.urlPlaceholder')}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor={id + '-category'} className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('tag.modal.categoryLabel')}</label>
          <select
            key={tagToEdit?.id ?? 'new'}
            id={id + '-category'}
            name="categoryId"
            defaultValue={initialCategory ?? ''}
            className="w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] appearance-none cursor-pointer transition-all"
          >
            <option value="">{t('category.uncategorized')}</option>
            {options.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={id + '-icon'} className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('tag.modal.iconLabel')}</label>
          <input
            id={id + '-icon'}
            type="text"
            maxLength={32}
            name="icon"
            defaultValue={tagToEdit?.icon}
            className="w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] placeholder-[var(--muted)] text-center transition-all"
            placeholder={t('tag.modal.iconPlaceholder')}
          />
        </div>
      </div>

      <div>
        <label htmlFor={id + '-desc'} className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('tag.modal.descLabel')}</label>
        <textarea
          id={id + '-desc'}
          maxLength={1000}
          name="description"
          defaultValue={tagToEdit?.description}
          className="w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] placeholder-[var(--muted)] h-24 resize-none transition-all"
          placeholder={t('tag.modal.descPlaceholder')}
        />
      </div>
    </FormModal>
  );
}
