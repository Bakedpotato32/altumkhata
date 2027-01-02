import React from 'react';
import { Sparkles, FastForward } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';
import { useLanguage } from '../context/LanguageContext';

export const SplashScreen = ({ exiting = false, onSkip }) => {
  const { t } = useLanguage();

  return (
    <div
      className={`fixed inset-0 z-[999999] flex flex-col items-center justify-between pt-safe pb-safe px-6 text-white select-none overflow-hidden ${
        exiting ? 'lg-splash-exit' : ''
      }`}
      style={{
        background: 'linear-gradient(140deg, #2563eb 0%, #6366f1 42%, #c026d3 78%, #f97316 100%)',
        pointerEvents: exiting ? 'none' : 'auto'
      }}
    >
      {/* Subtle drifting poppy aurora glow */}
      <div
        className="absolute -top-24 -right-24 w-80 h-80 rounded-full animate-blob-1 pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(34, 211, 238, 0.42) 0%, transparent 70%)' }}
      />
      <div
        className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full animate-blob-2 pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(251, 191, 36, 0.34) 0%, transparent 70%)' }}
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
            onSkip?.();
          }}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/18 press-btn border border-white/25 text-xs font-extrabold text-white"
        >
          <span>{t.skip}</span>
          <FastForward className="w-3.5 h-3.5 fill-current" />
        </button>
      </div>

      {/* Center Emblem */}
      <div className="flex flex-col items-center text-center my-auto z-10">
        <div className="anim-splash-emblem relative mb-5">
          <div className="absolute -inset-3 rounded-[34px] bg-sky-300/20 blur-xl pointer-events-none" />
          <img
            src="/icon.svg"
            alt="AltumKhata"
            className="relative w-24 h-24 rounded-[28px] object-cover shadow-2xl border border-white/50"
          />
        </div>

        <div className="anim-splash-text">
          <h1 className="text-3xl font-black tracking-tight text-white flex items-center justify-center gap-1.5">
            ALTUM<span className="text-sky-300">KHATA</span>
            <span className="px-2 py-0.5 rounded-lg bg-white/20 text-white text-[10px] font-extrabold tracking-wider uppercase border border-white/20">
              {t.proBadge}
            </span>
          </h1>
          <p className="text-xs font-semibold text-indigo-100/95 mt-1.5 tracking-wide">
            {t.splashTagline}
          </p>
        </div>

        {/* Smooth GPU scaleX progress bar */}
        <div className="w-36 h-1 bg-white/20 rounded-full mt-6 overflow-hidden">
          <div className="anim-splash-bar h-full bg-gradient-to-r from-sky-200 via-white to-cyan-200 rounded-full" />
        </div>
      </div>

      {/* Footer */}
      <div className="pb-2 z-10 text-center">
        <span className="text-[11px] font-semibold text-indigo-100/80 tracking-wide">
          {t.madeWithLove}
        </span>
      </div>
    </div>
  );
};
