import { ModalEventDetail, ModalVariant } from '@/components/GlobalModal';

function dispatchModal(detail: ModalEventDetail) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('global-modal', { detail }));
  }
}

export const modal = {
  alert: (message: string, variant: ModalVariant = 'info', title?: string) => {
    dispatchModal({
      type: 'alert',
      variant,
      message,
      title,
    });
  },
  
  success: (message: string, title?: string) => {
    dispatchModal({
      type: 'alert',
      variant: 'success',
      message,
      title,
    });
  },

  error: (message: string, title?: string) => {
    dispatchModal({
      type: 'alert',
      variant: 'error',
      message,
      title,
    });
  },

  confirm: (message: string, onConfirm: () => void, onCancel?: () => void, title?: string, variant: ModalVariant = 'warning') => {
    dispatchModal({
      type: 'confirm',
      variant,
      message,
      title,
      onConfirm,
      onCancel,
    });
  },
};
