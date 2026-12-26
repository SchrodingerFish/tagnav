'use client';

import { useEscapeKey, useFocusTrap } from '@/lib/hooks';
import type { ConfirmModalDetail } from '@/lib/modal';
import { AlertTriangle, LoaderCircle, ShieldAlert } from 'lucide-react';
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

export function GlobalModal({ config, onClose }: {
  config: ConfirmModalDetail;
  onClose: () => void;
}) {
  const [status, setStatus] = useState<'ready' | 'pending' | 'failed'>('ready');
  const pending = status === 'pending';
  const submitting = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  const handleClose = () => {
    if (submitting.current) return;
    onClose();
    config.onCancel?.();
  };

  const handleConfirm = async () => {
    if (submitting.current) return;
    submitting.current = true;
    try {
      const result = config.onConfirm?.();
      if (result) {
        setStatus('pending');
        dialogRef.current?.focus({ preventScroll: true });
        await result;
      }
      onClose();
    } catch {
      submitting.current = false;
      setStatus('failed');
    }
  };

  useEffect(() => {
    if (status === 'failed') dialogRef.current?.querySelector<HTMLElement>('[data-initial-focus]')?.focus();
  }, [status]);

  useEscapeKey(true, handleClose);
  useFocusTrap(true, dialogRef);

  const isDanger = config.variant === 'danger';

  return (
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
        tabIndex={-1}
        aria-busy={pending}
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
          {status === 'failed' && (
            <p role="alert" className="mt-3 text-sm text-red-500">{t('common.actionFailed')}</p>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[var(--secondary)]/10 flex justify-end gap-3">
          <button
            disabled={pending}
            data-initial-focus
            onClick={handleClose}
            className="disabled:opacity-50 px-4 py-2 bg-[var(--secondary)] text-[var(--foreground)] text-sm font-medium rounded-xl hover:bg-[var(--secondary)]/80 transition-colors shadow-sm active:scale-95"
          >
            {t('common.cancel')}
          </button>
          <button
            disabled={pending}
            onClick={handleConfirm}
            className={`inline-flex items-center gap-2 disabled:opacity-70 px-4 py-2 text-white text-sm font-medium rounded-xl transition-colors shadow-sm active:scale-95 ${
              isDanger
                ? 'bg-red-500 hover:bg-red-600'
                : 'bg-[var(--primary)] hover:bg-[var(--primary-hover)]'
            }`}
          >
            {pending && <LoaderCircle aria-hidden className="h-4 w-4 animate-spin" />}
            {t('common.confirm')}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
