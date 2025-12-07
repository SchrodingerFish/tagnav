'use client';

import { Category, categoryService, Tag, tagService } from '@/lib/api';
import { modal } from '@/lib/modal';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface TagModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tagToEdit?: Tag;
  defaultCategoryId?: number | null;
}

export function TagModal({ isOpen, onClose, onSuccess, tagToEdit, defaultCategoryId }: TagModalProps) {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [icon, setIcon] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    if (isOpen) {
      loadCategories();
      if (tagToEdit) {
        setTitle(tagToEdit.title);
        setUrl(tagToEdit.url);
        setDescription(tagToEdit.description || '');
        setCategoryId(tagToEdit.categoryId || null);
        setIcon(tagToEdit.icon || '');
      } else {
        resetForm();
        if (defaultCategoryId) {
          setCategoryId(defaultCategoryId);
        }
      }
    }
  }, [isOpen, tagToEdit, defaultCategoryId]);

  const resetForm = () => {
    setTitle('');
    setUrl('');
    setDescription('');
    setCategoryId(null);
    setIcon('');
  };

  const loadCategories = async () => {
    try {
      const data = await categoryService.getAll();
      setCategories(data);
      // Only set default if not editing and no category set (and no defaultCategoryId provided externally which is handled in useEffect)
      if (!tagToEdit && !defaultCategoryId && !categoryId && data.length > 0) {
        setCategoryId(data[0].id);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const tagData = {
        title,
        url,
        description,
        categoryId: categoryId || undefined,
        icon,
      };

      if (tagToEdit) {
        await tagService.update(tagToEdit.id, tagData);
        modal.success(t('common.saveSuccess', 'Tag saved successfully'));
      } else {
        await tagService.create(tagData);
        modal.success(t('common.createSuccess', 'Tag created successfully'));
      }
      onSuccess();
      onClose();
    } catch (error) {
      console.error(error);
      modal.error(t('common.saveError', 'Failed to save tag'));
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm">
      <div className="bg-[var(--card-bg)] w-full max-w-md rounded-2xl shadow-2xl p-6 m-4 animate-in fade-in zoom-in duration-200 border border-[var(--border-color)]">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-[var(--foreground)]">
            {tagToEdit ? t('tag.edit') : t('tag.new')}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-[var(--secondary)] rounded-full text-[var(--muted)] hover:text-[var(--foreground)] transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('tag.modal.titleLabel')}</label>
            <input
              type="text"
              required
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
                value={categoryId || ''}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] appearance-none cursor-pointer transition-all"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">{t('tag.modal.iconLabel')}</label>
              <input
                type="text"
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
      </div>
    </div>
  );
}
