import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, OctagonAlert, X } from 'lucide-react';
import { useTheme } from './ThemeContext';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const { isDark } = useTheme();

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (type, message) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => {
        removeToast(id);
      }, 4200);
    },
    [removeToast]
  );

  const toast = {
    success: (msg) => pushToast('success', msg),
    error: (msg) => pushToast('error', msg),
    alert: (msg) => pushToast('error', msg)
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}

      {/* Bottom-Right Notification Stack */}
      <div className="fixed bottom-5 right-5 z-[90] flex flex-col gap-3 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((item) => {
          const isSuccess = item.type === 'success';

          const cardStyle = isSuccess
            ? {
                backgroundColor: isDark ? '#022c22' : '#ecfdf5',
                borderColor: '#10b981',
                color: isDark ? '#d1fae5' : '#064e3b'
              }
            : {
                backgroundColor: isDark ? '#2a0000' : '#dc2626',
                borderColor: isDark ? '#ff0000' : '#991b1b',
                color: '#ffffff'
              };

          const badgeStyle = isSuccess
            ? {
                backgroundColor: '#10b981',
                color: '#ffffff'
              }
            : {
                backgroundColor: isDark
                  ? 'rgba(255, 0, 0, 0.25)'
                  : 'rgba(0, 0, 0, 0.22)',
                color: isDark ? '#ff4d4d' : '#ffffff'
              };

          return (
            <div
              key={item.id}
              role={isSuccess ? 'status' : 'alert'}
              style={cardStyle}
              className="pointer-events-auto animate-toast-in relative overflow-hidden flex items-start gap-3 px-4 py-3.5 rounded-2xl shadow-2xl border-2"
            >
              {/* Left accent stripe */}
              <span
                style={{
                  backgroundColor: isSuccess ? '#059669' : '#facc15'
                }}
                className="absolute left-0 top-0 bottom-0 w-1.5"
              />

              <div
                style={badgeStyle}
                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ml-1"
              >
                {isSuccess ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <OctagonAlert className="w-4 h-4" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p
                  style={{
                    color: isSuccess
                      ? isDark
                        ? '#6ee7b7'
                        : '#047857'
                      : isDark
                      ? '#ff6666'
                      : '#fef08a'
                  }}
                  className="text-[10px] font-black uppercase tracking-widest"
                >
                  {isSuccess ? 'SUCCESS' : 'ALERT'}
                </p>
                <p className="text-xs sm:text-sm font-bold leading-snug mt-0.5 break-words">
                  {item.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => removeToast(item.id)}
                className="p-1 rounded-lg opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}