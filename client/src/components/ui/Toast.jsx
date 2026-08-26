import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import * as ToastPrimitive from '@radix-ui/react-toast';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { cn } from '../../lib/cn';

const ToastContext = createContext(null);

const ICONS = {
  success: <CheckCircle2 className="h-4 w-4 text-teal-500" />,
  error: <XCircle className="h-4 w-4 text-coral-500" />,
  info: <Info className="h-4 w-4 text-ink-400" />,
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const toast = useCallback((message, { variant = 'info', description } = {}) => {
    setToasts((current) => [
      ...current,
      { id: crypto.randomUUID(), message, description, variant },
    ]);
  }, []);

  const value = useMemo(
    () => ({
      toast,
      success: (message, options) => toast(message, { ...options, variant: 'success' }),
      error: (message, options) => toast(message, { ...options, variant: 'error' }),
    }),
    [toast],
  );

  return (
    <ToastContext.Provider value={value}>
      <ToastPrimitive.Provider swipeDirection="right" duration={5000}>
        {children}

        {toasts.map(({ id, message, description, variant }) => (
          <ToastPrimitive.Root
            key={id}
            onOpenChange={(open) => !open && dismiss(id)}
            className={cn(
              'toast-in flex w-80 items-start gap-3 rounded-lg border border-ink-100 bg-white p-3.5 shadow-lift',
              'data-[swipe=end]:translate-x-full data-[swipe=end]:opacity-0',
            )}
          >
            <span className="mt-0.5 shrink-0">{ICONS[variant]}</span>
            <div className="min-w-0 flex-1">
              <ToastPrimitive.Title className="text-sm font-medium text-ink-900">
                {message}
              </ToastPrimitive.Title>
              {description && (
                <ToastPrimitive.Description className="mt-0.5 text-xs text-ink-500">
                  {description}
                </ToastPrimitive.Description>
              )}
            </div>
          </ToastPrimitive.Root>
        ))}

        <ToastPrimitive.Viewport className="fixed right-4 bottom-4 z-[60] flex flex-col gap-2 outline-none" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside a ToastProvider');
  return context;
}
