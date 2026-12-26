'use client';

import { useEscapeKey, useFocusTrap } from '@/lib/hooks';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface FormModalProps {
  isOpen: boolean;
  title: string;
  submitLabel: string;
  submittingLabel: string;
  onClose: () => void;
  onSubmit: (data: FormData) => Promise<void>;
  children: ReactNode;
}

export function FormModal({
  isOpen, title, submitLabel, submittingLabel, onClose, onSubmit, children,
}: FormModalProps) {
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const submitting = useRef(false);

  const dismiss = () => {
    if (!submitting.current) onClose();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setLoading(true);
    try {
      await onSubmit(new FormData(event.currentTarget));
    } catch (error) {
      // The API interceptor displays the error. Keep the draft available for retry.
      console.error(error);
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  // A quick reopen can reuse the form while its exit animation is still running.
  useEffect(() => {
    if (isOpen) dialogRef.current?.querySelector('form')?.reset();
  }, [isOpen]);

  useEscapeKey(isOpen, dismiss);
  useFocusTrap(isOpen, dialogRef);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;
    if (loading) {
      dialog.focus({ preventScroll: true });
    } else if (document.activeElement === dialog) {
      dialog.querySelector<HTMLElement>('[data-initial-focus]')?.focus();
    }
  }, [isOpen, loading]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={dismiss}
        >
          <motion.div
            ref={dialogRef}
            className="bg-[var(--card-bg)] w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-2xl shadow-2xl p-6 border border-[var(--border-color)]"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            tabIndex={-1}
            aria-modal="true"
            aria-busy={loading}
            aria-labelledby={titleId}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 id={titleId} className="text-xl font-semibold text-[var(--foreground)]">{title}</h2>
              <button
                type="button"
                disabled={loading}
                onClick={dismiss}
                aria-label={t('common.close')}
                className="p-2 hover:bg-[var(--secondary)] rounded-full text-[var(--muted)] hover:text-[var(--foreground)] transition-colors disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submit}>
              <fieldset disabled={loading} className="min-w-0 space-y-4">
                {children}
                <button
                  type="submit"
                  className="w-full btn-primary py-3 mt-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20"
                >
                  {loading ? submittingLabel : submitLabel}
                </button>
              </fieldset>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
