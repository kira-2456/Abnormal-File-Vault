import { useEffect, RefObject } from 'react';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface UseFocusTrapOptions {
  /** Ref to the element that contains focusable children */
  containerRef: RefObject<HTMLElement | null>;
  /** Optional ref to focus when the trap becomes active */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Called when Escape is pressed */
  onEscape?: () => void;
  /** When false, the trap does nothing (e.g. modal closed) */
  active?: boolean;
}

/**
 * Traps focus within a container and optionally handles Escape.
 * When active: focuses initialFocusRef, then on Tab/Shift+Tab wraps focus within container.
 */
export function useFocusTrap({
  containerRef,
  initialFocusRef,
  onEscape,
  active = true,
}: UseFocusTrapOptions): void {
  useEffect(() => {
    if (!active) return;

    initialFocusRef?.current?.focus();
  }, [active, initialFocusRef]);

  // Escape: listen on document so it works from anywhere (e.g. overlay focus or tests)
  useEffect(() => {
    if (!active || !onEscape) return;
    const onEscapeKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onEscape();
    };
    document.addEventListener('keydown', onEscapeKey);
    return () => document.removeEventListener('keydown', onEscapeKey);
  }, [active, onEscape]);

  // Tab + Escape: listen on the container (capture) so we get keys from inside the modal
  // even when the modal uses stopPropagation on keydown. Document listener alone would
  // never see Escape when focus is inside the modal.
  useEffect(() => {
    if (!active || !containerRef.current) return;

    const container = containerRef.current;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onEscape) {
        onEscape();
        return;
      }
      if (e.key !== 'Tab') return;
      const focusable = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    container.addEventListener('keydown', onKeyDown, true);
    return () => container.removeEventListener('keydown', onKeyDown, true);
  }, [active, containerRef, onEscape]);
}
