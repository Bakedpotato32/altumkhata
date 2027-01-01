import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, Check, X } from 'lucide-react';
import { GlassSheet } from './GlassSheet';
import { triggerHaptic } from '../utils/haptics';
import { useLanguage } from '../context/LanguageContext';

/**
 * Custom iOS Liquid Glass Select Picker — replaces ugly native <select> dropdowns.
 * Opens a smooth draggable frosted bottom sheet with large touch targets,
 * icons, subtitles, and checkmarks.
 */
export const GlassSelect = ({
  value,
  onChange,
  options = [],
  label,
  title,
  placeholder,
  triggerClassName = '',
  size = 'md',
  showValueOnly = false
}) => {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);

  const selected = options.find((opt) => opt.value === value);
  const SelectedIcon = selected?.icon;

  return (
    <>
      <motion.button
        type="button"
        whileTap={{ scale: 0.96 }}
        onClick={() => {
          triggerHaptic('selection');
          setOpen(true);
        }}
        className={`lg-pill rounded-2xl flex items-center justify-between gap-2 text-left transition-all ${
          size === 'sm' ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2.5 text-xs'
        } ${triggerClassName}`}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          {SelectedIcon && <SelectedIcon className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
          <span className={`font-bold truncate ${selected ? 'text-ink' : 'text-ink-muted'}`}>
            {selected?.label || placeholder || label || t.selectDate}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-ink-muted shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </motion.button>

      <GlassSheet isOpen={open} onClose={() => setOpen(false)} maxWidth="max-w-sm" zIndex={99992}>
        <div className="p-4 pt-2">
          <div className="flex items-center justify-between pb-3 mb-2 border-b border-glass">
            <h3 className="font-extrabold text-sm text-ink">
              {title || label || placeholder}
            </h3>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink-secondary active:scale-90 transition-transform"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5 max-h-[55dvh] overflow-y-auto no-scrollbar pb-1">
            {options.map((opt) => {
              const isSelected = opt.value === value;
              const Icon = opt.icon;
              return (
                <motion.button
                  key={opt.value}
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    triggerHaptic('selection');
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full px-3.5 py-3 rounded-2xl flex items-center justify-between gap-3 text-left transition-all ${
                    isSelected
                      ? 'bg-gradient-to-r from-blue-600/15 to-indigo-600/15 border border-blue-500/35'
                      : 'lg-input hover:border-blue-400/40'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {Icon && (
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-500/10 text-ink-secondary'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-extrabold truncate ${
                          isSelected ? 'text-blue-600' : 'text-ink'
                        }`}
                      >
                        {opt.label}
                      </div>
                      {!showValueOnly && opt.subtitle && (
                        <div className="text-[11px] text-ink-muted truncate mt-0.5">
                          {opt.subtitle}
                        </div>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>
      </GlassSheet>
    </>
  );
};
