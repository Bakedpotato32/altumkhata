import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Home, Users, BarChart3, SlidersHorizontal, Plus } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';
import { useLanguage } from '../context/LanguageContext';

/**
 * Floating Liquid Glass Navigation Dock.
 * Uses real native <button> elements with onClick so tab switching is 100%
 * reliable on Android WebView (no dropped pointer-capture taps).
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

  const [trackWidth, setTrackWidth] = useState(0);

  const measure = useCallback(() => {
    if (!trackRef.current) return;
    const width = trackRef.current.clientWidth;
    if (width > 0) setTrackWidth(width);
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  const slotWidth = trackWidth > 0 ? trackWidth / tabs.length : 0;

  return (
    <div className="fixed left-1/2 -translate-x-1/2 z-[90] w-[93%] max-w-[26.5rem] bottom-dock-safe flex items-center gap-2.5">
      {/* Main Floating Liquid Glass Tab Bar */}
      <nav
        aria-label="Main navigation"
        className="lg-dock flex-1 rounded-full p-1.5 relative select-none"
      >
        <div
          ref={trackRef}
          className="relative flex items-center h-[52px]"
        >
          {/* Smooth sliding glass indicator pill (no nested backdrop-filter for 60fps) */}
          {slotWidth > 0 && (
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{ x: activeIndex * slotWidth }}
              transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.7 }}
              style={{ width: slotWidth }}
              className="absolute top-0 bottom-0 left-0 rounded-full lg-dock-lens pointer-events-none z-0 overflow-hidden"
            >
              <div className="absolute inset-x-3 top-0.5 h-[2px] rounded-full bg-white/75" />
            </motion.div>
          )}

          {/* Native clickable tab buttons — 100% reliable on Android WebView */}
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === currentTab;

            return (
              <button
                key={tab.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  triggerHaptic('selection');
                  setTab(tab.id);
                }}
                className="relative z-10 flex-1 h-full flex flex-col items-center justify-center rounded-full active:scale-92 transition-transform duration-100"
              >
                <Icon
                  className={`w-[19px] h-[19px] transition-colors duration-150 ${
                    isActive
                      ? 'text-blue-600 stroke-[2.5]'
                      : 'text-ink-secondary stroke-[1.9]'
                  }`}
                />
                <span
                  className={`text-[10px] mt-0.5 tracking-tight transition-colors duration-150 ${
                    isActive
                      ? 'text-blue-600 font-extrabold'
                      : 'text-ink-muted font-semibold'
                  }`}
                >
                  {tab.label}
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
