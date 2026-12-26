import type { RefObject } from 'react';
import { useEffect, useRef } from 'react';

// The last opened layer owns the key until it closes.
const escapeHandlers: Array<() => void> = [];
const focusTraps: HTMLElement[] = [];

function handleEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing && !event.repeat) {
    escapeHandlers.at(-1)?.();
  }
}

export function useEscapeKey(active: boolean, onEscape: () => void) {
  const handlerRef = useRef(onEscape);
  useEffect(() => {
    handlerRef.current = onEscape;
  });

  useEffect(() => {
    if (!active) return;
    const handler = () => handlerRef.current();
    escapeHandlers.push(handler);
    window.addEventListener('keydown', handleEscape);
    return () => {
      escapeHandlers.splice(escapeHandlers.indexOf(handler), 1);
      if (!escapeHandlers.length) window.removeEventListener('keydown', handleEscape);
    };
  }, [active]);
}

const FOCUSABLE_SELECTOR =
  'a[href], button, textarea, input, select, [tabindex]';

function getTabStops(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (item) => item.tabIndex >= 0 && !item.matches(':disabled, input[type="hidden"]') &&
      !item.closest('[hidden], [inert]')
  );
}

export function useFocusTrap<T extends HTMLElement>(
  active: boolean,
  containerRef: RefObject<T | null>
) {
  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;
    const previous = document.activeElement;
    focusTraps.push(container);
    const controls = getTabStops(container);
    const initial = controls.find((item) => item.hasAttribute('data-initial-focus'));
    (initial ?? controls[0])?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || event.defaultPrevented || focusTraps.at(-1) !== container) return;
      const focusable = getTabStops(container);
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = document.activeElement;

      if (!container.contains(activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey && activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      const wasTop = focusTraps.at(-1) === container;
      focusTraps.splice(focusTraps.indexOf(container), 1);
      if (wasTop && previous instanceof HTMLElement && previous.isConnected) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [active, containerRef]);
}

export function useClickOutside<T extends HTMLElement>(
  active: boolean,
  ref: RefObject<T | null>,
  onOutside: () => void
) {
  const handlerRef = useRef(onOutside);
  useEffect(() => {
    handlerRef.current = onOutside;
  });

  useEffect(() => {
    if (!active) return;
    const handler = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        handlerRef.current();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [active, ref]);
}
