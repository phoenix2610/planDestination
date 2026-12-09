import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const Ctx = createContext(null);
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const dismiss = (id) => setList((l) => l.filter((t) => t.id !== id));
  const push = useCallback((message, type = 'success', ms = 3800) => {
    const id = Math.random().toString(36).slice(2);
    setList((l) => [...l.slice(-3), { id, message, type }]);
    setTimeout(() => dismiss(id), ms);
  }, []);
  const toast = { success: (m) => push(m, 'success'), error: (m) => push(m, 'error', 5000), info: (m, ms) => push(m, 'info', ms) };
  const Icon = { success: CheckCircle2, error: AlertCircle, info: Info };
  return (
    <Ctx.Provider value={toast}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {list.map((t) => {
          const I = Icon[t.type];
          return (
            <div key={t.id} className={`toast toast-${t.type}`}>
              <I size={18} />
              <span>{t.message}</span>
              <button onClick={() => dismiss(t.id)} aria-label="Dismiss"><X size={14} /></button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}
