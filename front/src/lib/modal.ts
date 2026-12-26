export type ConfirmVariant = 'warning' | 'danger';

export interface ConfirmModalDetail {
  message: string;
  title?: string;
  variant: ConfirmVariant;
  onConfirm?: () => void | Promise<void>;
  onCancel?: () => void;
}

function dispatchModal(detail: ConfirmModalDetail) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('global-modal', { detail }));
  }
}

export const modal = {
  confirm: (
    message: string,
    onConfirm: () => void | Promise<void>,
    onCancel?: () => void,
    title?: string,
    variant: ConfirmVariant = 'warning'
  ) => {
    dispatchModal({
      message,
      title,
      variant,
      onConfirm,
      onCancel,
    });
  },
};
