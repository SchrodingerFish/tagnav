import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GlobalModal } from './GlobalModal';
import { modal } from '@/lib/modal';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe('GlobalModal', () => {
  it('renders confirm dialog and invokes onConfirm', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<GlobalModal />);

    act(() => {
      modal.confirm('Delete tag?', onConfirm, onCancel, 'Custom title', 'danger');
    });

    expect(screen.getByText('Delete tag?')).toBeInTheDocument();
    expect(screen.getByRole('alertdialog', { name: 'Custom title' })).toHaveAccessibleDescription('Delete tag?');
    expect(screen.getByRole('button', { name: 'common.cancel' })).toHaveFocus();

    fireEvent.click(screen.getByRole('button', { name: 'common.confirm' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('invokes onCancel when cancel is clicked', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<GlobalModal />);

    act(() => {
      modal.confirm('Delete tag?', onConfirm, onCancel);
    });

    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('traps Tab focus inside the dialog', () => {
    render(<GlobalModal />);

    act(() => {
      modal.confirm('Delete tag?', vi.fn(), vi.fn());
    });

    fireEvent.keyDown(document, { key: 'Tab' });
    expect(screen.getByRole('button', { name: 'common.cancel' })).toHaveFocus();
  });

  it('closes via Escape key', () => {
    const onCancel = vi.fn();
    render(<><button>Open</button><GlobalModal /></>);
    const opener = screen.getByText('Open');
    opener.focus();
    act(() => {
      modal.confirm('Delete tag?', vi.fn(), onCancel);
    });

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(opener).toHaveFocus();

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
