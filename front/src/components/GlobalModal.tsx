'use client';

import { useEscapeKey, useFocusTrap } from '@/lib/hooks';
import type { ConfirmModalDetail } from '@/lib/modal';
import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

export function GlobalModal() {
  const [config, setConfig] = useState<ConfirmModalDetail | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  useEffect(() => {
    const handleModalEvent = (event: CustomEvent<ConfirmModalDetail>) => {
      setConfig(event.detail);
    };

    window.addEventListener('global-modal', handleModalEvent as EventListener);
    return () => window.removeEventListener('global-modal', handleModalEvent as EventListener);
  }, []);

  const handleClose = useCallback(() => {
    const onCancel = config?.onCancel;
    setConfig(null);
    onCancel?.();
  }, [config]);

  const handleConfirm = useCallback(() => {
    const onConfirm = config?.onConfirm;
    setConfig(null);
    onConfirm?.();
  }, [config]);

  useEscapeKey(Boolean(config), handleClose);
  useFocusTrap(Boolean(config), dialogRef);

  const isDanger = config?.variant === 'danger';

  return (
    <AnimatePresence>
      {config && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={handleClose}
        >
          <motion.div
            ref={dialogRef}
            className="relative w-full max-w-md bg-[var(--card-bg)] rounded-2xl shadow-2xl border border-[var(--border-color)] overflow-hidden"
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-color)] bg-[var(--secondary)]/30">
              <h3 id="confirm-title" className="text-lg font-semibold flex items-center gap-2 text-[var(--foreground)]">
                {isDanger ? (
                  <ShieldAlert className="w-6 h-6 text-red-500" />
                ) : (
                  <AlertTriangle className="w-6 h-6 text-yellow-500" />
                )}
                {config.title || t('common.warningTitle', 'Warning')}
              </h3>
            </div>

            {/* Content */}
            <div className="p-6 max-h-[60vh] overflow-y-auto">
              <p id="confirm-message" className="text-[var(--foreground)] text-sm leading-relaxed whitespace-pre-wrap break-words">
                {config.message}
              </p>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-[var(--secondary)]/10 flex justify-end gap-3">
              <button
                data-initial-focus
                onClick={handleClose}
                className="px-4 py-2 bg-[var(--secondary)] text-[var(--foreground)] text-sm font-medium rounded-xl hover:bg-[var(--secondary)]/80 transition-colors shadow-sm active:scale-95"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleConfirm}
                className={`px-4 py-2 text-white text-sm font-medium rounded-xl transition-colors shadow-sm active:scale-95 ${
                  isDanger
                    ? 'bg-red-500 hover:bg-red-600'
                    : 'bg-[var(--primary)] hover:bg-[var(--primary-hover)]'
                }`}
              >
                {t('common.confirm')}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
