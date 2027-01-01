import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, AlertCircle, Info, RotateCcw, X } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';
import { MOTION_TIMING } from '../utils/motion';

const ToastContext = createContext({ showToast: () => {} });

const ToastItem = ({ toast, onDismiss }) => {
  const elRef = useRef(null);
  const swipeRef = useRef({ active: false, startX: 0, dx: 0, pointerId: null });

  const icon =
    toast.type === 'success' ? (
      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
    ) : toast.type === 'error' || toast.type === 'danger' ? (
      <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
    ) : (
      <Info className="w-4 h-4 text-blue-500 shrink-0" />
    );

  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return;
    swipeRef.current = { active: true, startX: e.clientX, dx: 0, pointerId: e.pointerId };
    if (elRef.current) elRef.current.style.transition = 'none';
  };

  const handlePointerMove = (e) => {
    const s = swipeRef.current;
    if (!s.active || e.pointerId !== s.pointerId) return;
    s.dx = e.clientX - s.startX;
    if (elRef.current) {
      elRef.current.style.transform = `translate3d(${s.dx.toFixed(1)}px, 0, 0)`;
      elRef.current.style.opacity = String(Math.max(0.25, 1 - Math.abs(s.dx) / 160));
    }
  };

  const handlePointerEnd = (e) => {
    const s = swipeRef.current;
    if (!s.active || e.pointerId !== s.pointerId) return;
    s.active = false;
    if (Math.abs(s.dx) > 72) {
      onDismiss(toast.id);
      return;
    }
    if (elRef.current) {
      elRef.current.style.transition = 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease';
      elRef.current.style.transform = 'translate3d(0, 0, 0)';
      elRef.current.style.opacity = '1';
    }
  };

  return (
    <div
      ref={elRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      style={{
        touchAction: 'pan-y',
        opacity: toast.exiting ? 0 : undefined,
        transform: toast.exiting ? 'translate3d(0, 12px, 0) scale(0.95)' : undefined,
        transition: toast.exiting ? 'opacity 180ms ease, transform 180ms ease' : undefined,
        pointerEvents: toast.exiting ? 'none' : 'auto'
      }}
      className="anim-toast-in lg-elevated rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 overflow-hidden relative select-none"
    >
      {icon}
      <span className="text-xs font-bold text-ink flex-1 leading-snug">
        {toast.message}
      </span>

      {toast.actionLabel && toast.onAction && (
        <button
          type="button"
          onClick={() => {
            triggerHaptic('medium');
            toast.onAction();
            onDismiss(toast.id);
          }}
          className="px-2.5 py-1 rounded-xl bg-blue-600 text-white text-[11px] font-extrabold flex items-center gap-1 press-btn shrink-0 shadow-sm"
        >
          <RotateCcw className="w-3 h-3" />
          <span>{toast.actionLabel}</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss"
        className="text-ink-muted hover:text-ink p-0.5 shrink-0 press-btn"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      {/* Auto-dismiss progress line */}
      <div
        className="absolute bottom-0 left-0 right-0 h-[2px] origin-left bg-gradient-to-r from-blue-500 to-indigo-500 opacity-55"
        style={{
          animation: `lg-toast-progress ${toast.duration}ms linear forwards`
        }}
      />
    </div>
  );
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef({});
  const exitTimersRef = useRef({});

  useEffect(() => {
    return () => {
      Object.values(timersRef.current).forEach((id) => clearTimeout(id));
      Object.values(exitTimersRef.current).forEach((id) => clearTimeout(id));
      timersRef.current = {};
      exitTimersRef.current = {};
    };
  }, []);

  const dismissToast = useCallback((id) => {
    if (timersRef.current[id]) {
      clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
    setToasts((prev) => prev.map((item) => (item.id === id ? { ...item, exiting: true } : item)));
    if (!exitTimersRef.current[id]) {
      exitTimersRef.current[id] = setTimeout(() => {
        delete exitTimersRef.current[id];
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, MOTION_TIMING.toastExitMs);
    }
  }, []);

  const showToast = useCallback(
    ({ message, type = 'info', actionLabel, onAction, duration = 3400 }) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [
        ...prev.slice(-2),
        { id, message, type, actionLabel, onAction, duration, exiting: false }
      ]);
      timersRef.current[id] = setTimeout(() => {
        dismissToast(id);
      }, duration);
      return id;
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      {createPortal(
        <div
          className="fixed left-1/2 -translate-x-1/2 z-[100000] w-[92%] max-w-sm flex flex-col gap-2 pointer-events-none"
          style={{ bottom: 'calc(5.6rem + env(safe-area-inset-bottom))' }}
        >
          {toasts.map((toast) => (
            <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
          ))}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
