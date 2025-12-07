'use client';

import { AlertCircle, CheckCircle, HelpCircle, Info, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export type ModalType = 'alert' | 'confirm';
export type ModalVariant = 'success' | 'error' | 'info' | 'warning';

export interface ModalEventDetail {
  type: ModalType;
  variant: ModalVariant;
  title?: string;
  message: string;
  onConfirm?: () => void;
  onCancel?: () => void;
}

export function GlobalModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [config, setConfig] = useState<ModalEventDetail>({
    type: 'alert',
    variant: 'info',
    message: '',
  });
  const { t } = useTranslation();

  const handleClose = useCallback(() => {
    setIsOpen(false);
    if (config.onCancel) {
      config.onCancel();
    }
  }, [config]);

  const handleConfirm = useCallback(() => {
    setIsOpen(false);
    if (config.onConfirm) {
      config.onConfirm();
    }
  }, [config]);

  useEffect(() => {
    const handleModalEvent = (event: CustomEvent<ModalEventDetail>) => {
      setConfig(event.detail);
      setIsOpen(true);
    };

    window.addEventListener('global-modal', handleModalEvent as EventListener);
    return () => window.removeEventListener('global-modal', handleModalEvent as EventListener);
  }, []);

  if (!isOpen) return null;

  const getIcon = () => {
    switch (config.variant) {
      case 'success':
        return <CheckCircle className="w-6 h-6 text-green-500" />;
      case 'error':
        return <AlertCircle className="w-6 h-6 text-red-500" />;
      case 'warning':
        return <HelpCircle className="w-6 h-6 text-yellow-500" />;
      default:
        return <Info className="w-6 h-6 text-blue-500" />;
    }
  };

  const getTitle = () => {
    if (config.title) return config.title;
    switch (config.variant) {
      case 'success':
        return t('common.successTitle', 'Success');
      case 'error':
        return t('common.errorTitle', 'Error');
      case 'warning':
        return t('common.warningTitle', 'Warning');
      default:
        return t('common.infoTitle', 'Information');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-md bg-[var(--card-bg)] rounded-2xl shadow-2xl border border-[var(--border-color)] overflow-hidden animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-color)] bg-[var(--secondary)]/30">
          <h3 className="text-lg font-semibold flex items-center gap-2 text-[var(--foreground)]">
            {getIcon()}
            {getTitle()}
          </h3>
          <button 
            onClick={handleClose}
            className="p-1 rounded-full hover:bg-[var(--secondary)] transition-colors text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[60vh] overflow-y-auto">
          <p className="text-[var(--foreground)] text-sm leading-relaxed whitespace-pre-wrap break-words">
            {config.message}
          </p>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[var(--secondary)]/10 flex justify-end gap-3">
          {config.type === 'confirm' && (
            <button
              onClick={handleClose}
              className="px-4 py-2 bg-[var(--secondary)] text-[var(--foreground)] text-sm font-medium rounded-xl hover:bg-[var(--secondary)]/80 transition-colors shadow-sm active:scale-95"
            >
              {t('common.cancel')}
            </button>
          )}
          <button
            onClick={handleConfirm}
            className={`px-4 py-2 text-white text-sm font-medium rounded-xl transition-colors shadow-sm active:scale-95 ${
              config.variant === 'error' 
                ? 'bg-red-500 hover:bg-red-600' 
                : 'bg-[var(--primary)] hover:bg-[var(--primary-hover)]'
            }`}
          >
            {config.type === 'confirm' ? t('common.confirm') : t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
