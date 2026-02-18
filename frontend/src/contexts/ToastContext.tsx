import React, { createContext, useCallback, useState } from 'react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  text: string;
  type: ToastType;
}

interface ToastContextValue {
  toasts: ToastMessage[];
  show: (text: string, type?: ToastType) => void;
  success: (text: string) => void;
  error: (text: string) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

let id = 0;
const AUTO_DISMISS_MS = 3500;

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const remove = useCallback((idToRemove: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== idToRemove));
  }, []);

  const show = useCallback(
    (text: string, type: ToastType = 'info') => {
      const toastId = ++id;
      setToasts((prev) => [...prev, { id: toastId, text, type }]);
      setTimeout(() => remove(toastId), AUTO_DISMISS_MS);
    },
    [remove]
  );

  const success = useCallback((text: string) => show(text, 'success'), [show]);
  const error = useCallback((text: string) => show(text, 'error'), [show]);

  return (
    <ToastContext.Provider value={{ toasts, show, success, error }}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={remove} />
    </ToastContext.Provider>
  );
};

const ToastContainer: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}> = ({ toasts }) => {
  if (toasts.length === 0) return null;
  return (
    <div
      className="fixed top-6 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-3 max-w-lg w-full px-4"
      role="region"
      aria-label="Notifications"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`rounded-xl px-6 py-4 shadow-xl text-base font-medium text-white ${
            t.type === 'success'
              ? 'bg-green-600'
              : t.type === 'error'
              ? 'bg-red-600'
              : 'bg-gray-800'
          }`}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
};

export const useToast = (): ToastContextValue => {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
