import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SessionDialogs } from './SessionDialogs';
import { modal } from '@/lib/modal';
import { requestAuth } from '@/lib/auth';

vi.mock('./AuthProvider', () => ({
  useAuth: () => ({ user: { id: 1, role: 'USER' } }),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe('GlobalModal', () => {
  it('blocks duplicate actions and dismissal until the request settles, then supports retry', async () => {
    let fail!: (reason: Error) => void;
    const confirm = vi.fn().mockReturnValueOnce(new Promise((_, reject) => { fail = reject; }))
      .mockResolvedValueOnce(undefined);
    const cancel = vi.fn();
    render(<SessionDialogs />);
    act(() => modal.confirm('Delete React?', confirm, cancel));
    const dialog = await screen.findByRole('alertdialog');
    const button = screen.getByRole('button', { name: 'common.confirm' });
    fireEvent.click(button);
    expect(dialog).toHaveFocus();
    expect(dialog).toHaveAttribute('aria-busy', 'true');
    expect(button).toBeDisabled();
    fireEvent.click(button);
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(dialog.parentElement!);
    expect(cancel).not.toHaveBeenCalled();
    expect(confirm).toHaveBeenCalledTimes(1);
    await act(async () => fail(new Error('offline')));
    expect(screen.getByRole('alert')).toHaveTextContent('common.actionFailed');
    expect(screen.getByRole('button', { name: 'common.cancel' })).toHaveFocus();
    fireEvent.click(button);
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(confirm).toHaveBeenCalledTimes(2);
  });

  it('discards an expired confirmation and ignores its late response', async () => {
    let finish!: () => void;
    render(<SessionDialogs />);
    act(() => modal.confirm('Old', () => new Promise<void>((resolve) => { finish = resolve; })));
    fireEvent.click(await screen.findByRole('button', { name: 'common.confirm' }));
    act(() => requestAuth());
    act(() => modal.confirm('New', vi.fn()));
    await act(async () => finish());
    expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription('New');
    expect(screen.getByRole('button', { name: 'common.confirm' })).toBeEnabled();
  });

  it('renders confirm dialog and invokes onConfirm', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<SessionDialogs />);

    act(() => {
      modal.confirm('Delete tag?', onConfirm, onCancel, 'Custom title', 'danger');
    });

    expect(await screen.findByText('Delete tag?')).toBeInTheDocument();
    expect(screen.getByRole('alertdialog', { name: 'Custom title' })).toHaveAccessibleDescription('Delete tag?');
    expect(screen.getByRole('button', { name: 'common.cancel' })).toHaveFocus();

    fireEvent.click(await screen.findByRole('button', { name: 'common.confirm' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('invokes onCancel when cancel is clicked', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<SessionDialogs />);

    act(() => {
      modal.confirm('Delete tag?', onConfirm, onCancel);
    });

    fireEvent.click(await screen.findByRole('button', { name: 'common.cancel' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('traps Tab focus inside the dialog', async () => {
    render(<SessionDialogs />);

    act(() => {
      modal.confirm('Delete tag?', vi.fn(), vi.fn());
    });

    await screen.findByRole('alertdialog');
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(screen.getByRole('button', { name: 'common.cancel' })).toHaveFocus();
  });

  it('closes via Escape key', async () => {
    const onCancel = vi.fn();
    render(<><button>Open</button><SessionDialogs /></>);
    const opener = screen.getByText('Open');
    opener.focus();
    act(() => {
      modal.confirm('Delete tag?', vi.fn(), onCancel);
    });

    await screen.findByRole('alertdialog');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(opener).toHaveFocus();

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
