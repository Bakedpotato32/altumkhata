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
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[999999] flex flex-col items-center justify-between pt-safe pb-safe px-6 text-white select-none overflow-hidden"
      style={{
        background: 'linear-gradient(145deg, #1d4ed8 0%, #4338ca 52%, #6d28d9 100%)'
      }}
    >
      {/* Lightweight ambient radial sheen (zero GPU blur cost) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(60% 45% at 90% 8%, rgba(56, 189, 248, 0.28) 0%, transparent 70%), radial-gradient(55% 45% at 10% 92%, rgba(244, 114, 182, 0.2) 0%, transparent 70%)'
        }}
      />

      {/* Top row */}
      <div className="w-full flex items-center justify-between z-10 pt-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold text-blue-50 tracking-wide">
          <Sparkles className="w-3 h-3 text-amber-300" />
          <span>{t.splashBadge}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onSkip();
          }}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/18 active:scale-92 transition-transform border border-white/25 text-xs font-extrabold text-white"
        >
          <span>{t.skip}</span>
          <FastForward className="w-3.5 h-3.5 fill-current" />
        </button>
      </div>

      {/* Center Emblem */}
      <div className="flex flex-col items-center text-center my-auto z-10">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="relative mb-5"
        >
          <img
            src="/icon.svg"
            alt="AltumKhata"
            className="w-24 h-24 rounded-[28px] object-cover shadow-2xl border border-white/50"
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06, duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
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

        {/* Fast GPU scaleX progress bar */}
        <div className="w-36 h-1 bg-white/20 rounded-full mt-6 overflow-hidden">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            className="h-full bg-gradient-to-r from-sky-200 via-white to-cyan-200 rounded-full origin-left"
          />
        </div>
      </div>

      {/* Footer */}
      <div className="pb-2 z-10 text-center">
        <span className="text-[11px] font-semibold text-indigo-100/80 tracking-wide">
          {t.madeWithLove}
        </span>
      </div>
    </motion.div>
  );
};
