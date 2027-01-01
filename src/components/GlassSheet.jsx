import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useBackHandler } from '../utils/backHandler';
import { MOTION_TIMING } from '../utils/motion';

// Module-level ref counter so closing nested sheets never clobbers body scroll lock
let openSheetCount = 0;
let savedBodyOverflow = '';

/**
 * Bulletproof iOS Liquid Glass bottom sheet:
 * - Zero Framer Motion AnimatePresence (impossible to leave a stuck invisible
 *   overlay swallowing touches on the navbar or header bar!).
 * - Sets pointer-events: none IMMEDIATELY when closing starts.
 * - Unmounts deterministically via timer after the smooth GPU slide-out.
 * - Top-handle drag-to-close runs via direct DOM translate3d() inside rAF.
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
  const [mounted, setMounted] = useState(Boolean(isOpen));
  const [visible, setVisible] = useState(false);

  const panelRef = useRef(null);
  const backdropRef = useRef(null);
  const rafRef = useRef(null);
  const enterRafRef = useRef(null);
  const exitTimerRef = useRef(null);
  const cleanupDragRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Deterministic open/close lifecycle (no stuck portals ever)
  useEffect(() => {
    if (exitTimerRef.current) {
      clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    if (enterRafRef.current) {
      cancelAnimationFrame(enterRafRef.current);
      enterRafRef.current = null;
    }

    if (isOpen) {
      setMounted(true);
      // Clear any leftover inline transform from a previous drag
      enterRafRef.current = requestAnimationFrame(() => {
        enterRafRef.current = requestAnimationFrame(() => {
          setVisible(true);
        });
      });
    } else {
      cleanupDragRef.current?.();
      setVisible(false);
      if (panelRef.current) {
        panelRef.current.style.transform = '';
        panelRef.current.dataset.dragging = 'false';
      }
      if (backdropRef.current) {
        backdropRef.current.style.opacity = '';
      }
      exitTimerRef.current = setTimeout(() => {
        setMounted(false);
      }, MOTION_TIMING.sheetExitMs);
    }

    return () => {
      if (enterRafRef.current) cancelAnimationFrame(enterRafRef.current);
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, [isOpen]);

  // Ref-counted body scroll lock across stacked/nested sheets
  useEffect(() => {
    if (!isOpen) return;
    if (openSheetCount === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    openSheetCount += 1;

    return () => {
      openSheetCount = Math.max(0, openSheetCount - 1);
      if (openSheetCount === 0) {
        document.body.style.overflow = savedBodyOverflow;
      }
    };
  }, [isOpen]);

  // Cleanup any active drag listeners on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      cleanupDragRef.current?.();
    };
  }, []);

  // Dismiss topmost sheet on Android hardware Back press
  useBackHandler(isOpen, onClose);

  const handleHandlePointerDown = (e) => {
    if (!allowDragClose || !isOpen) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    cleanupDragRef.current?.();
    const panel = panelRef.current;
    const backdrop = backdropRef.current;
    if (!panel) return;

    const pointerId = e.pointerId;
    const startY = e.clientY;
    const startTime = performance.now();
    let currentDy = 0;

    panel.dataset.dragging = 'true';
    if (backdrop) backdrop.style.transition = 'none';

    const flushFrame = () => {
      rafRef.current = null;
      if (panelRef.current) {
        panelRef.current.style.transform = `translate3d(0, ${currentDy.toFixed(1)}px, 0)`;
      }
      if (backdropRef.current) {
        const progress = Math.min(1, Math.max(0, currentDy / 320));
        backdropRef.current.style.opacity = String(1 - progress * 0.72);
      }
    };

    const onMove = (ev) => {
      if (ev.pointerId !== pointerId) return;
      const rawDy = ev.clientY - startY;
      currentDy = rawDy >= 0 ? rawDy : Math.max(-18, rawDy * 0.14);
      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(flushFrame);
      }
    };

    const finish = (ev, cancelled) => {
      if (ev && ev.pointerId !== pointerId) return;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      const elapsed = Math.max(1, performance.now() - startTime);
      const velocity = currentDy / elapsed; // px per ms

      cleanupDragRef.current?.();
      cleanupDragRef.current = null;

      if (panelRef.current) {
        panelRef.current.dataset.dragging = 'false';
        panelRef.current.style.transform = '';
      }
      if (backdropRef.current) {
        backdropRef.current.style.transition = '';
        backdropRef.current.style.opacity = '';
      }

      if (!cancelled && (currentDy > 95 || (currentDy > 40 && velocity > 0.52))) {
        onCloseRef.current?.();
      }
    };

    const onUp = (ev) => finish(ev, false);
    const onCancel = (ev) => finish(ev, true);

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onCancel, { passive: true });

    cleanupDragRef.current = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  };

  if (!mounted) return null;

  const isInteractive = isOpen && visible;
  const dataState = isOpen && visible ? 'open' : 'closed';

  return createPortal(
    <div
      className={`fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 ${
        isOpen ? '' : 'pointer-events-none'
      }`}
      style={{ zIndex, pointerEvents: isOpen ? 'auto' : 'none' }}
      aria-hidden={!isOpen}
    >
      {/* Frosted backdrop */}
      <div
        ref={backdropRef}
        data-state={dataState}
        onClick={() => {
          if (isInteractive) onClose?.();
        }}
        style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
        className="lg-overlay-backdrop absolute inset-0 bg-slate-950/52 backdrop-blur-[6px]"
      />

      {/* Glass Sheet Panel */}
      <div
        ref={panelRef}
        data-state={dataState}
        data-dragging="false"
        onClick={(e) => e.stopPropagation()}
        style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
        className={`lg-sheet-panel relative w-full ${maxWidth} ${height} ${maxHeight} lg-sheet rounded-t-[2.1rem] sm:rounded-[2.1rem] flex flex-col overflow-hidden pb-safe border-t border-white/60 dark:border-white/15 shadow-2xl ${className}`}
      >
        {showHandle && (
          <div
            onPointerDown={handleHandlePointerDown}
            style={{ touchAction: allowDragClose ? 'none' : 'auto' }}
            className="flex justify-center pt-3 pb-2 shrink-0 cursor-grab active:cursor-grabbing select-none"
          >
            <div className="w-11 h-1.5 rounded-full bg-slate-400/45 dark:bg-slate-500/50" />
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body
  );
};
