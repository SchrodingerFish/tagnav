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
  const { user: currentUser } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await adminService.listUsers());
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const handleOpen = () => {
      setIsOpen(true);
      loadUsers();
    };
    window.addEventListener(USER_EVENTS.openAdminUsers, handleOpen);
    return () => window.removeEventListener(USER_EVENTS.openAdminUsers, handleOpen);
  }, [loadUsers]);

  const handleClose = () => setIsOpen(false);

  useEscapeKey(isOpen, handleClose);
  useFocusTrap(isOpen, dialogRef);

  useEffect(() => {
    const handleAuthRequired = () => setIsOpen(false);
    window.addEventListener(AUTH_EVENTS.required, handleAuthRequired);
    return () => window.removeEventListener(AUTH_EVENTS.required, handleAuthRequired);
  }, []);

  const handleToggleRole = async (target: User) => {
    const nextRole = target.role === 'ADMIN' ? 'USER' : 'ADMIN';
    setUpdatingId(target.id);
    try {
      const updated = await adminService.updateRole(target.id, nextRole);
      setUsers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      toast.success(t('admin.roleUpdated'));
    } catch (error) {
      console.error(error);
    } finally {
      setUpdatingId(null);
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
                onClick={handleClose}
                aria-label={t('common.close')}
                className="p-2 hover:bg-[var(--secondary)] rounded-full text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-2 pr-1">
              {loading ? (
                <div className="flex justify-center py-10">
                  <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-[var(--primary)]" />
                </div>
              ) : users.length === 0 ? (
                <p className="text-sm text-[var(--muted)] text-center py-8">{t('admin.empty')}</p>
              ) : (
                users.map((item) => {
                  const isSelf = currentUser?.id === item.id;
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
                        disabled={isSelf || updatingId === item.id}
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
