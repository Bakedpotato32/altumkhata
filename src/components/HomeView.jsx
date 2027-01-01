import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Clock,
  TrendingUp,
  TrendingDown,
  MessageCircle,
  Calendar,
  BellRing,
  ChevronRight
} from 'lucide-react';
import { HeroMetricCard } from './HeroMetricCard';
import { ActionCards } from './ActionCards';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { formatCurrency, sendWhatsAppReminder } from '../utils/whatsapp';
import { triggerHaptic } from '../utils/haptics';
import { useLanguage, parseLocalDate, formatLocalYMD } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

/**
 * Clean, distraction-free Home Dashboard:
 * Zero duplicated nav buttons (Khata/Reports/Settings live only in the floating dock).
 */
export const HomeView = ({
  shop,
  customers,
  transactions,
  totalReceivables,
  totalPayables = 0,
  todayCollected,
  todayGiven = 0,
  onOpenTransaction,
  onOpenReminders,
  onSelectCustomer,
  onMarkReminded
}) => {
  const { t, lang, formatRelativeDate } = useLanguage();
  const { hideBalances } = useTheme();
  const isHi = lang === 'hi';
  const [feedFilter, setFeedFilter] = useState('all');

  const blurClass = hideBalances ? 'balance-hidden' : 'balance-visible';

  const custMap = useMemo(() => {
    const map = {};
    customers.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [customers]);

  // Overdue / Over-limit follow-ups
  const attentionList = useMemo(() => {
    const todayYmd = formatLocalYMD(new Date());
    return customers
      .filter((c) => {
        if (c.balance <= 0) return false;
        const isOverLimit = c.creditLimit > 0 && c.balance > c.creditLimit;
        const isOverdueDate = c.promiseDate && c.promiseDate <= todayYmd;
        return isOverLimit || isOverdueDate;
      })
      .map((c) => {
        const isOverLimit = c.creditLimit > 0 && c.balance > c.creditLimit;
        const dueDate = c.promiseDate ? parseLocalDate(c.promiseDate) : null;
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const daysPast = dueDate ? Math.floor((todayStart - dueDate) / 86400000) : null;
        return { ...c, isOverLimit, daysPast };
      })
      .sort((a, b) => (b.daysPast ?? -999) - (a.daysPast ?? -999) || b.balance - a.balance);
  }, [customers]);

  // 7-day cashflow mini chart (pure SVG)
  const sparkData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      days.push({
        key: d.toDateString(),
        label: d.toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', { weekday: 'narrow' }),
        given: 0,
        got: 0
      });
    }
    const idxMap = {};
    days.forEach((day, idx) => {
      idxMap[day.key] = idx;
    });

    transactions.forEach((tx) => {
      const key = new Date(tx.date).toDateString();
      const idx = idxMap[key];
      if (idx === undefined) return;
      if (tx.type === 'diya') days[idx].given += Number(tx.amount) || 0;
      else days[idx].got += Number(tx.amount) || 0;
    });

    const maxVal = Math.max(100, ...days.flatMap((d) => [d.given, d.got]));
    const weekGot = days.reduce((s, d) => s + d.got, 0);
    const weekGiven = days.reduce((s, d) => s + d.given, 0);
    return { days, maxVal, weekGot, weekGiven };
  }, [transactions, isHi]);

  const filteredFeed = useMemo(() => {
    return [...transactions]
      .filter((tx) => feedFilter === 'all' || tx.type === feedFilter)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 8);
  }, [transactions, feedFilter]);

  const dueCount = useMemo(
    () => customers.filter((c) => c.balance > 0).length,
    [customers]
  );

  const paymentModeLabel = (mode) => {
    if (mode === 'upi') return 'UPI';
    if (mode === 'bank') return isHi ? 'बैंक' : 'Bank';
    if (mode === 'cash') return isHi ? 'कैश' : 'Cash';
    return null;
  };

  return (
    <div className="space-y-4 pb-2">
      {/* Focused Hero Glass Deck */}
      <HeroMetricCard
        totalReceivables={totalReceivables}
        totalPayables={totalPayables}
        todayCollected={todayCollected}
        todayGiven={todayGiven}
        activeCount={dueCount}
      />

      {/* Primary Action Cards (Coral-Rose Credit / Emerald Payment) */}
      <ActionCards onOpenTransaction={onOpenTransaction} />

      {/* Smart Reminders Hub Banner (only when someone owes money) */}
      {dueCount > 0 && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            triggerHaptic('selection');
            onOpenReminders?.();
          }}
          className="w-full lg-surface rounded-2xl p-3.5 flex items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              attentionList.length > 0
                ? 'bg-amber-500/15 text-amber-600'
                : 'bg-emerald-500/15 text-emerald-600'
            }`}>
              <BellRing className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black text-ink truncate">
                {isHi ? 'रिमाइंडर हब' : 'Reminders Hub'}
              </div>
              <div className="text-[11px] font-medium text-ink-muted truncate tabular-nums">
                {attentionList.length > 0
                  ? isHi
                    ? `${attentionList.length} लोगों की तारीख / लिमिट पार`
                    : `${attentionList.length} urgent follow-ups`
                  : isHi
                  ? `${dueCount} बाकीदारों को एक टैप में याद दिलाएं`
                  : `Send reminders to ${dueCount} due accounts`}
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
        </motion.button>
      )}

      {/* Compact 7-Day Cashflow Visual */}
      {transactions.length > 0 && (
        <div className="lg-surface rounded-[1.75rem] p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-black text-ink">
              {isHi ? 'पिछले 7 दिन' : 'Last 7 Days'}
            </h4>
            <p className={`text-[10px] font-semibold text-ink-muted tabular-nums ${blurClass}`}>
              <span className="text-emerald-600 font-bold">+{formatCurrency(sparkData.weekGot)}</span>
              {' • '}
              <span className="text-rose-600 font-bold">-{formatCurrency(sparkData.weekGiven)}</span>
            </p>
          </div>

          <div className="flex items-end justify-between gap-2 h-20 px-1">
            {sparkData.days.map((day) => {
              const gotPct = Math.max(day.got > 0 ? 10 : 3, (day.got / sparkData.maxVal) * 100);
              const givenPct = Math.max(day.given > 0 ? 10 : 3, (day.given / sparkData.maxVal) * 100);
              return (
                <div key={day.key} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <div className="flex items-end gap-1 h-14 w-full justify-center">
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                      style={{ height: `${givenPct}%` }}
                      className={`w-2.5 rounded-t-full origin-bottom ${
                        day.given > 0
                          ? 'bg-gradient-to-t from-rose-500 to-pink-400'
                          : 'bg-slate-400/20'
                      }`}
                    />
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.55, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
                      style={{ height: `${gotPct}%` }}
                      className={`w-2.5 rounded-t-full origin-bottom ${
                        day.got > 0
                          ? 'bg-gradient-to-t from-emerald-500 to-teal-300'
                          : 'bg-slate-400/20'
                      }`}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-ink-muted">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Urgent Follow-Ups */}
      {attentionList.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-extrabold text-rose-600 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{t.overdueAlertsTitle}</span>
            </span>
          </div>

          <div className="space-y-2">
            {attentionList.slice(0, 3).map((c) => (
              <motion.div
                key={c.id}
                whileTap={{ scale: 0.985 }}
                onClick={() => {
                  triggerHaptic('light');
                  onSelectCustomer(c);
                }}
                className="lg-surface rounded-2xl p-3 flex items-center justify-between gap-2 border-l-4 border-l-rose-500 cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-xs text-ink truncate">{c.name}</span>
                    {c.nickname && (
                      <span className="text-[10px] font-bold text-indigo-600 truncate">
                        ({c.nickname})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap mt-1">
                    {c.isOverLimit && (
                      <span className="px-1.5 py-0.5 rounded-md bg-rose-500/12 text-rose-600 text-[9px] font-extrabold">
                        {t.overLimitLabel}
                      </span>
                    )}
                    {c.daysPast !== null && c.daysPast >= 0 && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-600 text-[9px] font-extrabold">
                        <Calendar className="w-2.5 h-2.5" />
                        {c.daysPast === 0
                          ? isHi ? 'आज देय' : 'Due today'
                          : isHi ? `${c.daysPast} दिन लेट` : `${c.daysPast}d late`}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-xs font-black text-rose-600 tabular-nums ${blurClass}`}>
                    {formatCurrency(c.balance)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerHaptic('medium');
                      onMarkReminded?.(c.id);
                      sendWhatsAppReminder({ customer: c, shop, mode: 'polite', lang });
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 font-extrabold text-[10px] border border-emerald-500/25 flex items-center gap-1 active:scale-95 transition-transform"
                  >
                    <MessageCircle className="w-3 h-3" />
                    <span>{t.reminderLabel}</span>
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Filterable Recent Activity Feed */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-extrabold text-ink-secondary flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>{t.recentTransactions}</span>
          </span>
          <span className="text-[10px] font-bold text-ink-muted tabular-nums">
            {filteredFeed.length} {t.entries}
          </span>
        </div>

        <GlassSegmentedControl
          layoutId="home-feed-filter"
          size="sm"
          value={feedFilter}
          onChange={setFeedFilter}
          options={[
            { value: 'all', label: t.filterAll },
            {
              value: 'diya',
              label: t.giveCredit,
              activeBgClass: 'bg-gradient-to-r from-rose-500 to-pink-600 shadow-rose-500/25'
            },
            {
              value: 'liya',
              label: t.receivePayment,
              activeBgClass: 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/25'
            }
          ]}
        />

        {filteredFeed.length === 0 ? (
          <div className="lg-surface rounded-2xl p-6 text-center text-ink-muted text-xs font-semibold">
            {t.noTransactions}
          </div>
        ) : (
          <div className="space-y-1.5">
            {filteredFeed.map((tx) => {
              const cust = custMap[tx.customerId];
              const isDiya = tx.type === 'diya';
              const modeChip = !isDiya ? paymentModeLabel(tx.paymentMode) : null;
              return (
                <motion.div
                  key={tx.id}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => cust && onSelectCustomer(cust)}
                  className="lg-surface rounded-2xl p-3 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isDiya
                          ? 'bg-rose-500/12 text-rose-600'
                          : 'bg-emerald-500/12 text-emerald-600'
                      }`}
                    >
                      {isDiya ? <TrendingDown className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="font-extrabold text-xs text-ink truncate">
                          {cust?.name || (isHi ? 'अज्ञात' : 'Unknown')}
                        </span>
                        {modeChip && (
                          <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/12 text-emerald-600 text-[9px] font-extrabold shrink-0">
                            {modeChip}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-ink-muted truncate block">
                        {tx.tag} {tx.note ? `• ${tx.note}` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`font-black text-xs tabular-nums ${
                        isDiya ? 'text-rose-600' : 'text-emerald-600'
                      } ${blurClass}`}
                    >
                      {isDiya ? '-' : '+'} {formatCurrency(tx.amount)}
                    </span>
                    <span className="block text-[9px] font-semibold text-ink-muted">
                      {formatRelativeDate(tx.date)}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
