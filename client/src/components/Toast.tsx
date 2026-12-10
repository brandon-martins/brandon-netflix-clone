import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';

type Kind = 'info' | 'error';
interface ToastItem {
  id: number;
  message: string;
  kind: Kind;
}

// The Popover API puts an element in the browser's top layer, above even a modal <dialog>.
// Without it, a toast shown while a dialog is open (for example "Your list is full") would be
// hidden behind the dialog.
const supportsPopover = typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype;

const ToastContext = createContext<(message: string, kind?: Kind) => void>(() => {});

/** Returns the function that shows a short message at the bottom of the screen. */
export const useToast = () => useContext(ToastContext);

/** Provides `useToast` to the app and renders the messages in a live region. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const regionRef = useRef<HTMLDivElement>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const toast = useCallback((message: string, kind: Kind = 'info') => {
    const id = nextId.current++;
    setToasts((all) => [...all.slice(-2), { id, message, kind }]);
    const timer = setTimeout(() => {
      setToasts((all) => all.filter((t) => t.id !== id));
      timers.current.delete(timer);
    }, 4500);
    timers.current.add(timer);
  }, []);

  useEffect(() => {
    const active = timers.current;
    return () => active.forEach(clearTimeout);
  }, []);

  // Keep the region open, and raise it above anything that has entered the top layer since.
  useEffect(() => {
    const region = regionRef.current;
    if (!supportsPopover || !region) return;
    try {
      if (region.matches(':popover-open')) region.hidePopover();
      region.showPopover();
    } catch {
      // Not attached yet, or the browser refused: toasts simply stay in the normal page.
    }
  }, [toasts]);

  const value = useMemo(() => toast, [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        ref={regionRef}
        {...(supportsPopover ? { popover: 'manual' as const } : {})}
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 top-auto z-50 m-0 flex h-auto w-full flex-col items-center gap-2 overflow-visible border-0 bg-transparent p-0 px-4"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.kind === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto max-w-lg rounded px-4 py-2 text-sm shadow-xl ${
              t.kind === 'error'
                ? 'border border-white/20 bg-accent text-white'
                : 'border border-white/20 bg-surface-raised text-ink'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
