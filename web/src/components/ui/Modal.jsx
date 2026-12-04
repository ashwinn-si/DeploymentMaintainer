import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';

const SIZES = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-lg',
  xl: 'sm:max-w-2xl',
};

const FOCUSABLE =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
  );
  useEffect(() => {
    const mql = window.matchMedia('(max-width: 639px)');
    const handler = (e) => setIsMobile(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);
  return isMobile;
}

export function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  const sheetRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const isMobile = useIsMobile();
  const reduce = useReducedMotion();

  // Depends on `open` only: re-running on every onClose identity change would steal focus from inputs while typing.
  useEffect(() => {
    if (!open) return undefined;
    const previouslyFocused = document.activeElement;
    const getFocusable = () =>
      Array.from(sheetRef.current?.querySelectorAll(FOCUSABLE) ?? []).filter(
        (el) => !el.disabled && el.offsetParent !== null
      );
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onCloseRef.current?.();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = getFocusable();
      if (items.length === 0) {
        e.preventDefault();
        sheetRef.current?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!sheetRef.current?.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && (active === first || active === sheetRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    (getFocusable()[0] ?? sheetRef.current)?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      if (previouslyFocused instanceof HTMLElement && document.contains(previouslyFocused)) {
        previouslyFocused.focus();
      }
    };
  }, [open]);

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[9999] flex items-end justify-center sm:items-center">
          <motion.div
            className="absolute inset-0 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.15 }}
            onClick={onClose}
          />
          <motion.div
            ref={sheetRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            drag={isMobile ? 'y' : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.4 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 400) onClose?.();
            }}
            initial={isMobile ? { y: '100%' } : { y: 4, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={isMobile ? { y: '100%' } : { y: 4, opacity: 0 }}
            transition={reduce ? { duration: 0 } : isMobile ? { type: 'spring', damping: 32, stiffness: 340 } : { duration: 0.15, ease: 'easeOut' }}
            className={[
              'relative flex w-full flex-col overflow-hidden',
              'max-h-[90dvh] sm:max-h-[85vh]',
              'rounded-t-xl sm:rounded-xl',
              'overlay outline-none',
              SIZES[size] ?? SIZES.md,
            ].join(' ')}
          >
            <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-border-strong sm:hidden" />

            {title ? (
              <div className="relative flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-4">
                <h2 className="text-base font-semibold tracking-tight text-fg">{title}</h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-muted-fg transition-colors duration-150 hover:bg-surface-subtle hover:text-fg"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : null}

            <div className="custom-scrollbar relative flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4 text-fg-secondary">
              {children}
            </div>

            {footer ? (
              <div
                className="relative flex shrink-0 flex-col-reverse gap-3 border-t border-border px-5 py-4 sm:flex-row sm:justify-end"
                style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
              >
                {footer}
              </div>
            ) : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
