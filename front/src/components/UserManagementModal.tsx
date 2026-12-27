'use client';

import { adminService } from '@/lib/api';
import type { User } from '@/lib/api';
import { useEscapeKey, useFocusTrap } from '@/lib/hooks';
import { motion } from 'framer-motion';
import { ShieldCheck, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface UserQuery {
  username: string;
  cursors: string[];
}

export function UserManagementModal({ currentUserId, onClose }: {
  currentUserId: number;
  onClose: () => void;
}) {
  const [users, setUsers] = useState<User[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [updating, setUpdating] = useState(false);
  const [input, setInput] = useState('');
  const [query, setQuery] = useState<UserQuery>({ username: '', cursors: [] });
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  useEffect(() => {
    const controller = new AbortController();
    request.current = controller;
    const { username, cursors } = query;
    adminService.getUsersPage(cursors.at(-1), username || undefined, controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      setUsers(result.items);
      setNextCursor(result.nextCursor);
      setStatus('ready');
    }).catch(() => {
      if (!controller.signal.aborted) setStatus('error');
    });
    return () => controller.abort();
  }, [query]);

  const load = (next: UserQuery) => {
    if (updating) return;
    setStatus('loading');
    setQuery(next);
  };

  const search = (username: string) => {
    load({ username: username.trim(), cursors: [] });
  };

  const handleClose = () => {
    if (!updating) onClose();
  };
  useEscapeKey(true, handleClose);
  useFocusTrap(true, dialogRef);

  const handleToggleRole = async (target: User) => {
    const signal = request.current?.signal;
    if (!signal || signal.aborted || updating || currentUserId === target.id) return;
    const nextRole = target.role === 'ADMIN' ? 'USER' : 'ADMIN';
    setUpdating(true);
    try {
      const updated = await adminService.updateRole(target.id, nextRole);
      if (signal.aborted) return;
      setUsers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      toast.success(t('admin.roleUpdated'));
    } catch (error) {
      if (!signal.aborted) console.error(error);
    } finally {
      if (!signal.aborted) setUpdating(false);
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      onClick={handleClose}
    >
      <motion.div
        ref={dialogRef}
        className="bg-[var(--card-bg)] w-full max-w-2xl rounded-2xl shadow-2xl p-6 border border-[var(--border-color)] max-h-[90vh] flex flex-col"
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-busy={updating || status === 'loading'}
        aria-labelledby="admin-users-modal-title"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 id="admin-users-modal-title" className="text-xl font-semibold text-[var(--foreground)] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[var(--primary)]" />
              {t('admin.title')}
            </h2>
            <p className="text-sm text-[var(--muted)] mt-1">{t('admin.subtitle')}</p>
          </div>
          <button
            disabled={updating}
            onClick={handleClose}
            aria-label={t('common.close')}
            className="p-2 hover:bg-[var(--secondary)] rounded-full text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          role="search"
          className="mb-4 flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            search(input);
          }}
        >
          <input
            ref={searchRef}
            data-initial-focus
            aria-label={t('admin.findUsername')}
            placeholder={t('admin.findUsername')}
            maxLength={30}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={updating}
            className="min-w-0 flex-1 rounded-xl border border-[var(--border-color)] px-3 py-2 text-sm"
          />
          {(input || query.username) && (
            <button
              type="button"
              disabled={updating}
              aria-label={t('common.clear')}
              className="p-2 rounded-full hover:bg-[var(--secondary)]"
              onClick={() => {
                setInput('');
                if (query.username) search('');
                searchRef.current?.focus();
              }}
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button type="submit" disabled={updating} className="btn-primary px-3 py-2 text-sm">
            {t('search.button')}
          </button>
        </form>

        <div className="overflow-y-auto space-y-2 pr-1">
          {status === 'loading' ? (
            <div className="flex justify-center py-10">
              <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-[var(--primary)]" />
            </div>
          ) : status === 'error' ? (
            <div role="alert" className="text-center py-8">
              <button type="button" className="text-sm underline" onClick={() => load({ ...query })}>
                {t('admin.retryUsers')}
              </button>
            </div>
          ) : users.length === 0 ? (
            <p className="text-sm text-[var(--muted)] text-center py-8">{query.username ? t('admin.notFound') : t('admin.empty')}</p>
          ) : (
            users.map((item) => {
              const isSelf = currentUserId === item.id;
              return (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[var(--secondary)]/50 border border-[var(--border-color)]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span id={`admin-user-${item.id}`} className="font-medium text-[var(--foreground)] truncate">{item.username}</span>
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          item.role === 'ADMIN'
                            ? 'bg-[var(--primary)]/15 text-[var(--primary)]'
                            : 'bg-[var(--secondary)] text-[var(--muted)]'
                        }`}
                      >
                        {item.role === 'ADMIN' ? t('admin.roleAdmin') : t('admin.roleUser')}
                      </span>
                      {isSelf && (
                        <span className="text-xs text-[var(--muted)]">({t('admin.you')})</span>
                      )}
                    </div>
                    <div className="text-xs text-[var(--muted)] mt-1 flex flex-wrap gap-x-4 gap-y-1">
                      <span>{item.email || '—'}</span>
                      <span>{item.phone || '—'}</span>
                    </div>
                  </div>
                  <button
                    aria-describedby={`admin-user-${item.id}`}
                    onClick={() => handleToggleRole(item)}
                    disabled={isSelf || updating}
                    className="shrink-0 px-3 py-2 rounded-xl text-sm font-medium bg-[var(--card-bg)] border border-[var(--border-color)] text-[var(--foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {item.role === 'ADMIN' ? t('admin.makeUser') : t('admin.makeAdmin')}
                  </button>
                </div>
              );
            })
          )}
        </div>
        {(query.cursors.length > 0 || (status === 'ready' && nextCursor)) && (
          <div className="mt-4 flex items-center justify-between text-sm">
            <button
              type="button"
              className="rounded-xl px-3 py-2 hover:bg-[var(--secondary)] disabled:opacity-50"
              disabled={updating || !query.cursors.length}
              onClick={() => load({ ...query, cursors: query.cursors.slice(0, -1) })}
            >
              {t('admin.previous')}
            </button>
            <span aria-live="polite">{t('admin.page', { page: query.cursors.length + 1 })}</span>
            <button
              type="button"
              className="rounded-xl px-3 py-2 hover:bg-[var(--secondary)] disabled:opacity-50"
              disabled={updating || status !== 'ready' || !nextCursor}
              onClick={() => nextCursor && load({ ...query, cursors: [...query.cursors, nextCursor] })}
            >
              {t('admin.next')}
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
