'use client';

import { categoryService } from '@/lib/api';
import type { CategoryPayload } from '@/lib/api';
import { useEscapeKey, useFocusTrap } from '@/lib/hooks';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useRef, useState } from 'react';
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
  const dialogRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  const resetForm = () => {
    setName('');
    setSortOrder(0);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  useEscapeKey(isOpen, handleClose);
  useFocusTrap(isOpen, dialogRef);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload: CategoryPayload = { name: name.trim(), sortOrder };
      await categoryService.create(payload);
      toast.success(t('common.createSuccess'));
      onSuccess();
      handleClose();
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={handleClose}
        >
          <motion.div
            ref={dialogRef}
            className="bg-[var(--card-bg)] w-full max-w-md rounded-2xl shadow-2xl p-6 m-4 border border-[var(--border-color)]"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-modal-title"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 id="category-modal-title" className="text-xl font-semibold text-[var(--foreground)]">{t('category.modal.title')}</h2>
              <button
                onClick={handleClose}
                aria-label={t('common.close')}
                className="p-2 hover:bg-[var(--secondary)] rounded-full text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('category.modal.nameLabel')}</label>
                <input
                  type="text"
                  required
                  data-initial-focus
                  maxLength={255}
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
