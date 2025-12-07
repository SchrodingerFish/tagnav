'use client';

import { Category, categoryService } from '@/lib/api';
import { modal } from '@/lib/modal';
import { X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CategoryModal({ isOpen, onClose, onSuccess }: CategoryModalProps) {
  const [name, setName] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();

  const resetForm = () => {
    setName('');
    setSortOrder(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await categoryService.create({ name, sortOrder } as Category);
      modal.success(t('common.createSuccess', 'Category created successfully'));
      onSuccess();
      onClose();
      resetForm();
    } catch (error) {
      console.error(error);
      modal.error(t('common.saveError', 'Failed to create category'));
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm">
      <div className="bg-[var(--card-bg)] w-full max-w-md rounded-2xl shadow-2xl p-6 m-4 animate-in fade-in zoom-in duration-200 border border-[var(--border-color)]">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-[var(--foreground)]">{t('category.modal.title')}</h2>
          <button onClick={onClose} className="p-2 hover:bg-[var(--secondary)] rounded-full text-[var(--muted)] hover:text-[var(--foreground)] transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('category.modal.nameLabel')}</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] placeholder-[var(--muted)] transition-all"
              placeholder={t('category.modal.namePlaceholder')}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('category.modal.sortLabel')}</label>
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] placeholder-[var(--muted)] transition-all"
              placeholder={t('category.modal.sortPlaceholder')}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-3 mt-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20"
          >
            {loading ? t('category.modal.submitting') : t('category.modal.submit')}
          </button>
        </form>
      </div>
    </div>
  );
}
