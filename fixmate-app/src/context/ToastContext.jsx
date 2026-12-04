import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const baseToast = useCallback((msg, type = '', duration = 3000) => {
    const id = Date.now() + Math.random();
    setToasts(ts => [...ts, { id, msg, type }]);
    setTimeout(() => setToasts(ts => ts.filter(t => t.id !== id)), duration);
  }, []);

  const toast = useMemo(
    () =>
      Object.assign((msg, type, d) => baseToast(msg, type, d), {
        ok: (msg, d) => baseToast(msg, 'ok', d),
        success: (msg, d) => baseToast(msg, 'ok', d),
        err: (msg, d) => baseToast(msg, 'err', d),
        error: (msg, d) => baseToast(msg, 'err', d),
        warn: (msg, d) => baseToast(msg, 'warn', d),
        info: (msg, d) => baseToast(msg, '', d),
      }),
    [baseToast]
  );

  const ICONS = {
    ok: CheckCircle2,
    err: AlertCircle,
    warn: AlertTriangle,
    '': Info,
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-container">
        {toasts.map(t => {
          const Icon = ICONS[t.type] || Info;
          return (
            <div key={t.id} className={`toast ${t.type}`}>
              <Icon size={18} style={{ flexShrink: 0 }} />
              <span>{t.msg}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
