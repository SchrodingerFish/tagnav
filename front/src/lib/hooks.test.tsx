import { fireEvent, render, renderHook, screen } from '@testing-library/react';
import { useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useClickOutside, useEscapeKey, useFocusTrap } from './hooks';

describe('useEscapeKey', () => {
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
        <button>First</button>
        <button>Last</button>
      </div>
    );
  }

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
    render(<TrapComponent />);
    const first = screen.getByRole('button', { name: 'First' });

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
