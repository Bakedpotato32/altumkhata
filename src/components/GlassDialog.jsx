import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { backdropTransition, dialogTransition } from '../utils/motion';
import { triggerHaptic } from '../utils/haptics';
import { useLanguage } from '../context/LanguageContext';

export const GlassDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
  cancelText,
  type = 'info' // 'info' | 'danger' | 'success'
}) => {
  const { t } = useLanguage();

  const iconConfig = {
    danger: {
      bg: 'bg-rose-500/15 text-rose-500 border-rose-500/20',
      btn: 'bg-gradient-to-r from-rose-500 to-red-600 shadow-rose-500/30',
      Icon: AlertTriangle
    },
    success: {
      bg: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/20',
      btn: 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/30',
      Icon: CheckCircle2
    },
    info: {
      bg: 'bg-blue-500/15 text-blue-500 border-blue-500/20',
      btn: 'bg-gradient-to-r from-blue-600 to-indigo-600 shadow-blue-500/30',
      Icon: Info
    }
  }[type] || {
    bg: 'bg-blue-500/15 text-blue-500 border-blue-500/20',
    btn: 'bg-gradient-to-r from-blue-600 to-indigo-600 shadow-blue-500/30',
    Icon: Info
  };

  const { Icon } = iconConfig;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
          <motion.div
            key="dialog-backdrop"
            {...backdropTransition}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm"
          />

          <motion.div
            key="dialog-card"
            {...dialogTransition}
            className="relative w-full max-w-sm lg-sheet rounded-3xl p-5 text-center"
          >
            <div className={`w-14 h-14 rounded-2xl ${iconConfig.bg} border flex items-center justify-center mx-auto mb-3`}>
              <Icon className="w-7 h-7" />
            </div>

            <h3 className="text-base font-extrabold text-ink leading-tight">
              {title}
            </h3>

            <p className="text-xs text-ink-muted mt-1.5 leading-relaxed font-medium">
              {message}
            </p>

            <div className="flex gap-2.5 mt-5">
              {onConfirm && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onClose();
                  }}
                  className="flex-1 py-2.5 rounded-xl lg-pill text-ink-secondary font-bold text-xs active:scale-95 transition-transform"
                >
                  {cancelText || t.cancel}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  triggerHaptic(type === 'danger' ? 'heavy' : 'success');
                  if (onConfirm) onConfirm();
                  else onClose();
                }}
                className={`flex-1 py-2.5 rounded-xl text-white font-extrabold text-xs shadow-lg active:scale-95 transition-transform ${iconConfig.btn}`}
              >
                {confirmText || t.ok}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
