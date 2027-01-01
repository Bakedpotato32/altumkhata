import React from 'react';
import { motion } from 'framer-motion';
import { springs } from '../utils/motion';
import { triggerHaptic } from '../utils/haptics';

/**
 * iOS Liquid Glass segmented control with shared-element morphing pill.
 */
export const GlassSegmentedControl = ({
  options,
  value,
  onChange,
  layoutId = 'glass-segment',
  size = 'md',
  className = ''
}) => {
  const paddingClass = size === 'sm' ? 'py-1.5 text-[11px]' : 'py-2 text-xs';

  return (
    <div className={`lg-pill rounded-2xl p-1 flex items-center gap-0.5 relative ${className}`}>
      {options.map((opt) => {
        const isActive = value === opt.value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => {
              if (value !== opt.value) {
                triggerHaptic('selection');
                onChange(opt.value);
              }
            }}
            className={`relative flex-1 px-2.5 ${paddingClass} rounded-xl font-extrabold transition-colors flex items-center justify-center gap-1.5 z-10 whitespace-nowrap ${
              isActive ? (opt.activeTextClass || 'text-white') : 'text-ink-secondary'
            }`}
          >
            {isActive && (
              <motion.div
                layoutId={layoutId}
                transition={springs.pill}
                className={`absolute inset-0 rounded-xl shadow-md -z-10 ${
                  opt.activeBgClass || 'bg-gradient-to-r from-blue-600 to-indigo-600 shadow-blue-500/25'
                }`}
              />
            )}
            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};
