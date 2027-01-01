import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, FastForward } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';
import { useLanguage } from '../context/LanguageContext';

export const SplashScreen = ({ onSkip }) => {
  const { t } = useLanguage();

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[999999] flex flex-col items-center justify-between pt-safe pb-safe px-6 text-white select-none overflow-hidden"
      style={{
        background: 'linear-gradient(145deg, #1d4ed8 0%, #4338ca 52%, #6d28d9 100%)',
        willChange: 'transform, opacity'
      }}
    >
      {/* Subtle GPU-friendly ambient aurora orbs */}
      <div
        className="absolute -top-24 -right-24 w-96 h-96 rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.34) 0%, transparent 68%)',
          transform: 'translateZ(0)'
        }}
      />
      <div
        className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(244, 114, 182, 0.24) 0%, transparent 68%)',
          transform: 'translateZ(0)'
        }}
      />

      {/* Top row */}
      <div className="w-full flex items-center justify-between z-10 pt-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-[11px] font-bold text-blue-50 tracking-wide">
          <Sparkles className="w-3 h-3 text-amber-300" />
          <span>{t.splashBadge}</span>
        </div>

        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            triggerHaptic('light');
            onSkip();
          }}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/18 hover:bg-white/28 backdrop-blur-md border border-white/25 text-xs font-extrabold text-white"
        >
          <span>{t.skip}</span>
          <FastForward className="w-3.5 h-3.5 fill-current" />
        </motion.button>
      </div>

      {/* Center Liquid Glass Emblem */}
      <div className="flex flex-col items-center text-center my-auto z-10">
        <motion.div
          initial={{ scale: 0.78, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', damping: 20, stiffness: 280 }}
          className="relative mb-5"
        >
          <div className="absolute -inset-3 rounded-[34px] bg-sky-300/30 blur-md pointer-events-none" />
          <img
            src="/logo.png"
            alt="AltumKhata"
            className="relative w-24 h-24 rounded-[28px] object-cover shadow-2xl border border-white/60"
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <h1 className="text-3xl font-black tracking-tight text-white flex items-center justify-center gap-1.5">
            ALTUM<span className="text-sky-300">KHATA</span>
            <span className="px-2 py-0.5 rounded-lg bg-white/20 text-white text-[10px] font-extrabold tracking-wider uppercase border border-white/20">
              {t.proBadge}
            </span>
          </h1>
          <p className="text-xs font-semibold text-indigo-100/95 mt-1.5 tracking-wide">
            {t.splashTagline}
          </p>
        </motion.div>

        {/* Fast 1.15s GPU scaleX progress bar */}
        <div className="w-36 h-1 bg-white/20 rounded-full mt-6 overflow-hidden">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
            className="h-full bg-gradient-to-r from-sky-200 via-white to-cyan-200 rounded-full origin-left"
          />
        </div>
      </div>

      {/* Subtle footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.18, duration: 0.3 }}
        className="pb-2 z-10 text-center"
      >
        <span className="text-[11px] font-semibold text-indigo-100/80 tracking-wide">
          {t.madeWithLove}
        </span>
      </motion.div>
    </motion.div>
  );
};
