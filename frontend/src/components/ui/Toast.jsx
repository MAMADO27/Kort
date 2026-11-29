import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { X } from "lucide-react";
import styles from "./Toast.module.css";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismissToast = useCallback((id) => {
    setToasts((current) => current.map((toast) =>
      toast.id === id ? { ...toast, exiting: true } : toast,
    ));
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 100);
  }, []);
  const showToast = useCallback((message, tone = "success") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((current) => [...current, { id, message, tone, exiting: false }]);
    window.setTimeout(() => dismissToast(id), 4200);
  }, [dismissToast]);
  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className={styles.viewport} aria-live="polite" aria-relevant="additions">
        {toasts.map((toast) => (
          <div className={`${styles.toast} ${styles[toast.tone]} ${toast.exiting ? styles.exiting : ""}`} key={toast.id} role="status">
            <span>{toast.message}</span>
            <button type="button" aria-label="Dismiss notification" onClick={() => dismissToast(toast.id)}>
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within ToastProvider");
  return context;
}
