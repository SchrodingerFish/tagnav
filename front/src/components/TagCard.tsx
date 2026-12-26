import type { Tag } from '@/lib/api';
import { useClickOutside, useEscapeKey } from '@/lib/hooks';
import { isSafeHttpUrl } from '@/lib/utils';
import { Edit, ExternalLink, MoreHorizontal, Trash2 } from 'lucide-react';
import { memo, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface TagCardProps {
  tag: Tag;
  category: string;
  onDelete: (tag: Tag) => void;
  onEdit: (tag: Tag) => void;
}

export const TagCard = memo(function TagCard({ tag, category, onDelete, onEdit }: TagCardProps) {
  const { title, description, url, icon } = tag;
  const [menuStart, setMenuStart] = useState<'first' | 'last' | null>(null);
  const showMenu = menuStart !== null;
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { t } = useTranslation();

  useClickOutside(showMenu, menuRef, () => setMenuStart(null));
  const closeMenu = () => {
    setMenuStart(null);
    triggerRef.current?.focus();
  };
  useEscapeKey(showMenu, closeMenu);

  const canVisit = isSafeHttpUrl(url);
  const toggleMenu = (last = false) => {
    setMenuStart(showMenu ? null : last ? 'last' : 'first');
  };

  return (
    <div className="group relative h-full bg-[var(--card-bg)] rounded-2xl border border-[var(--border-color)] hover:shadow-lg hover:border-[var(--primary)]/30 transition-all duration-300">
      <a
        href={canVisit ? url : undefined}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={title}
        className="flex h-full flex-col rounded-2xl p-5 focus-visible:outline-2 focus-visible:outline-[var(--primary)]"
      >
        <div className="w-12 h-12 mb-4 shrink-0 rounded-xl bg-[var(--secondary)] flex items-center justify-center text-2xl shadow-inner">
          {icon || '🔗'}
        </div>
        <h3 className="font-semibold text-lg mb-1 text-[var(--foreground)] truncate" title={title}>{title}</h3>
        <p className="text-xs font-medium text-[var(--muted)] mb-2 uppercase tracking-wider truncate" title={category}>{category}</p>
        <p className="text-sm text-[var(--muted)] line-clamp-2 leading-relaxed break-words">{description}</p>
        {canVisit && (
          <span className="mt-auto self-center text-xs font-medium text-[var(--muted)] group-hover:text-[var(--primary)] flex items-center gap-1 transition-colors bg-[var(--secondary)]/50 px-3 py-1 rounded-full group-hover:bg-[var(--primary)]/10">
            {t('common.visit')} <ExternalLink className="w-3 h-3" />
          </span>
        )}
      </a>
      <div
        className="absolute right-5 top-5"
        ref={menuRef}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setMenuStart(null);
        }}
      >
        <button
          type="button"
          onClick={() => toggleMenu()}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              toggleMenu(event.key === 'ArrowUp');
            }
          }}
          ref={triggerRef}
          aria-haspopup="menu"
          aria-controls={showMenu ? menuId : undefined}
          aria-expanded={showMenu}
          aria-label={t('common.more')}
          className="p-2 hover:bg-[var(--secondary)] rounded-full transition-colors text-[var(--muted)] hover:text-[var(--foreground)] opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 lg:aria-expanded:opacity-100"
        >
          <MoreHorizontal className="w-5 h-5" />
        </button>
        {showMenu && (
          <div
            id={menuId}
            role="menu"
            aria-label={title}
            className="absolute right-0 mt-2 w-32 bg-[var(--card-bg)] rounded-xl shadow-xl border border-[var(--border-color)] z-10 overflow-hidden animate-in fade-in zoom-in duration-200"
            onKeyDown={(event) => {
              const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
              const index = items.findIndex((item) => item === event.target);
              let next;
              switch (event.key) {
                case 'ArrowDown': next = (index + 1) % items.length; break;
                case 'ArrowUp': next = (index + items.length - 1) % items.length; break;
                case 'Home': next = 0; break;
                case 'End': next = items.length - 1; break;
                default: return;
              }
              event.preventDefault();
              items[next].focus();
            }}
          >
            <button
              role="menuitem"
              autoFocus={menuStart === 'first'}
              tabIndex={-1}
              onClick={() => {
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
              autoFocus={menuStart === 'last'}
              tabIndex={-1}
              onClick={() => {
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
  );
});
