import React, { useEffect, useState, useRef } from 'react';
import { TrendingUp, TrendingDown, Users, Sparkles, Scale } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency } from '../utils/whatsapp';
import { formatWeightSummary } from '../utils/units';
import { triggerHaptic } from '../utils/haptics';

/**
 * Poppy Prismatic Liquid Glass Hero Deck.
 * Cycles between: Total to Get (Brand Cobalt-Violet), Today's Sales (Cyan-Azure),
 * and Total to Pay (Electric Violet-Fuchsia).
 */
export const HeroMetricCard = ({
  totalReceivables = 0,
  totalPayables = 0,
  todayCollected = 0,
  todayGiven = 0,
  todaySalesStats = { revenue: 0, profit: 0, weightKg: 0, count: 0 },
  activeCount = 0
}) => {
  const { t, lang } = useLanguage();
  const { hideBalances } = useTheme();
  const isHi = lang === 'hi';
  const [mode, setMode] = useState('receivable'); // 'receivable' | 'sales' | 'payable'

  const availableModes = [
    'receivable',
    'sales',
    ...(totalPayables > 0 ? ['payable'] : [])
  ];

  const activeMode = availableModes.includes(mode) ? mode : 'receivable';
  const targetValue =
    activeMode === 'sales'
      ? todaySalesStats.revenue
      : activeMode === 'payable'
      ? totalPayables
      : totalReceivables;

  const [animatedTotal, setAnimatedTotal] = useState(targetValue);
  const prevRef = useRef(targetValue);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = targetValue;
    prevRef.current = endVal;

    let startTs = null;
    let rafId = null;
    const duration = 560;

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
  const weightToday = formatWeightSummary(todaySalesStats.weightKg || 0, lang);

  const tintClass =
    activeMode === 'sales'
      ? 'lg-tint-cyan'
      : activeMode === 'payable'
      ? 'lg-tint-violet'
      : 'lg-tint-brand';

  return (
    <section
      className={`anim-pop relative overflow-hidden rounded-[28px] p-5 text-white glass-sheen transition-all duration-300 ${tintClass}`}
    >
      {/* Luminous Prismatic Caustic Glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            activeMode === 'sales'
              ? 'radial-gradient(56% 52% at 96% 4%, rgba(251, 191, 36, 0.34) 0%, transparent 66%), radial-gradient(48% 46% at 6% 96%, rgba(16, 185, 129, 0.30) 0%, transparent 68%)'
              : 'radial-gradient(56% 52% at 96% 4%, rgba(56, 189, 248, 0.38) 0%, transparent 66%), radial-gradient(52% 48% at 6% 96%, rgba(244, 114, 182, 0.34) 0%, transparent 68%)'
        }}
      />

      {/* Top Row: Live Badge + Mode Pills */}
      <div className="flex items-center justify-between gap-2 mb-4 relative z-10">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/16 border border-white/22 text-[10px] font-bold tracking-[0.04em] text-white">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.95)]" />
          <span>{t.heroBadge}</span>
        </div>

        <div className="flex items-center gap-1 bg-black/14 border border-white/18 rounded-full p-0.5">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              setMode('receivable');
            }}
            className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold transition-colors ${
              activeMode === 'receivable' ? 'bg-white text-indigo-700 shadow-sm' : 'text-white/85'
            }`}
          >
            {isHi ? 'बाकी' : 'Due'}
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              setMode('sales');
            }}
            className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold transition-colors ${
              activeMode === 'sales' ? 'bg-white text-cyan-700 shadow-sm' : 'text-white/85'
            }`}
          >
            {isHi ? 'बिक्री' : 'Sales'}
          </button>
          {totalPayables > 0 && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                setMode('payable');
              }}
              className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold transition-colors ${
                activeMode === 'payable' ? 'bg-white text-violet-700 shadow-sm' : 'text-white/85'
              }`}
            >
              {isHi ? 'देना' : 'Pay'}
            </button>
          )}
        </div>
      </div>

      {/* Main Balance / Sales Focus */}
      <div className="mb-4 relative z-10">
        <p className="text-[11px] font-semibold text-white/85 tracking-wide mb-1">
          {activeMode === 'sales'
            ? isHi ? 'आज की कुल बिक्री' : "Today's Total Sales"
            : activeMode === 'payable'
            ? t.totalPayables
            : t.totalReceivables}
        </p>
        <div className={`text-[2.6rem] leading-none font-extrabold tracking-[-0.035em] tabular-nums ${blurClass}`}>
          {formatCurrency(animatedTotal)}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap mt-2.5">
          {activeMode === 'sales' ? (
            <>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 border border-white/22 text-[10.5px] font-bold text-white">
                <Sparkles className="w-3 h-3 text-amber-200" />
                <span className="tabular-nums">{todaySalesStats.count} {isHi ? 'बिल आज' : 'bills today'}</span>
              </div>
              {weightToday && (
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/28 border border-amber-200/35 text-[10.5px] font-bold text-white tabular-nums">
                  <Scale className="w-3 h-3" />
                  <span>{weightToday}</span>
                </div>
              )}
            </>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/14 border border-white/20 text-[11px] font-semibold text-white/95">
              <Users className="w-3.5 h-3.5 text-sky-200" />
              <span className="tabular-nums font-bold">{activeCount}</span>
              <span className="text-white/85">{t.netActiveCustomers}</span>
            </div>
          )}
        </div>
      </div>

      {/* Today's Split Recessed Glass Sub-Tiles */}
      <div className="grid grid-cols-2 gap-2.5 relative z-10">
        <div className="rounded-[18px] p-3 bg-emerald-950/18 border border-white/18">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[10px] font-semibold text-white/88 truncate">{t.todayCollected}</span>
            <span className="w-5 h-5 rounded-full bg-emerald-400/32 flex items-center justify-center shrink-0">
              <TrendingUp className="w-3 h-3 text-emerald-100" />
            </span>
          </div>
          <span className={`text-[16.5px] leading-tight font-extrabold text-emerald-100 tabular-nums ${blurClass}`}>
            {formatCurrency(todayCollected)}
          </span>
        </div>

        <div className="rounded-[18px] p-3 bg-rose-950/18 border border-white/18">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[10px] font-semibold text-white/88 truncate">{t.todayGiven}</span>
            <span className="w-5 h-5 rounded-full bg-rose-400/32 flex items-center justify-center shrink-0">
              <TrendingDown className="w-3 h-3 text-rose-100" />
            </span>
          </div>
          <span className={`text-[16.5px] leading-tight font-extrabold text-rose-100 tabular-nums ${blurClass}`}>
            {formatCurrency(todayGiven)}
          </span>
        </div>
      </div>

      {/* Slim Recovery Gauge */}
      {todayVolume > 0 && (
        <div className="mt-3.5 pt-3 border-t border-white/18 relative z-10">
          <div className="flex items-center justify-between text-[10px] font-semibold text-white/90 mb-1.5 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-200" />
              {isHi ? 'आज की वसूली' : "Today's recovery"}
            </span>
            <span className="font-bold">{collectionRate}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
            <div
              style={{ transform: `scaleX(${collectionRate / 100})` }}
              className="anim-grow-x h-full rounded-full bg-gradient-to-r from-amber-200 via-emerald-300 to-cyan-200 shadow-[0_0_10px_rgba(110,231,183,0.7)]"
            />
          </div>
        </div>
      )}
    </section>
  );
};
