import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, RefreshCw, X } from 'lucide-react';

const ToastContext = createContext({
  pushToast: () => {},
  dismissToast: () => {},
});

const ICONS = {
  success: { Icon: CheckCircle2, cls: 'text-status-success border-status-success/40 bg-bg-card' },
  warning: { Icon: AlertTriangle, cls: 'text-status-warning border-status-warning/40 bg-bg-card' },
  error: { Icon: XCircle, cls: 'text-status-error border-status-error/40 bg-bg-card' },
  failover: { Icon: RefreshCw, cls: 'text-brand-secondary border-brand-primary/50 bg-bg-card' },
  info: { Icon: Info, cls: 'text-brand-accent border-border-subtle bg-bg-card' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    ({ title, message, type = 'info', duration = 5000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-4), { id, title, message, type }]);
      if (duration > 0) {
        setTimeout(() => dismissToast(id), duration);
      }
      return id;
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ pushToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      >
        {toasts.map((toast) => {
          const cfg = ICONS[toast.type] || ICONS.info;
          const Icon = cfg.Icon;
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-2xl ${cfg.cls}`}
            >
              <Icon className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="min-w-0 flex-1">
                {toast.title && <p className="text-sm font-semibold text-txt-main">{toast.title}</p>}
                {toast.message && <p className="mt-0.5 text-xs text-txt-secondary">{toast.message}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded-lg p-1 text-txt-secondary hover:bg-bg-elevated hover:text-txt-main"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
