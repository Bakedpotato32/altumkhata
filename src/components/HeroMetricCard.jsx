import React, { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, TrendingUp, TrendingDown, Wallet, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency } from '../utils/whatsapp';
import { springs } from '../utils/motion';
import { triggerHaptic } from '../utils/haptics';

/**
 * Clean, focused iOS 26 Liquid Glass Hero Deck.
 * No redundant nav-bar buttons (Reports/Khata/Settings live in the bottom dock).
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

  const targetValue = mode === 'payable' && totalPayables > 0 ? totalPayables : totalReceivables;
  const [animatedTotal, setAnimatedTotal] = useState(targetValue);
  const prevRef = useRef(targetValue);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = targetValue;
    prevRef.current = endVal;

    let startTs = null;
    let rafId = null;
    const duration = 680;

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
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springs.pop}
      className={`relative overflow-hidden rounded-[2rem] p-5 text-white glass-sheen border border-white/35 shadow-[0_20px_44px_-14px_rgba(37,99,235,0.48)] ${
        mode === 'payable' && totalPayables > 0
          ? 'bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700'
          : 'bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700'
      }`}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(50% 50% at 95% 5%, rgba(125, 211, 252, 0.25) 0%, transparent 70%), radial-gradient(45% 45% at 5% 95%, rgba(232, 121, 249, 0.18) 0%, transparent 70%)'
        }}
      />

      {/* Top Row: Status + Receivable/Payable toggle (only if suppliers exist) */}
      <div className="flex items-center justify-between gap-2 mb-4 relative z-10">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/18 border border-white/25 text-[11px] font-bold text-blue-50">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
          <span>{t.heroBadge}</span>
        </div>

        {totalPayables > 0 && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              setMode((m) => (m === 'receivable' ? 'payable' : 'receivable'));
            }}
            className="px-2.5 py-1 rounded-full bg-white/18 hover:bg-white/26 border border-white/25 text-[10px] font-extrabold text-white active:scale-95 transition-transform"
          >
            {mode === 'receivable'
              ? lang === 'hi' ? 'सप्लायर देखें' : 'Payables'
              : lang === 'hi' ? 'ग्राहक देखें' : 'Receivables'}
          </button>
        )}
      </div>

      {/* Main Amount */}
      <div className="mb-4 relative z-10">
        <p className="text-xs font-semibold text-indigo-100/90 mb-1">
          {mode === 'payable' && totalPayables > 0 ? t.totalPayables : t.totalReceivables}
        </p>
        <div className={`text-[2.45rem] leading-none font-black tracking-tight tabular-nums ${blurClass}`}>
          {formatCurrency(animatedTotal)}
        </div>
        <div className="flex items-center gap-1.5 mt-2 text-[11px] font-semibold text-indigo-100/85">
          <Wallet className="w-3.5 h-3.5 text-sky-200" />
          <span className="tabular-nums">{activeCount}</span>
          <span>{t.netActiveCustomers}</span>
        </div>
      </div>

      {/* Today's Split Frosted Pills */}
      <div className="grid grid-cols-2 gap-2.5 relative z-10">
        <div className="rounded-2xl p-3 bg-white/14 border border-white/20">
          <div className="flex items-center justify-between text-emerald-100 mb-0.5">
            <span className="text-[10px] font-bold">{t.todayCollected}</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-300" />
          </div>
          <span className={`text-base font-black text-emerald-200 tabular-nums ${blurClass}`}>
            {formatCurrency(todayCollected)}
          </span>
        </div>

        <div className="rounded-2xl p-3 bg-white/14 border border-white/20">
          <div className="flex items-center justify-between text-rose-100 mb-0.5">
            <span className="text-[10px] font-bold">{t.todayGiven}</span>
            <TrendingDown className="w-3.5 h-3.5 text-rose-300" />
          </div>
          <span className={`text-base font-black text-rose-200 tabular-nums ${blurClass}`}>
            {formatCurrency(todayGiven)}
          </span>
        </div>
      </div>

      {/* Today Recovery Bar */}
      {todayVolume > 0 && (
        <div className="mt-3 relative z-10">
          <div className="flex items-center justify-between text-[10px] font-bold text-indigo-100/90 mb-1 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-300" />
              {lang === 'hi' ? 'आज की वसूली' : "Today's recovery"}
            </span>
            <span>{collectionRate}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/18 overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: collectionRate / 100 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="h-full origin-left rounded-full bg-gradient-to-r from-emerald-300 to-teal-200"
            />
          </div>
        </div>
      )}
    </motion.div>
  );
};
