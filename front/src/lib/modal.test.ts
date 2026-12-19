import { describe, expect, it, vi } from 'vitest';
import { modal } from './modal';

describe('modal', () => {
  it('dispatches a confirm event with callbacks and variant', () => {
    const listener = vi.fn();
    window.addEventListener('global-modal', listener as EventListener);
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    modal.confirm('Delete this tag?', onConfirm, onCancel, 'Delete', 'danger');

    window.removeEventListener('global-modal', listener as EventListener);
    expect(listener).toHaveBeenCalledTimes(1);
    const event = listener.mock.calls[0][0] as CustomEvent;
    expect(event.detail).toMatchObject({
      message: 'Delete this tag?',
      title: 'Delete',
      variant: 'danger',
    });
    expect(event.detail.onConfirm).toBe(onConfirm);
    expect(event.detail.onCancel).toBe(onCancel);
  });

  it('defaults to warning variant', () => {
    const listener = vi.fn();
    window.addEventListener('global-modal', listener as EventListener);

    modal.confirm('Are you sure?', vi.fn());

    window.removeEventListener('global-modal', listener as EventListener);
    const event = listener.mock.calls[0][0] as CustomEvent;
    expect(event.detail.variant).toBe('warning');
  });
});
