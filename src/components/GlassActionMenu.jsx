import React from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { GlassSheet } from './GlassSheet';
import { triggerHaptic } from '../utils/haptics';

/**
 * Custom iOS Liquid Glass Action Menu sheet for contextual choices
 * (Edit, Call, WhatsApp, Share, Delete, etc.).
 */
export const GlassActionMenu = ({
  isOpen,
  onClose,
  title,
  subtitle,
  actions = []
}) => {
  return (
    <GlassSheet isOpen={isOpen} onClose={onClose} maxWidth="max-w-sm" zIndex={99994}>
      <div className="p-4 pt-2">
        {(title || subtitle) && (
          <div className="flex items-start justify-between gap-2 pb-3 mb-2 border-b border-glass">
            <div className="min-w-0">
              {title && <h3 className="font-extrabold text-sm text-ink truncate">{title}</h3>}
              {subtitle && <p className="text-[11px] text-ink-muted truncate mt-0.5">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink-secondary shrink-0 active:scale-90 transition-transform"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="space-y-1.5">
          {actions.map((action, idx) => {
            const Icon = action.icon;
            const isDanger = action.variant === 'danger';
            const isSuccess = action.variant === 'success';
            return (
              <motion.button
                key={action.id || idx}
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  triggerHaptic(isDanger ? 'heavy' : 'selection');
                  onClose();
                  action.onClick?.();
                }}
                className={`w-full px-3.5 py-3 rounded-2xl flex items-center gap-3 text-left transition-all border ${
                  isDanger
                    ? 'bg-rose-500/10 border-rose-500/20 text-rose-600'
                    : isSuccess
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600'
                    : 'lg-input text-ink'
                }`}
              >
                {Icon && (
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isDanger
                        ? 'bg-rose-500/15 text-rose-600'
                        : isSuccess
                        ? 'bg-emerald-500/15 text-emerald-600'
                        : 'bg-blue-500/12 text-blue-600'
                    }`}
                  >
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-extrabold truncate">{action.label}</div>
                  {action.description && (
                    <div className="text-[11px] opacity-75 truncate mt-0.5">{action.description}</div>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </GlassSheet>
  );
};
