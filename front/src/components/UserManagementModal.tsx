'use client';

import { useAuth } from '@/components/AuthProvider';
import { adminService } from '@/lib/api';
import type { User } from '@/lib/api';
import { AUTH_EVENTS } from '@/lib/auth';
import { useEscapeKey, useFocusTrap } from '@/lib/hooks';
import { USER_EVENTS } from '@/lib/userEvents';
import { AnimatePresence, motion } from 'framer-motion';
import { ShieldCheck, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

export function UserManagementModal() {
  const { user } = useAuth();
  if (user?.role !== 'ADMIN') return null;
  return <AdminUsersDialog key={user.id} currentUserId={user.id} />;
}

function AdminUsersDialog({ currentUserId }: { currentUserId: number }) {
  const [isOpen, setIsOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [updating, setUpdating] = useState(false);
  const request = useRef<AbortController | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  const loadUsers = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setStatus('loading');
    try {
      const result = await adminService.listUsers(controller.signal);
      if (controller.signal.aborted) return;
      setUsers(result);
      setStatus('ready');
    } catch {
      if (!controller.signal.aborted) setStatus('error');
    }
  }, []);

  const reset = useCallback(() => {
    request.current?.abort();
    request.current = null;
    setIsOpen(false);
    setUpdating(false);
    setUsers([]);
  }, []);

  useEffect(() => {
    const handleOpen = () => {
      if (request.current) return;
      setIsOpen(true);
      void loadUsers();
    };
    window.addEventListener(USER_EVENTS.openAdminUsers, handleOpen);
    window.addEventListener(AUTH_EVENTS.required, reset);
    return () => {
      window.removeEventListener(USER_EVENTS.openAdminUsers, handleOpen);
      window.removeEventListener(AUTH_EVENTS.required, reset);
    };
  }, [loadUsers, reset]);

  useEffect(() => () => request.current?.abort(), []);

  const handleClose = () => {
    if (!updating) reset();
  };
  useEscapeKey(isOpen, handleClose);
  useFocusTrap(isOpen, dialogRef);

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
    <AnimatePresence>
      {isOpen && (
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

            <div className="overflow-y-auto space-y-2 pr-1">
              {status === 'loading' ? (
                <div className="flex justify-center py-10">
                  <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-[var(--primary)]" />
                </div>
              ) : status === 'error' ? (
                <div role="alert" className="text-center py-8">
                  <button type="button" className="text-sm underline" onClick={loadUsers}>
                    {t('admin.retryUsers')}
                  </button>
                </div>
              ) : users.length === 0 ? (
                <p className="text-sm text-[var(--muted)] text-center py-8">{t('admin.empty')}</p>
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
                          <span className="font-medium text-[var(--foreground)] truncate">{item.username}</span>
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
