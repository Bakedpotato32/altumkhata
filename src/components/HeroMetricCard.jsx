import React, { useEffect, useState, useRef } from 'react';
import { TrendingUp, TrendingDown, Users, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency } from '../utils/whatsapp';
import { triggerHaptic } from '../utils/haptics';

/**
 * Translucent Jewel-Sapphire / Amethyst Liquid Glass Hero Deck.
 * Aurora light visibly refracts behind the tinted frosted surface.
 */
export const HeroMetricCard = ({
  totalReceivables = 0,
  totalPayables = 0,
  todayCollected = 0,
  todayGiven = 0,
  activeCount = 0
}) => {
  const { t, lang } = useLanguage();
  const { hideBalances } = useTheme();
  const [mode, setMode] = useState('receivable');

  const showingPayable = mode === 'payable' && totalPayables > 0;
  const targetValue = showingPayable ? totalPayables : totalReceivables;
  const [animatedTotal, setAnimatedTotal] = useState(targetValue);
  const prevRef = useRef(targetValue);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = targetValue;
    prevRef.current = endVal;

    let startTs = null;
    let rafId = null;
    const duration = 640;

    const step = (ts) => {
      if (!startTs) startTs = ts;
      const progress = Math.min((ts - startTs) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedTotal(Math.round(startVal + (endVal - startVal) * eased));
      if (progress < 1) rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => rafId && window.cancelAnimationFrame(rafId);
  }, [targetValue]);

  const blurClass = hideBalances ? 'balance-hidden' : 'balance-visible';
  const todayVolume = todayCollected + todayGiven;
  const collectionRate = todayVolume > 0 ? Math.round((todayCollected / todayVolume) * 100) : 0;

  return (
    <section
      className={`anim-pop relative overflow-hidden rounded-[28px] p-5 text-white glass-sheen transition-all duration-300 ${
        showingPayable ? 'lg-tint-violet' : 'lg-tint-brand'
      }`}
    >
      {/* Internal vibrant caustic glow (zero milky white wash) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(56% 52% at 96% 4%, rgba(56, 189, 248, 0.34) 0%, transparent 66%), radial-gradient(48% 46% at 6% 96%, rgba(236, 72, 153, 0.28) 0%, transparent 68%)'
        }}
      />

      {/* Top Row */}
      <div className="flex items-center justify-between gap-2 mb-5 relative z-10">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/14 border border-white/18 text-[10px] font-bold tracking-[0.04em] text-white/95">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.9)]" />
          <span>{t.heroBadge}</span>
        </div>

        {totalPayables > 0 && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              setMode((m) => (m === 'receivable' ? 'payable' : 'receivable'));
            }}
            className="px-3 py-1 rounded-full bg-white/16 hover:bg-white/24 border border-white/20 text-[10px] font-bold text-white press-btn"
          >
            {mode === 'receivable'
              ? lang === 'hi' ? 'सप्लायर देखें' : 'Payables'
              : lang === 'hi' ? 'ग्राहक देखें' : 'Receivables'}
          </button>
        )}
      </div>

      {/* Main Balance Focus */}
      <div className="mb-5 relative z-10">
        <p className="text-[11px] font-semibold text-white/80 tracking-wide mb-1.5">
          {showingPayable ? t.totalPayables : t.totalReceivables}
        </p>
        <div className={`text-[2.65rem] leading-none font-extrabold tracking-[-0.035em] tabular-nums ${blurClass}`}>
          {formatCurrency(animatedTotal)}
        </div>
        <div className="inline-flex items-center gap-1.5 mt-2.5 px-2.5 py-1 rounded-full bg-white/12 border border-white/18 text-[11px] font-semibold text-white/90">
          <Users className="w-3.5 h-3.5 text-sky-200" />
          <span className="tabular-nums font-bold">{activeCount}</span>
          <span className="text-white/80">{t.netActiveCustomers}</span>
        </div>
      </div>

      {/* Today's Split Recessed Glass Sub-Tiles */}
      <div className="grid grid-cols-2 gap-2.5 relative z-10">
        <div className="rounded-[18px] p-3 bg-emerald-950/18 border border-white/14">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[10px] font-semibold text-white/85 truncate">{t.todayCollected}</span>
            <span className="w-5 h-5 rounded-full bg-emerald-400/28 flex items-center justify-center shrink-0">
              <TrendingUp className="w-3 h-3 text-emerald-200" />
            </span>
          </div>
          <span className={`text-[17px] leading-tight font-extrabold text-emerald-100 tabular-nums ${blurClass}`}>
            {formatCurrency(todayCollected)}
          </span>
        </div>

        <div className="rounded-[18px] p-3 bg-rose-950/18 border border-white/14">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[10px] font-semibold text-white/85 truncate">{t.todayGiven}</span>
            <span className="w-5 h-5 rounded-full bg-rose-400/28 flex items-center justify-center shrink-0">
              <TrendingDown className="w-3 h-3 text-rose-200" />
            </span>
          </div>
          <span className={`text-[17px] leading-tight font-extrabold text-rose-100 tabular-nums ${blurClass}`}>
            {formatCurrency(todayGiven)}
          </span>
        </div>
      </div>

      {/* Slim Recovery Gauge */}
      {todayVolume > 0 && (
        <div className="mt-3.5 pt-3 border-t border-white/16 relative z-10">
          <div className="flex items-center justify-between text-[10px] font-semibold text-white/85 mb-1.5 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-200" />
              {lang === 'hi' ? 'आज की वसूली' : "Today's recovery"}
            </span>
            <span className="font-bold">{collectionRate}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/18 overflow-hidden">
            <div
              style={{ transform: `scaleX(${collectionRate / 100})` }}
              className="anim-grow-x h-full rounded-full bg-gradient-to-r from-emerald-300 via-teal-200 to-sky-200 shadow-[0_0_10px_rgba(110,231,183,0.65)]"
            />
          </div>
        </div>
      )}
    </section>
  );
};
