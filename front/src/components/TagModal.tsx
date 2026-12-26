'use client';

import { tagService } from '@/lib/api';
import type { Category, Tag, TagPayload } from '@/lib/api';
import { useEscapeKey, useFocusTrap } from '@/lib/hooks';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useEffect, useRef, useState } from 'react';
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
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [icon, setIcon] = useState('');
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();

  const initializedRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      initializedRef.current = false;
      return;
    }
    if (initializedRef.current) return;
    initializedRef.current = true;
    if (tagToEdit) {
      setTitle(tagToEdit.title);
      setUrl(tagToEdit.url);
      setDescription(tagToEdit.description || '');
      setCategoryId(tagToEdit.categoryId ?? null);
      setIcon(tagToEdit.icon || '');
    } else {
      setTitle('');
      setUrl('');
      setDescription('');
      setIcon('');
      setCategoryId(defaultCategoryId ?? categories[0]?.id ?? null);
    }
  }, [isOpen, tagToEdit, defaultCategoryId, categories]);

  useEscapeKey(isOpen, onClose);
  useFocusTrap(isOpen, dialogRef);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const tagData: TagPayload = {
        title: title.trim(),
        url: url.trim(),
        description,
        categoryId: categoryId ?? undefined,
        icon,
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
          onClick={onClose}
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
            aria-labelledby="tag-modal-title"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 id="tag-modal-title" className="text-xl font-semibold text-[var(--foreground)]">
                {tagToEdit ? t('tag.edit') : t('tag.new')}
              </h2>
              <button
                onClick={onClose}
                aria-label={t('common.close')}
                className="p-2 hover:bg-[var(--secondary)] rounded-full text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('tag.modal.titleLabel')}</label>
                <input
                  type="text"
                  required
                  data-initial-focus
                  maxLength={255}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] placeholder-[var(--muted)] transition-all"
                  placeholder={t('tag.modal.titlePlaceholder')}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('tag.modal.urlLabel')}</label>
                <input
                  type="url"
                  required
                  maxLength={2048}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] placeholder-[var(--muted)] transition-all"
                  placeholder={t('tag.modal.urlPlaceholder')}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('tag.modal.categoryLabel')}</label>
                  <select
                    value={categoryId ?? ''}
                    onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : null)}
                    className="w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] appearance-none cursor-pointer transition-all"
                  >
                    <option value="">{t('category.uncategorized')}</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('tag.modal.iconLabel')}</label>
                  <input
                    type="text"
                    maxLength={32}
                    value={icon}
                    onChange={(e) => setIcon(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] placeholder-[var(--muted)] text-center transition-all"
                    placeholder={t('tag.modal.iconPlaceholder')}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('tag.modal.descLabel')}</label>
                <textarea
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] placeholder-[var(--muted)] h-24 resize-none transition-all"
                  placeholder={t('tag.modal.descPlaceholder')}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-3 mt-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20"
              >
                {loading ? t('tag.modal.submitting') : t('tag.modal.submit')}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
