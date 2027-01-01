import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, RotateCcw, X } from 'lucide-react';
import { springs } from '../utils/motion';
import { triggerHaptic } from '../utils/haptics';

const ToastContext = createContext({ showToast: () => {} });

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef({});

  const dismissToast = useCallback((id) => {
    if (timersRef.current[id]) {
      clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({ message, type = 'info', actionLabel, onAction, duration = 3400 }) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, type, actionLabel, onAction, duration }]);
      timersRef.current[id] = setTimeout(() => {
        dismissToast(id);
      }, duration);
      return id;
    },
    [dismissToast]
  );

  const iconFor = (type) => {
    if (type === 'success') return <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />;
    if (type === 'error' || type === 'danger') return <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />;
    return <Info className="w-4 h-4 text-blue-500 shrink-0" />;
  };

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      {createPortal(
        <div
          className="fixed left-1/2 -translate-x-1/2 z-[100000] w-[92%] max-w-sm flex flex-col gap-2 pointer-events-none"
          style={{ bottom: 'calc(5.6rem + env(safe-area-inset-bottom))' }}
        >
          <AnimatePresence>
            {toasts.map((toast) => (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.94 }}
                transition={springs.pop}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.4}
                onDragEnd={(_, info) => {
                  if (Math.abs(info.offset.x) > 80) dismissToast(toast.id);
                }}
                className="pointer-events-auto lg-elevated rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 overflow-hidden relative"
              >
                {iconFor(toast.type)}
                <span className="text-xs font-bold text-ink flex-1 leading-snug">
                  {toast.message}
                </span>

                {toast.actionLabel && toast.onAction && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      toast.onAction();
                      dismissToast(toast.id);
                    }}
                    className="px-2.5 py-1 rounded-xl bg-blue-600 text-white text-[11px] font-extrabold flex items-center gap-1 active:scale-95 transition-transform shrink-0 shadow-sm"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{toast.actionLabel}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="text-ink-muted hover:text-ink p-0.5 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>

                {/* Auto-dismiss progress line */}
                <motion.div
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: toast.duration / 1000, ease: 'linear' }}
                  className="absolute bottom-0 left-0 right-0 h-[2px] origin-left bg-gradient-to-r from-blue-500 to-indigo-500 opacity-50"
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
