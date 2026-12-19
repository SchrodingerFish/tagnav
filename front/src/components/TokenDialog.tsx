'use client';

import { AUTH_EVENTS, getApiToken, saveApiToken } from '@/lib/auth';
import { useEscapeKey, useFocusTrap } from '@/lib/hooks';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { KeyRound, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

export function TokenDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  useEffect(() => {
    const openDialog = () => {
      setToken(getApiToken());
      setError('');
      setIsOpen(true);
    };
    window.addEventListener(AUTH_EVENTS.required, openDialog);
    window.addEventListener(AUTH_EVENTS.openDialog, openDialog);
    return () => {
      window.removeEventListener(AUTH_EVENTS.required, openDialog);
      window.removeEventListener(AUTH_EVENTS.openDialog, openDialog);
    };
  }, []);

  const handleClose = () => {
    setIsOpen(false);
    setError('');
  };

  useEscapeKey(isOpen, handleClose);
  useFocusTrap(isOpen, dialogRef);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = token.trim();
    if (!value) {
      setError(t('auth.required'));
      return;
    }
    saveApiToken(value);
    setToken('');
    setError('');
    setIsOpen(false);
    toast.success(t('auth.saved'));
    queryClient.invalidateQueries();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/20 backdrop-blur-sm p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={handleClose}
        >
          <motion.div
            ref={dialogRef}
            className="bg-[var(--card-bg)] w-full max-w-md rounded-2xl shadow-2xl p-6 border border-[var(--border-color)]"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="token-dialog-title"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 id="token-dialog-title" className="text-xl font-semibold text-[var(--foreground)] flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[var(--primary)]" />
                {t('auth.title')}
              </h2>
              <button
                onClick={handleClose}
                aria-label={t('common.close')}
                className="p-2 hover:bg-[var(--secondary)] rounded-full text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[var(--muted)] leading-relaxed mb-4">
              {t('auth.description')}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="password"
                autoFocus
                autoComplete="off"
                value={token}
                onChange={(e) => {
                  setToken(e.target.value);
                  if (error) setError('');
                }}
                aria-label={t('auth.title')}
                placeholder={t('auth.placeholder')}
                className="w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] placeholder-[var(--muted)] transition-all"
              />
              {error && (
                <p role="alert" className="text-sm text-red-500">
                  {error}
                </p>
              )}
              <button
                type="submit"
                className="w-full btn-primary py-3 shadow-lg shadow-blue-500/20"
              >
                {t('auth.save')}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
