'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export type ToastVariant = 'default' | 'success' | 'error';

export type ToastAction = { label: string; onClick: () => void };

export type ToastMessage = {
  id: string;
  message: string;
  variant: ToastVariant;
  action?: ToastAction;
};

type ToastContextValue = {
  toasts: ToastMessage[];
  show: (message: string, variant?: ToastVariant, action?: ToastAction) => void;
  dismiss: (id: string) => void;
};

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastMessage[]>([]);

  const dismiss = React.useCallback((id: string) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const show = React.useCallback((message: string, variant: ToastVariant = 'default', action?: ToastAction) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((t) => [...t, { id, message, variant, action }]);
    setTimeout(() => dismiss(id), action ? 8000 : 4000);
  }, [dismiss]);

  return (
    <ToastContext.Provider value={{ toasts, show, dismiss }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[100] pt-[env(safe-area-inset-top)] mx-auto flex max-w-lg flex-col gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.variant === 'error' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-auto flex w-full animate-toast-in items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium shadow-lift',
              t.variant === 'success' && 'border-success/30 bg-card text-foreground',
              t.variant === 'error' && 'border-destructive/40 bg-card text-destructive',
              t.variant === 'default' && 'border-hairline bg-card text-foreground',
            )}
          >
            <span className="min-w-0">{t.message}</span>
            {t.action && (
              <button
                type="button"
                className="-my-1 shrink-0 rounded-lg px-3 py-2 font-bold text-primary hover:bg-primary/10"
                onClick={() => {
                  t.action?.onClick();
                  dismiss(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
