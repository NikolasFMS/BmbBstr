import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Info, X, Flame } from 'lucide-react';
import { subscribeToasts, ToastItem } from '../utils/toast';

export const ToastHost: React.FC = () => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    return subscribeToasts((toast) => {
      setToasts((prev) => [...prev.slice(-2), toast]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== toast.id));
      }, 4200);
    });
  }, []);

  const dismiss = (id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div
      className="fixed top-[calc(env(safe-area-inset-top)+3.75rem)] left-1/2 -translate-x-1/2 z-[120] w-[calc(100%-1.5rem)] max-w-md pointer-events-none flex flex-col gap-2"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const styleMap = {
            info: 'bg-slate-900/95 dark:bg-slate-800/95 text-white border-slate-700',
            success: 'bg-emerald-950/95 text-emerald-50 border-emerald-600/70',
            warning: 'bg-amber-950/95 text-amber-50 border-amber-500/70',
            danger: 'bg-rose-950/95 text-rose-50 border-rose-500/80',
          }[toast.variant];

          const Icon = {
            info: Info,
            success: CheckCircle2,
            warning: AlertTriangle,
            danger: Flame,
          }[toast.variant];

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className={`pointer-events-auto flex items-start gap-2.5 px-3.5 py-3 rounded-2xl border shadow-xl backdrop-blur-md text-xs sm:text-sm font-medium leading-snug ${styleMap}`}
            >
              <Icon className="w-4 h-4 shrink-0 mt-0.5 opacity-90" />
              <p className="flex-1 whitespace-pre-line">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="p-1 -mr-1 -mt-1 opacity-70 hover:opacity-100 rounded-lg"
                aria-label="Close notification"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
