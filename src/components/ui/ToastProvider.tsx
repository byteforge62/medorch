'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { CheckCircle, Warning, X, Info } from '@phosphor-icons/react';

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

export type Toast = {
  id: string;
  variant: ToastVariant;
  title?: string;
  message: string;
  duration?: number;
};

type ToastApi = {
  notify: (toast: Omit<Toast, 'id'>) => string;
  success: (message: string, title?: string) => string;
  error: (message: string, title?: string) => string;
  info: (message: string, title?: string) => string;
  warning: (message: string, title?: string) => string;
  dismiss: (id: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

const DEFAULT_DURATION: Record<ToastVariant, number> = {
  success: 5000,
  info: 5000,
  warning: 6000,
  error: 8000,
};

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // Fallback no-op so components outside the provider don't crash.
    return {
      notify: () => '',
      success: () => '',
      error: () => '',
      info: () => '',
      warning: () => '',
      dismiss: () => {},
    };
  }
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const notify = useCallback(
    (toast: Omit<Toast, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const duration = toast.duration ?? DEFAULT_DURATION[toast.variant];
      setToasts((prev) => [...prev, { ...toast, id }]);
      if (duration > 0) {
        const timer = setTimeout(() => dismiss(id), duration);
        timers.current.set(id, timer);
      }
      return id;
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      notify,
      success: (message, title) =>
        notify({ variant: 'success', message, title }),
      error: (message, title) => notify({ variant: 'error', message, title }),
      info: (message, title) => notify({ variant: 'info', message, title }),
      warning: (message, title) =>
        notify({ variant: 'warning', message, title }),
      dismiss,
    }),
    [dismiss, notify],
  );

  useEffect(() => {
    return () => {
      timers.current.forEach((t) => clearTimeout(t));
      timers.current.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 bottom-4 z-[100] flex w-full max-w-sm flex-col gap-2 sm:right-6 sm:bottom-6"
      >
        {toasts.map((toast) => {
          const isError = toast.variant === 'error';
          const Icon =
            toast.variant === 'success'
              ? CheckCircle
              : toast.variant === 'error'
                ? Warning
                : toast.variant === 'warning'
                  ? Warning
                  : Info;
          const tone =
            toast.variant === 'success'
              ? 'border-success/30 bg-success-soft text-success'
              : toast.variant === 'error'
                ? 'border-danger-border bg-danger-soft text-danger'
                : toast.variant === 'warning'
                  ? 'border-warning/30 bg-warning-soft text-warning'
                  : 'border-info/30 bg-info-soft text-info';
          return (
            <div
              key={toast.id}
              role={isError ? 'alert' : 'status'}
              aria-live={isError ? 'assertive' : 'polite'}
              className={`pointer-events-auto flex items-start gap-2 rounded-[var(--radius-control)] border px-3.5 py-3 text-[12.5px] shadow-lg ${tone}`}
            >
              <Icon size={16} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                {toast.title ? (
                  <p className="font-semibold leading-snug">{toast.title}</p>
                ) : null}
                <p className="leading-snug">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="shrink-0 rounded p-0.5 opacity-70 transition-opacity hover:opacity-100"
              >
                <X size={14} weight="bold" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
