import { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((message, type = 'success') => {
    const id = Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="fixed bottom-5 right-5 z-[200] flex flex-col gap-2.5" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`min-w-[220px] animate-fadeUp rounded-md border-l-4 bg-white px-[18px] py-3 text-[13px] font-medium text-ink shadow-2xl ${t.type === 'error' ? 'border-danger' : 'border-ok'}`}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
