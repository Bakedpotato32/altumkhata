import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Home, Users, BarChart3, SlidersHorizontal, Plus } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';
import { useLanguage } from '../context/LanguageContext';

const SNAP_TRANSITION = 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)';
const SCRUB_TRANSITION = 'none';

/**
 * Floating iOS 26 Liquid Glass Tab Bar with ultra-smooth finger sliding.
 * - While your finger slides, the glass lens and tab highlights update directly
 *   via GPU translate3d() inside requestAnimationFrame (ZERO React re-renders,
 *   ZERO layout reads per frame, ZERO app lag on Android WebView).
 * - Quick taps and keyboard activation work via real native <button> elements.
 * - No fragile pointer capture so taps never drop on Android WebView.
 */
export const GlassDock = ({ currentTab, setTab, onQuickAdd }) => {
  const { t } = useLanguage();
  const trackRef = useRef(null);
  const lensRef = useRef(null);
  const tabBtnRefs = useRef([]);
  const rafRef = useRef(null);
  const slotWidthRef = useRef(0);
  const currentTabRef = useRef(currentTab);
  const setTabRef = useRef(setTab);
  const lastHapticAtRef = useRef(0);
  const ignoreClickUntilRef = useRef(0);
  const cleanupWindowListenersRef = useRef(null);

  currentTabRef.current = currentTab;
  setTabRef.current = setTab;

  const gestureRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    moved: false,
    rectLeft: 0,
    rectWidth: 0,
    slotWidth: 0,
    lastIdx: 0,
    targetX: 0,
    isScrubbing: false
  });

  const tabs = [
    { id: 'home', label: t.dockHome, icon: Home },
    { id: 'customers', label: t.dockLedger, icon: Users },
    { id: 'reports', label: t.dockReports, icon: BarChart3 },
    { id: 'settings', label: t.dockSettings, icon: SlidersHorizontal }
  ];
  const tabsRef = useRef(tabs);
  tabsRef.current = tabs;

  const activeIndex = Math.max(
    0,
    tabs.findIndex((item) => item.id === currentTab)
  );

  const [slotWidth, setSlotWidth] = useState(0);

  const applyTabHighlight = useCallback((highlightIdx, scrubbing) => {
    const btns = tabBtnRefs.current;
    for (let i = 0; i < btns.length; i += 1) {
      const btn = btns[i];
      if (!btn) continue;
      btn.dataset.highlighted = i === highlightIdx ? 'true' : 'false';
      btn.dataset.scrubbing = scrubbing && i === highlightIdx ? 'true' : 'false';
    }
  }, []);

  const writeLensTransform = useCallback((x, scaleX = 1, scaleY = 1, transition = SNAP_TRANSITION) => {
    const lens = lensRef.current;
    if (!lens) return;
    lens.style.transition = transition;
    lens.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scale(${scaleX}, ${scaleY})`;
  }, []);

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const width = track.clientWidth;
    if (width > 0) {
      const nextSlot = width / tabsRef.current.length;
      slotWidthRef.current = nextSlot;
      setSlotWidth((prev) => (Math.abs(prev - nextSlot) > 0.5 ? nextSlot : prev));
    }
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && trackRef.current) {
      ro = new ResizeObserver(measure);
      ro.observe(trackRef.current);
    }
    return () => {
      window.removeEventListener('resize', measure);
      ro?.disconnect();
    };
  }, [measure]);

  // Keep lens locked on active tab when idle
  useEffect(() => {
    if (gestureRef.current.active || slotWidth <= 0) return;
    applyTabHighlight(activeIndex, false);
    writeLensTransform(activeIndex * slotWidth, 1, 1, SNAP_TRANSITION);
  }, [activeIndex, slotWidth, applyTabHighlight, writeLensTransform]);

  // Cleanup any active RAF / window listeners on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      cleanupWindowListenersRef.current?.();
    };
  }, []);

  const hapticTick = (type = 'selection') => {
    const now = performance.now();
    if (now - lastHapticAtRef.current < 45) return;
    lastHapticAtRef.current = now;
    triggerHaptic(type);
  };

  const getIndexFromOffset = (clientX, rectLeft, rectWidth, slotW) => {
    const clamped = Math.max(0, Math.min(clientX - rectLeft, rectWidth - 1));
    return Math.max(0, Math.min(tabsRef.current.length - 1, Math.floor(clamped / slotW)));
  };

  const flushScrubFrame = useCallback(() => {
    rafRef.current = null;
    const g = gestureRef.current;
    if (!g.active) return;
    writeLensTransform(
      g.targetX,
      g.isScrubbing ? 1.06 : 1,
      g.isScrubbing ? 1.08 : 1,
      SCRUB_TRANSITION
    );
  }, [writeLensTransform]);

  const handleTrackPointerDown = (e) => {
    // Only track primary mouse button / touch / pen
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;

    // Clean up any leftover listeners from an interrupted gesture
    cleanupWindowListenersRef.current?.();

    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return;
    const slotW = rect.width / tabsRef.current.length;
    slotWidthRef.current = slotW;

    const currentIdx = Math.max(
      0,
      tabsRef.current.findIndex((item) => item.id === currentTabRef.current)
    );
    const downIdx = getIndexFromOffset(e.clientX, rect.left, rect.width, slotW);

    const g = gestureRef.current;
    g.active = true;
    g.pointerId = e.pointerId;
    g.startX = e.clientX;
    g.startY = e.clientY;
    g.moved = false;
    g.isScrubbing = false;
    g.rectLeft = rect.left;
    g.rectWidth = rect.width;
    g.slotWidth = slotW;
    g.lastIdx = currentIdx;
    g.targetX = downIdx * slotW;

    const onMove = (ev) => {
      if (!g.active || ev.pointerId !== g.pointerId) return;
      const dx = Math.abs(ev.clientX - g.startX);
      const dy = Math.abs(ev.clientY - g.startY);

      if (!g.moved && (dx > 8 || dy > 10)) {
        g.moved = true;
        g.isScrubbing = true;
        g.lastIdx = getIndexFromOffset(ev.clientX, g.rectLeft, g.rectWidth, g.slotWidth);
        applyTabHighlight(g.lastIdx, true);
        hapticTick('light');
      }

      if (!g.isScrubbing) return;

      // Liquid damped overscroll resistance past left/right bounds
      const rawOffset = ev.clientX - g.rectLeft - g.slotWidth / 2;
      const maxOffset = g.rectWidth - g.slotWidth;
      let nextX = rawOffset;
      if (rawOffset < 0) {
        nextX = Math.max(-6, rawOffset * 0.22);
      } else if (rawOffset > maxOffset) {
        nextX = maxOffset + Math.min(6, (rawOffset - maxOffset) * 0.22);
      }
      g.targetX = nextX;

      const idx = getIndexFromOffset(ev.clientX, g.rectLeft, g.rectWidth, g.slotWidth);
      if (idx !== g.lastIdx) {
        g.lastIdx = idx;
        applyTabHighlight(idx, true);
        hapticTick('selection');
      }

      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(flushScrubFrame);
      }
    };

    const finishGesture = (ev, commit) => {
      if (!g.active || (ev && ev.pointerId !== g.pointerId)) return;

      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      const wasScrubbing = g.isScrubbing;
      const targetIdx =
        commit && ev
          ? getIndexFromOffset(ev.clientX, g.rectLeft, g.rectWidth, g.slotWidth)
          : Math.max(
              0,
              tabsRef.current.findIndex((item) => item.id === currentTabRef.current)
            );
      const slotWLocal = g.slotWidth;

      g.active = false;
      g.isScrubbing = false;
      g.moved = false;
      g.pointerId = null;

      cleanupWindowListenersRef.current?.();
      cleanupWindowListenersRef.current = null;

      // Guard against the synthetic click event fired right after pointerup
      ignoreClickUntilRef.current = performance.now() + 450;

      const targetTab = tabsRef.current[targetIdx];
      applyTabHighlight(targetIdx, false);
      writeLensTransform(targetIdx * slotWLocal, 1, 1, SNAP_TRANSITION);

      if (commit && targetTab && targetTab.id !== currentTabRef.current) {
        triggerHaptic(wasScrubbing ? 'light' : 'selection');
        setTabRef.current(targetTab.id);
      }
    };

    const onUp = (ev) => finishGesture(ev, true);
    const onCancel = (ev) => finishGesture(ev, false);

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onCancel, { passive: true });

    cleanupWindowListenersRef.current = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  };

  return (
    <div className="fixed left-1/2 -translate-x-1/2 z-[90] w-[93%] max-w-[26.5rem] bottom-dock-safe flex items-center gap-2.5">
      {/* Main Floating Liquid Glass Sliding Tab Bar */}
      <nav
        aria-label="Main navigation"
        className="lg-dock flex-1 rounded-full p-1.5 relative select-none"
      >
        <div
          ref={trackRef}
          onPointerDown={handleTrackPointerDown}
          style={{ touchAction: 'none' }}
          className="relative flex items-center h-[52px] cursor-grab active:cursor-grabbing"
        >
          {/* Compositor-only sliding glass lens (zero React re-renders during drag) */}
          {slotWidth > 0 && (
            <div
              ref={lensRef}
              aria-hidden="true"
              style={{
                width: slotWidth,
                transform: `translate3d(${activeIndex * slotWidth}px, 0, 0)`
              }}
              className="dock-lens absolute top-0 bottom-0 left-0 rounded-full lg-dock-lens pointer-events-none z-0 overflow-hidden"
            >
              <div className="absolute inset-x-3 top-0.5 h-[2px] rounded-full bg-white/75" />
            </div>
          )}

          {/* Real native buttons for instant taps, sliding, and keyboard access */}
          {tabs.map((tab, idx) => {
            const Icon = tab.icon;
            const isActive = tab.id === currentTab;

            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabBtnRefs.current[idx] = el;
                }}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                data-highlighted={isActive ? 'true' : 'false'}
                data-scrubbing="false"
                onClick={() => {
                  if (performance.now() < ignoreClickUntilRef.current) return;
                  triggerHaptic('selection');
                  setTab(tab.id);
                }}
                className="dock-tab-btn relative z-10 flex-1 h-full flex flex-col items-center justify-center rounded-full"
              >
                <span className="dock-tab-inner flex flex-col items-center justify-center">
                  <Icon className="dock-tab-icon w-[19px] h-[19px]" />
                  <span className="dock-tab-label text-[10px] mt-0.5 tracking-tight">
                    {tab.label}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Detached Floating Circular Quick-Add Button */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic('medium');
          onQuickAdd();
        }}
        aria-label={t.dockAdd}
        className="w-[60px] h-[60px] rounded-full bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 glass-sheen border border-white/60 shadow-[0_12px_26px_-8px_rgba(37,99,235,0.5)] active:scale-90 transition-transform duration-100"
      >
        <Plus className="w-7 h-7 stroke-[2.5]" />
      </button>
    </div>
  );
};
