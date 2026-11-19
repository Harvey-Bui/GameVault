// Global success / error notifications: const toast = useToast(); toast.success('Saved');
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);
let nextId = 1;

const STYLES = {
  success: { icon: CheckCircle2, ring: 'border-emerald-500/40', color: 'text-emerald-400' },
  error: { icon: AlertTriangle, ring: 'border-rose-500/40', color: 'text-rose-400' },
  info: { icon: Info, ring: 'border-electric/40', color: 'text-electric-light' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback((type, message) => {
    const id = nextId++;
    setToasts((t) => [...t.slice(-3), { id, type, message }]);
    setTimeout(() => dismiss(id), type === 'error' ? 6000 : 3500);
  }, [dismiss]);

  const api = useMemo(() => ({
    success: (m) => push('success', m),
    error: (m) => push('error', m),
    info: (m) => push('info', m),
  }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6"
           aria-live="polite">
        {toasts.map(({ id, type, message }) => {
          const { icon: Icon, ring, color } = STYLES[type];
          return (
            <div key={id} role="status"
                 className={`pointer-events-auto flex w-full max-w-sm animate-slide-up items-start gap-3 rounded-xl border ${ring} bg-vault-900/95 p-3.5 shadow-2xl shadow-black/50 backdrop-blur`}>
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${color}`} />
              <p className="flex-1 text-sm text-slate-200">{message}</p>
              <button onClick={() => dismiss(id)} className="text-slate-500 hover:text-white" aria-label="Dismiss">
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
