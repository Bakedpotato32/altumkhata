import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { backdropTransition, sheetTransition } from '../utils/motion';

/**
 * Reusable iOS Liquid Glass draggable bottom sheet with REAL exit animations.
 * Keeps <AnimatePresence> mounted so closing smoothly slides out.
 */
export const GlassSheet = ({
  isOpen,
  onClose,
  children,
  maxWidth = 'max-w-lg',
  zIndex = 9990,
  className = '',
  showHandle = true,
  allowDragClose = true,
  maxHeight = 'max-h-[92dvh]',
  height = ''
}) => {
  // Lock body scroll while sheet is open
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4"
          style={{ zIndex }}
        >
          {/* Frosted backdrop */}
          <motion.div
            key="backdrop"
            {...backdropTransition}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/52 backdrop-blur-[6px]"
          />

          {/* Glass Sheet Panel */}
          <motion.div
            key="sheet"
            {...sheetTransition}
            drag={allowDragClose ? 'y' : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.42 }}
            onDragEnd={(_, info) => {
              if (allowDragClose && (info.offset.y > 110 || info.velocity.y > 550)) {
                onClose?.();
              }
            }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full ${maxWidth} ${height} ${maxHeight} lg-sheet rounded-t-[2.1rem] sm:rounded-[2.1rem] flex flex-col overflow-hidden pb-safe border-t border-white/60 dark:border-white/15 shadow-2xl ${className}`}
            style={{ touchAction: 'pan-y' }}
          >
            {showHandle && (
              <div className="flex justify-center pt-2.5 pb-1.5 shrink-0 cursor-grab active:cursor-grabbing">
                <div className="w-11 h-1.5 rounded-full bg-slate-400/45 dark:bg-slate-500/50" />
              </div>
            )}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
