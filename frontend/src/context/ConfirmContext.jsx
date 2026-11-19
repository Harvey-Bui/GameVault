// Promise-based confirmation dialog:
//   const confirm = useConfirm();
//   if (await confirm({ title: 'Delete?', message: '...', danger: true })) { ... }
import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import Modal from '../components/Modal';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [options, setOptions] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback((opts) => new Promise((resolve) => {
    resolver.current = resolve;
    setOptions({ confirmText: 'Confirm', cancelText: 'Cancel', ...opts });
  }), []);

  const close = (result) => {
    resolver.current?.(result);
    setOptions(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal open={!!options} onClose={() => close(false)} size="sm">
        {options && (
          <div className="p-6">
            <div className="flex items-start gap-4">
              <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${options.danger ? 'bg-rose-500/15 text-rose-400' : 'bg-electric/15 text-electric-light'}`}>
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">{options.title}</h3>
                {options.message && <p className="mt-1.5 text-sm text-slate-400">{options.message}</p>}
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button className="btn-secondary" onClick={() => close(false)}>{options.cancelText}</button>
              <button className={options.danger ? 'btn-danger' : 'btn-primary'} onClick={() => close(true)} autoFocus>
                {options.confirmText}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmContext);
