'use client';

import { categoryService } from '@/lib/api';
import type { CategoryPayload } from '@/lib/api';
import { FormModal } from '@/components/FormModal';
import toast from 'react-hot-toast';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CategoryModal({ isOpen, onClose, onSuccess }: CategoryModalProps) {
  const { t } = useTranslation();
  const id = useId();

  const handleSubmit = async (data: FormData) => {
    const payload: CategoryPayload = {
      name: String(data.get('name')).trim(),
      sortOrder: Number(data.get('sortOrder')),
    };
    await categoryService.create(payload);
    toast.success(t('common.createSuccess'));
    onSuccess();
    onClose();
  };

  return (
    <FormModal
      isOpen={isOpen}
      title={t('category.modal.title')}
      submitLabel={t('category.modal.submit')}
      submittingLabel={t('category.modal.submitting')}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <div>
        <label htmlFor={id + '-name'} className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('category.modal.nameLabel')}</label>
        <input
          id={id + '-name'}
          type="text"
          required
          data-initial-focus
          maxLength={255}
          name="name"
          className="w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] placeholder-[var(--muted)] transition-all"
          placeholder={t('category.modal.namePlaceholder')}
        />
      </div>

      <div>
        <label htmlFor={id + '-sort'} className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('category.modal.sortLabel')}</label>
        <input
          id={id + '-sort'}
          type="number"
          name="sortOrder"
          defaultValue={0}
          className="w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] placeholder-[var(--muted)] transition-all"
          placeholder={t('category.modal.sortPlaceholder')}
        />
      </div>
    </FormModal>
  );
}
