import React from 'react';
import { motion } from 'framer-motion';
import { springs } from '../utils/motion';
import { triggerHaptic } from '../utils/haptics';

/**
 * Custom iOS Liquid Glass spring toggle switch (replaces raw checkboxes).
 */
export const GlassToggle = ({ checked, onChange, label, description, icon: Icon }) => {
  const handleToggle = () => {
    triggerHaptic('selection');
    onChange(!checked);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={handleToggle}
      className="w-full py-2.5 px-3 rounded-2xl lg-input flex items-center justify-between gap-3 text-left active:scale-[0.99] transition-transform"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {Icon && (
          <div className="w-8 h-8 rounded-xl bg-blue-500/12 text-blue-600 flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <div className="min-w-0">
          <div className="text-xs font-extrabold text-ink truncate">{label}</div>
          {description && (
            <div className="text-[10px] text-ink-muted truncate mt-0.5">{description}</div>
          )}
        </div>
      </div>

      <div
        className={`relative w-12 h-7 rounded-full p-0.5 transition-colors duration-200 shrink-0 border ${
          checked
            ? 'bg-gradient-to-r from-blue-600 to-indigo-600 border-white/30 shadow-inner'
            : 'bg-slate-400/30 border-white/40'
        }`}
      >
        <motion.div
          animate={{ x: checked ? 20 : 0 }}
          transition={springs.snappy}
          className="w-6 h-6 rounded-full bg-white shadow-md"
        />
      </div>
    </button>
  );
};
