import React from 'react';
import { triggerHaptic } from '../utils/haptics';

/**
 * iOS Liquid Glass segmented control with a pure GPU translate3d() sliding pill.
 * Zero Framer Motion layoutId projection lag and zero exit stalls inside sheets.
 */
export const GlassSegmentedControl = ({
  options = [],
  value,
  onChange,
  size = 'md',
  className = ''
}) => {
  const paddingClass = size === 'sm' ? 'py-1.5 text-[11px]' : 'py-2 text-xs';
  const count = Math.max(1, options.length);
  const activeIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value)
  );
  const activeOpt = options[activeIndex];

  return (
    <div className={`lg-pill rounded-2xl p-1 relative ${className}`}>
      <div
        className="relative grid items-center"
        style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
      >
        {/* Sliding glass pill indicator */}
        <div
          aria-hidden="true"
          className={`lg-seg-pill absolute top-0 bottom-0 left-0 rounded-xl shadow-md pointer-events-none z-0 ${
            activeOpt?.activeBgClass ||
            'bg-gradient-to-r from-blue-600 to-indigo-600 shadow-blue-500/25'
          }`}
          style={{
            width: `${100 / count}%`,
            transform: `translate3d(${activeIndex * 100}%, 0, 0)`
          }}
        />

        {options.map((opt) => {
          const isActive = opt.value === value;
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
              className={`relative z-10 px-2 ${paddingClass} rounded-xl font-extrabold transition-colors duration-150 flex items-center justify-center gap-1.5 whitespace-nowrap press-btn ${
                isActive ? opt.activeTextClass || 'text-white' : 'text-ink-secondary'
              }`}
            >
              {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
              <span className="truncate">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
