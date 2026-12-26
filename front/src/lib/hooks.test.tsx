import { fireEvent, render, renderHook, screen, within } from '@testing-library/react';
import { useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useClickOutside, useEscapeKey, useFocusTrap } from './hooks';

describe('useEscapeKey', () => {
  it('only dismisses the newest layer and ignores composition and key repeats', () => {
    const outer = vi.fn();
    const inner = vi.fn();
    renderHook(() => useEscapeKey(true, outer));
    const layer = renderHook(() => useEscapeKey(true, inner));
    fireEvent.keyDown(window, { key: 'Escape', isComposing: true });
    fireEvent.keyDown(window, { key: 'Escape', repeat: true });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
    layer.unmount();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(outer).toHaveBeenCalledTimes(1);
  });

  it('invokes callback only while active', () => {
    const onEscape = vi.fn();
    const { rerender } = renderHook(({ active }) => useEscapeKey(active, onEscape), {
      initialProps: { active: true },
    });

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onEscape).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Enter' });
    expect(onEscape).toHaveBeenCalledTimes(1);

    rerender({ active: false });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onEscape).toHaveBeenCalledTimes(1);
  });
});

describe('useFocusTrap', () => {
  function TrapComponent() {
    const ref = useRef<HTMLDivElement>(null);
    useFocusTrap(true, ref);
    return (
      <div ref={ref}>
        <button hidden>Hidden</button>
        <button disabled>Disabled</button>
        <button>First</button>
        <button>Last</button>
        <button tabIndex={-1}>Skipped</button>
      </div>
    );
  }

  it('keeps Tab in the latest dialog and restores focus to the previous one', () => {
    const outer = render(<TrapComponent />);
    const previous = screen.getByText('Last');
    previous.focus();
    const inner = render(<TrapComponent />);
    const dialog = within(inner.container);
    expect(dialog.getByText('First')).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(dialog.getByText('Last')).toHaveFocus();
    inner.unmount();
    expect(previous).toHaveFocus();
    outer.unmount();
  });

  it('wraps Tab focus from the last element to the first and back', () => {
    render(<TrapComponent />);
    const first = screen.getByRole('button', { name: 'First' });
    const last = screen.getByRole('button', { name: 'Last' });

    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(first).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();
  });

  it('pulls focus into the container when outside', () => {
    render(<button>Outside</button>);
    render(<TrapComponent />);
    const first = screen.getByRole('button', { name: 'First' });
    screen.getByText('Outside').focus();

    fireEvent.keyDown(document, { key: 'Tab' });
    expect(first).toHaveFocus();
  });
});

describe('useClickOutside', () => {
  function TestComponent({ active, onOutside }: { active: boolean; onOutside: () => void }) {
    const ref = useRef<HTMLDivElement>(null);
    useClickOutside(active, ref, onOutside);
    return (
      <div>
        <div ref={ref} data-testid="inside">
          inside
        </div>
        <div data-testid="outside">outside</div>
      </div>
    );
  }

  it('invokes callback only for clicks outside the ref', () => {
    const onOutside = vi.fn();
    render(<TestComponent active onOutside={onOutside} />);

    fireEvent.mouseDown(screen.getByTestId('inside'));
    expect(onOutside).not.toHaveBeenCalled();

    fireEvent.mouseDown(screen.getByTestId('outside'));
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it('ignores clicks when inactive', () => {
    const onOutside = vi.fn();
    render(<TestComponent active={false} onOutside={onOutside} />);

    fireEvent.mouseDown(screen.getByTestId('outside'));
    expect(onOutside).not.toHaveBeenCalled();
  });
});
