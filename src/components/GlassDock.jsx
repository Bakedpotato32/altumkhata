import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { Home, Users, BarChart3, SlidersHorizontal, Plus } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';
import { useLanguage } from '../context/LanguageContext';

/**
 * iOS 26–inspired Floating Transparent Liquid Glass Tab Bar.
 * - Scrub your finger smoothly left/right across tabs — the refractive glass lens
 *   follows your thumb with liquid spring physics and haptics on every tab boundary.
 * - Lift your finger to snap & navigate straight to that tab.
 * - Tap also switches immediately.
 * - Separate floating circular "+" Liquid Glass action button sits beside the pill.
 */
export const GlassDock = ({ currentTab, setTab, onQuickAdd }) => {
  const { t } = useLanguage();
  const trackRef = useRef(null);

  const tabs = [
    { id: 'home', label: t.dockHome, icon: Home },
    { id: 'customers', label: t.dockLedger, icon: Users },
    { id: 'reports', label: t.dockReports, icon: BarChart3 },
    { id: 'settings', label: t.dockSettings, icon: SlidersHorizontal }
  ];

  const activeIndex = Math.max(
    0,
    tabs.findIndex((item) => item.id === currentTab)
  );

  const [isScrubbing, setIsScrubbing] = useState(false);
  const [hoverIndex, setHoverIndex] = useState(activeIndex);
  const [trackWidth, setTrackWidth] = useState(0);
  const lastIndexRef = useRef(activeIndex);
  const isPointerDownRef = useRef(false);

  // Measure capsule inner width
  const measure = useCallback(() => {
    if (!trackRef.current) return;
    setTrackWidth(trackRef.current.clientWidth);
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  const slotWidth = trackWidth > 0 ? trackWidth / tabs.length : 0;

  // Continuous liquid lens X motion value
  const rawX = useMotionValue(0);
  const springX = useSpring(rawX, {
    stiffness: 520,
    damping: 36,
    mass: 0.72
  });

  // Lens slight magnification while finger is down
  const lensScale = useMotionValue(1);
  const springScale = useSpring(lensScale, {
    stiffness: 420,
    damping: 26
  });

  // Keep lens locked onto active tab when not scrubbing
  useEffect(() => {
    if (isScrubbing || slotWidth <= 0) return;
    rawX.set(activeIndex * slotWidth);
    setHoverIndex(activeIndex);
    lastIndexRef.current = activeIndex;
  }, [activeIndex, slotWidth, isScrubbing, rawX]);

  const getIndexFromClientX = (clientX) => {
    if (!trackRef.current || slotWidth <= 0) return activeIndex;
    const rect = trackRef.current.getBoundingClientRect();
    const clampedX = Math.max(0, Math.min(clientX - rect.left, rect.width - 1));
    return Math.max(0, Math.min(tabs.length - 1, Math.floor(clampedX / slotWidth)));
  };

  const updateScrubPosition = (clientX) => {
    if (!trackRef.current || slotWidth <= 0) return;
    const rect = trackRef.current.getBoundingClientRect();
    const localX = clientX - rect.left - slotWidth / 2;
    const maxOffset = rect.width - slotWidth;
    const clamped = Math.max(0, Math.min(localX, maxOffset));
    rawX.set(clamped);

    const idx = getIndexFromClientX(clientX);
    if (idx !== lastIndexRef.current) {
      lastIndexRef.current = idx;
      setHoverIndex(idx);
      triggerHaptic('selection');
    }
  };

  const handlePointerDown = (e) => {
    isPointerDownRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if browser disallows
    }
    measure();
    setIsScrubbing(true);
    lensScale.set(1.07);
    triggerHaptic('light');
    updateScrubPosition(e.clientX);
  };

  const handlePointerMove = (e) => {
    if (!isPointerDownRef.current) return;
    updateScrubPosition(e.clientX);
  };

  const finishScrub = (e, commit = true) => {
    if (!isPointerDownRef.current) return;
    isPointerDownRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    const targetIdx = commit ? getIndexFromClientX(e.clientX) : activeIndex;
    const targetTab = tabs[targetIdx];

    setIsScrubbing(false);
    lensScale.set(1);

    if (slotWidth > 0) {
      rawX.set(targetIdx * slotWidth);
    }

    if (commit && targetTab) {
      if (targetTab.id !== currentTab) {
        triggerHaptic('medium');
      }
      setTab(targetTab.id);
    }
  };

  const displayIndex = isScrubbing ? hoverIndex : activeIndex;

  return (
    <div className="fixed left-1/2 -translate-x-1/2 z-[90] w-[93%] max-w-[26.5rem] bottom-dock-safe flex items-center gap-2.5">
      {/* Main Floating Transparent Liquid Glass Scrubbing Pill */}
      <nav
        aria-label="Main navigation"
        className="lg-dock flex-1 rounded-full p-1.5 relative select-none"
      >
        {/* Inner interactive scrub track */}
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishScrub(e, true)}
          onPointerCancel={(e) => finishScrub(e, false)}
          className="relative flex items-center h-13 cursor-grab active:cursor-grabbing"
          style={{ touchAction: 'none' }}
        >
          {/* Floating Refractive Glass Lens that tracks your finger */}
          {slotWidth > 0 && (
            <motion.div
              aria-hidden="true"
              style={{
                width: slotWidth,
                x: springX,
                scale: springScale
              }}
              className="absolute top-0 bottom-0 left-0 rounded-full lg-dock-lens pointer-events-none z-0 overflow-hidden"
            >
              {/* Soft inner specular highlight */}
              <div className="absolute inset-x-3 top-0.5 h-[2px] rounded-full bg-white/75" />
            </motion.div>
          )}

          {/* Tab slots */}
          {tabs.map((tab, idx) => {
            const Icon = tab.icon;
            const isHighlighted = displayIndex === idx;

            return (
              <div
                key={tab.id}
                className="relative z-10 flex-1 h-full flex flex-col items-center justify-center pointer-events-none"
              >
                <motion.div
                  animate={{
                    scale: isHighlighted ? (isScrubbing ? 1.18 : 1.06) : 1,
                    y: isHighlighted && isScrubbing ? -2 : 0
                  }}
                  transition={{ type: 'spring', stiffness: 480, damping: 28 }}
                  className="flex flex-col items-center justify-center"
                >
                  <Icon
                    className={`w-[19px] h-[19px] transition-colors duration-150 ${
                      isHighlighted
                        ? 'text-blue-600 stroke-[2.5]'
                        : 'text-ink-secondary stroke-[1.9]'
                    }`}
                  />
                  <span
                    className={`text-[10px] mt-0.5 tracking-tight transition-colors duration-150 ${
                      isHighlighted
                        ? 'text-blue-600 font-extrabold'
                        : 'text-ink-muted font-semibold'
                    }`}
                  >
                    {tab.label}
                  </span>
                </motion.div>
              </div>
            );
          })}
        </div>
      </nav>

      {/* Detached iOS 26 Floating Circular Liquid Glass Quick-Add Button */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.88 }}
        whileHover={{ scale: 1.05 }}
        transition={{ type: 'spring', stiffness: 460, damping: 26 }}
        onClick={() => {
          triggerHaptic('medium');
          onQuickAdd();
        }}
        aria-label={t.dockAdd}
        className="w-[62px] h-[62px] rounded-full bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 glass-sheen border border-white/60 shadow-[0_14px_32px_-8px_rgba(37,99,235,0.55),inset_0_1px_0.5px_rgba(255,255,255,0.7)]"
      >
        <Plus className="w-7 h-7 stroke-[2.5]" />
      </motion.button>
    </div>
  );
};
