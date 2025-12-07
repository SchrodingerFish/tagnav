'use client';

import { CategoryModal } from '@/components/CategoryModal';
import { TagCard } from '@/components/TagCard';
import { TagModal } from '@/components/TagModal';
import { Category, categoryService, Tag, tagService } from '@/lib/api';
import { modal } from '@/lib/modal';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function Home() {
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [tags, setTags] = useState<Tag[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tagToEdit, setTagToEdit] = useState<Tag | undefined>(undefined);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [searchEngine, setSearchEngine] = useState('tags');
  const [searchQuery, setSearchQuery] = useState('');
  const { t } = useTranslation();

  useEffect(() => {
    loadData();
  }, []);

  const handleEdit = (tag: Tag) => {
    setTagToEdit(tag);
    setIsModalOpen(true);
  };

  const handleDeleteTag = (tagId: number) => {
    modal.confirm(
      t('tag.deleteConfirm'),
      async () => {
        try {
          await tagService.delete(tagId);
          loadTags();
          modal.success(t('common.deleteSuccess', 'Tag deleted successfully'));
        } catch (error) {
          console.error('Failed to delete tag:', error);
        }
      }
    );
  };

  const handleDeleteCategory = (categoryId: number) => {
    modal.confirm(
      t('category.deleteConfirm'),
      async () => {
        try {
          await categoryService.delete(categoryId);
          loadData();
          modal.success(t('category.deleteSuccess'));
        } catch (error) {
          console.error('Failed to delete category:', error);
          modal.error(t('category.deleteError'));
        }
      }
    );
  };

  const handleSearch = () => {
    if (!searchQuery.trim()) return;

    if (searchEngine === 'tags') {
      // Search tags locally
      tagService.getAll(activeCategory || undefined, searchQuery).then(setTags);
    } else {
      // Open search in new tab
      const searchUrls: Record<string, string> = {
        google: `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`,
        baidu: `https://www.baidu.com/s?wd=${encodeURIComponent(searchQuery)}`,
        duckduckgo: `https://duckduckgo.com/?q=${encodeURIComponent(searchQuery)}`,
      };
      
      const url = searchUrls[searchEngine];
      if (url) {
        window.open(url, '_blank');
      }
    }
  };

  useEffect(() => {
    loadTags();
  }, [activeCategory]);

  const loadData = async () => {
    try {
      const [catsData, tagsData] = await Promise.all([
        categoryService.getAll(),
        tagService.getAll()
      ]);
      setCategories(catsData);
      setTags(tagsData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTags = async () => {
    setLoading(true);
    try {
      const data = await tagService.getAll(activeCategory || undefined);
      setTags(data);
    } catch (error) {
      console.error('Failed to load tags:', error);
    } finally {
      setLoading(false);
    }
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
                  placeholder={t(`search.placeholder.${searchEngine}`, { defaultValue: t('search.placeholder.tags') })}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleSearch();
                    }
                  }}
                  className="flex-1 px-4 py-3.5 bg-transparent border-none outline-none text-sm text-[var(--foreground)] placeholder-[var(--muted)] min-w-0"
                />
                
                {/* Search Button */}
                <button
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
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteCategory(category.id);
                    }}
                    className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full opacity-100 lg:opacity-0 lg:group-hover/cat:opacity-100 transition-all flex items-center justify-center text-xs shadow-sm hover:scale-110 z-10"
                    title={t('common.delete')}
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                onClick={() => setIsCategoryModalOpen(true)}
                className="w-9 h-9 rounded-xl bg-[var(--card-bg)] border border-[var(--border-color)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-all ml-2 shrink-0"
                title={t('category.new')}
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
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-white"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {tags.map((tag) => (
              <div key={tag.id} className="h-52">
                <TagCard 
                  title={tag.title}
                  description={tag.description || ''}
                  url={tag.url}
                  category={categories.find(c => c.id === tag.categoryId)?.name || 'Uncategorized'}
                  icon={tag.icon}
                  onDelete={() => handleDeleteTag(tag.id)}
                  onEdit={() => handleEdit(tag)}
                />
              </div>
            ))}
          </div>
        )}

        <TagModal 
          isOpen={isModalOpen} 
          onClose={() => {
            setIsModalOpen(false);
            setTagToEdit(undefined);
          }}
          onSuccess={loadTags}
          tagToEdit={tagToEdit}
          defaultCategoryId={activeCategory}
        />

        <CategoryModal
          isOpen={isCategoryModalOpen}
          onClose={() => setIsCategoryModalOpen(false)}
          onSuccess={loadData}
        />
      </div>
    </main>
  );
}
