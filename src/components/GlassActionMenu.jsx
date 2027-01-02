import React from 'react';
import { X } from 'lucide-react';
import { GlassSheet } from './GlassSheet';
import { triggerHaptic } from '../utils/haptics';

/**
 * Custom iOS Liquid Glass Action Menu sheet for contextual choices.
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
              className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink-secondary shrink-0 press-btn"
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
            const isCyan = action.variant === 'cyan';
            const isAmber = action.variant === 'amber';
            const isSunset = action.variant === 'sunset';
            const isViolet = action.variant === 'violet';
            return (
              <button
                key={action.id || idx}
                type="button"
                disabled={Boolean(action.disabled)}
                onClick={() => {
                  if (action.disabled) return;
                  triggerHaptic(isDanger ? 'heavy' : 'selection');
                  onClose();
                  action.onClick?.();
                }}
                className={`w-full px-3.5 py-3 rounded-[18px] flex items-center gap-3 text-left press-card border disabled:opacity-45 ${
                  isDanger
                    ? 'bg-rose-500/12 border-rose-500/24 text-rose-600 dark:text-rose-300'
                    : isSuccess
                    ? 'bg-emerald-500/12 border-emerald-500/24 text-emerald-700 dark:text-emerald-300'
                    : isCyan
                    ? 'bg-cyan-500/12 border-cyan-500/26 text-cyan-700 dark:text-cyan-300'
                    : isAmber
                    ? 'bg-amber-500/12 border-amber-500/26 text-amber-700 dark:text-amber-300'
                    : isSunset
                    ? 'bg-orange-500/12 border-rose-500/26 text-orange-700 dark:text-orange-200'
                    : isViolet
                    ? 'bg-violet-500/12 border-violet-500/24 text-violet-700 dark:text-violet-300'
                    : 'lg-input text-ink'
                }`}
              >
                {Icon && (
                  <div
                    className={`w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0 text-white ${
                      isDanger
                        ? 'lg-pill-rose'
                        : isSuccess
                        ? 'lg-pill-emerald'
                        : isCyan
                        ? 'lg-pill-cyan'
                        : isAmber
                        ? 'lg-pill-amber'
                        : isSunset
                        ? 'lg-pill-sunset'
                        : isViolet
                        ? 'lg-pill-violet'
                        : 'lg-pill-brand'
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
              </button>
            );
          })}
        </div>
      </div>
    </GlassSheet>
  );
};
