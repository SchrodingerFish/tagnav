import type { Tag } from '@/lib/api';
import { useClickOutside, useEscapeKey } from '@/lib/hooks';
import { isSafeHttpUrl } from '@/lib/utils';
import { Edit, ExternalLink, MoreHorizontal, Trash2 } from 'lucide-react';
import { memo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface TagCardProps {
  tag: Tag;
  category: string;
  onDelete: (tag: Tag) => void;
  onEdit: (tag: Tag) => void;
}

export const TagCard = memo(function TagCard({ tag, category, onDelete, onEdit }: TagCardProps) {
  const { title, description, url, icon } = tag;
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { t } = useTranslation();

  useClickOutside(showMenu, menuRef, () => setShowMenu(false));
  const closeMenu = () => {
    setShowMenu(false);
    triggerRef.current?.focus();
  };
  useEscapeKey(showMenu, closeMenu);

  const handleVisit = () => {
    if (!isSafeHttpUrl(url)) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div 
      role="link"
      tabIndex={0}
      aria-label={title}
      onClick={handleVisit}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target === e.currentTarget) {
          handleVisit();
        }
      }}
      onMouseLeave={() => setShowMenu(false)}
      className="group relative h-full bg-[var(--card-bg)] rounded-2xl p-5 border border-[var(--border-color)] hover:shadow-lg hover:border-[var(--primary)]/30 transition-all duration-300 flex flex-col cursor-pointer"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="w-12 h-12 rounded-xl bg-[var(--secondary)] flex items-center justify-center text-2xl shadow-inner">
          {icon || '🔗'}
        </div>
        <div className="relative" ref={menuRef}>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            ref={triggerRef}
            aria-haspopup="menu"
            aria-expanded={showMenu}
            aria-label={t('common.more')}
            className="p-2 hover:bg-[var(--secondary)] rounded-full transition-colors text-[var(--muted)] hover:text-[var(--foreground)] opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>
          
          {showMenu && (
            <div role="menu" className="absolute right-0 mt-2 w-32 bg-[var(--card-bg)] rounded-xl shadow-xl border border-[var(--border-color)] z-10 overflow-hidden animate-in fade-in zoom-in duration-200">
              <button
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  closeMenu();
                  onEdit(tag);
                }}
                className="w-full px-4 py-2.5 text-left text-sm text-[var(--foreground)] hover:bg-[var(--secondary)] flex items-center gap-2 transition-colors"
              >
                <Edit className="w-4 h-4" />
                {t('common.edit')}
              </button>
              <button
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  closeMenu();
                  onDelete(tag);
                }}
                className="w-full px-4 py-2.5 text-left text-sm text-red-500 hover:bg-[var(--secondary)] flex items-center gap-2 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                {t('common.delete')}
              </button>
            </div>
          )}
        </div>
      </div>
      
      <div className="flex-1">
        <h3 className="font-semibold text-lg mb-1 text-[var(--foreground)] line-clamp-1" title={title}>{title}</h3>
        <p className="text-xs font-medium text-[var(--muted)] mb-2 uppercase tracking-wider">{category}</p>
        <p className="text-sm text-[var(--muted)] line-clamp-2 leading-relaxed">{description}</p>
      </div>

      <div className="mt-auto pt-2 flex justify-center">
        <span className="text-xs font-medium text-[var(--muted)] group-hover:text-[var(--primary)] flex items-center gap-1 transition-colors bg-[var(--secondary)]/50 px-3 py-1 rounded-full group-hover:bg-[var(--primary)]/10">
          {t('common.visit')} <ExternalLink className="w-3 h-3" />
        </span>
      </div>
    </div>
  );
});
