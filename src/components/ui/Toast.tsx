import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { clsx } from 'clsx';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

type ToastListener = (toasts: Toast[]) => void;

// Global toast store (simple pub/sub)
let toasts: Toast[] = [];
const listeners: Set<ToastListener> = new Set();

function notify() {
  listeners.forEach(l => l([...toasts]));
}

export const toast = {
  success: (title: string, message?: string) => addToast({ type: 'success', title, message }),
  error: (title: string, message?: string) => addToast({ type: 'error', title, message }),
  warning: (title: string, message?: string) => addToast({ type: 'warning', title, message }),
  info: (title: string, message?: string) => addToast({ type: 'info', title, message }),
};

function addToast(t: Omit<Toast, 'id'>) {
  const id = Math.random().toString(36).slice(2);
  toasts = [...toasts, { ...t, id, duration: t.duration ?? 4000 }];
  notify();
}

export function removeToast(id: string) {
  toasts = toasts.filter(t => t.id !== id);
  notify();
}

function useToasts() {
  const [state, setState] = useState<Toast[]>([]);
  useEffect(() => {
    listeners.add(setState);
    return () => { listeners.delete(setState); };
  }, []);
  return state;
}

const icons: Record<ToastType, React.ElementType> = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const styles: Record<ToastType, string> = {
  success: 'border-emerald-500/30 bg-emerald-500/10',
  error: 'border-red-500/30 bg-red-500/10',
  warning: 'border-amber-500/30 bg-amber-500/10',
  info: 'border-blue-500/30 bg-blue-500/10',
};

const iconStyles: Record<ToastType, string> = {
  success: 'text-emerald-400',
  error: 'text-red-400',
  warning: 'text-amber-400',
  info: 'text-blue-400',
};

function ToastItem({ t }: { t: Toast }) {
  const Icon = icons[t.type];

  useEffect(() => {
    const timer = setTimeout(() => removeToast(t.id), t.duration ?? 4000);
    return () => clearTimeout(timer);
  }, [t.id, t.duration]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 40, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className={clsx(
        'flex items-start gap-3 p-3.5 rounded-xl border backdrop-blur-sm max-w-xs w-full',
        'bg-[#0e1015]/90',
        styles[t.type]
      )}
    >
      <Icon className={clsx('w-4 h-4 mt-0.5 flex-shrink-0', iconStyles[t.type])} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-100">{t.title}</p>
        {t.message && <p className="text-xs text-slate-400 mt-0.5">{t.message}</p>}
      </div>
      <button
        onClick={() => removeToast(t.id)}
        className="p-0.5 rounded text-slate-600 hover:text-slate-400 transition-colors flex-shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </motion.div>
  );
}

export function ToastContainer() {
  const toasts = useToasts();
  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 items-end pointer-events-none">
      <AnimatePresence mode="popLayout">
        {toasts.map(t => (
          <div key={t.id} className="pointer-events-auto">
            <ToastItem t={t} />
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}
