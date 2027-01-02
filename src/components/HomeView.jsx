import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
  MessageCircle,
  Calendar,
  BellRing,
  ChevronRight,
  ShoppingBag,
  Scale,
  TrendingUp,
  Package,
  Truck
} from 'lucide-react';
import { HeroMetricCard } from './HeroMetricCard';
import { ActionCards } from './ActionCards';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { formatCurrency, sendWhatsAppReminder } from '../utils/whatsapp';
import { formatWeightSummary } from '../utils/units';
import { triggerHaptic } from '../utils/haptics';
import { useLanguage, parseLocalDate, formatLocalYMD } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

/**
 * Poppy Prismatic Liquid Glass Home Dashboard.
 * Combines live Sales/Bulk stats, Low Stock alerts, Reminders Hub,
 * 7-day cashflow pulse, and unified Sales + Khata feed.
 */
export const HomeView = ({
  shop,
  customers,
  accountsForLookup,
  transactions,
  sales = [],
  todaySalesStats = { revenue: 0, profit: 0, weightKg: 0, count: 0, bulkCount: 0 },
  lowStockItems = [],
  totalReceivables,
  totalPayables = 0,
  todayCollected,
  todayGiven = 0,
  onOpenTransaction,
  onOpenSell,
  onOpenSaleReceipt,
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
    (accountsForLookup || customers).forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [accountsForLookup, customers]);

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
        got: 0,
        sold: 0
      });
    }
    const idxMap = {};
    days.forEach((day, idx) => {
      idxMap[day.key] = idx;
    });

    transactions.forEach((tx) => {
      const txDate = new Date(tx.date);
      if (Number.isNaN(txDate.getTime())) return;
      const idx = idxMap[txDate.toDateString()];
      if (idx === undefined) return;
      if (tx.type === 'diya') days[idx].given += Number(tx.amount) || 0;
      else days[idx].got += Number(tx.amount) || 0;
    });

    sales.forEach((s) => {
      const sd = new Date(s.date);
      if (Number.isNaN(sd.getTime())) return;
      const idx = idxMap[sd.toDateString()];
      if (idx === undefined) return;
      days[idx].sold += Number(s.grandTotal) || 0;
    });

    const maxVal = Math.max(100, ...days.flatMap((d) => [d.given, d.got, d.sold]));
    const weekGot = days.reduce((s, d) => s + d.got, 0);
    const weekGiven = days.reduce((s, d) => s + d.given, 0);
    const weekSold = days.reduce((s, d) => s + d.sold, 0);
    return { days, maxVal, weekGot, weekGiven, weekSold };
  }, [transactions, sales, isHi]);

  const combinedFeed = useMemo(() => {
    const items = [];
    if (feedFilter === 'all' || feedFilter === 'sales') {
      sales.forEach((s) => {
        items.push({ kind: 'sale', id: `f-${s.id}`, date: s.date, data: s });
      });
    }
    if (feedFilter !== 'sales') {
      transactions
        .filter((tx) => feedFilter === 'all' || tx.type === feedFilter)
        .forEach((tx) => {
          items.push({ kind: 'tx', id: `f-${tx.id}`, date: tx.date, data: tx });
        });
    }
    return items
      .sort((a, b) => (new Date(b.date).getTime() || 0) - (new Date(a.date).getTime() || 0))
      .slice(0, 10);
  }, [transactions, sales, feedFilter]);

  const dueCount = useMemo(
    () => customers.filter((c) => c.balance > 0).length,
    [customers]
  );

  const weightTodayLabel = formatWeightSummary(todaySalesStats.weightKg || 0, lang);

  return (
    <div className="space-y-4 pb-2">
      {/* Poppy Jewel Glass Hero Deck */}
      <HeroMetricCard
        totalReceivables={totalReceivables}
        totalPayables={totalPayables}
        todayCollected={todayCollected}
        todayGiven={todayGiven}
        todaySalesStats={todaySalesStats}
        activeCount={dueCount}
      />

      {/* Poppy 2x2 Action Grid: Sell, Bulk Sell 500kg+, Gave Credit, Got Paid */}
      <ActionCards
        onOpenTransaction={onOpenTransaction}
        onOpenSell={onOpenSell}
      />

      {/* Today's Sales Snapshot Pills */}
      {(todaySalesStats.count > 0 || sales.length > 0) && (
        <div className="grid grid-cols-3 gap-2 anim-rise anim-delay-1">
          <button
            type="button"
            onClick={() => onOpenSell?.({ subTab: 'bills', bulkMode: false })}
            className="lg-surface rounded-[18px] p-2.5 text-left press-card"
          >
            <div className="w-7 h-7 rounded-[10px] lg-pill-cyan text-white flex items-center justify-center mb-1.5">
              <ShoppingBag className="w-3.5 h-3.5" />
            </div>
            <div className={`text-[13.5px] font-extrabold text-ink tabular-nums truncate ${blurClass}`}>
              {formatCurrency(todaySalesStats.revenue)}
            </div>
            <div className="text-[9.5px] font-semibold text-ink-muted truncate">
              {isHi ? `आज बिक्री (${todaySalesStats.count})` : `Sold (${todaySalesStats.count})`}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenSell?.({ subTab: 'pos', bulkMode: true })}
            className="lg-surface rounded-[18px] p-2.5 text-left press-card"
          >
            <div className="w-7 h-7 rounded-[10px] lg-pill-amber text-white flex items-center justify-center mb-1.5">
              <Scale className="w-3.5 h-3.5" />
            </div>
            <div className="text-[12.5px] font-extrabold text-ink tabular-nums truncate">
              {weightTodayLabel || '0 kg'}
            </div>
            <div className="text-[9.5px] font-semibold text-ink-muted truncate">
              {isHi ? 'वज़न बिका' : 'Weight sold'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenSell?.({ subTab: 'bills', bulkMode: false })}
            className="lg-surface rounded-[18px] p-2.5 text-left press-card"
          >
            <div className="w-7 h-7 rounded-[10px] lg-pill-emerald text-white flex items-center justify-center mb-1.5">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
            <div className={`text-[13.5px] font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums truncate ${blurClass}`}>
              {formatCurrency(todaySalesStats.profit)}
            </div>
            <div className="text-[9.5px] font-semibold text-ink-muted truncate">
              {isHi ? 'आज मुनाफा' : 'Est. profit'}
            </div>
          </button>
        </div>
      )}

      {/* Low Stock Alert Banner */}
      {lowStockItems.length > 0 && (
        <button
          type="button"
          onClick={() => {
            triggerHaptic('selection');
            onOpenSell?.({ subTab: 'catalog', catalogFilter: 'low' });
          }}
          className="anim-rise anim-delay-2 w-full lg-surface rounded-[22px] p-3.5 flex items-center justify-between gap-3 text-left press-card !border-rose-500/35"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[14px] lg-pill-rose text-white flex items-center justify-center shrink-0">
              <Package className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-bold text-ink truncate">
                {isHi ? 'लो-स्टॉक अलर्ट' : 'Low Stock Alert'}
              </div>
              <div className="text-[11px] font-medium text-ink-muted truncate">
                {isHi
                  ? `${lowStockItems.map((i) => i.name).slice(0, 2).join(', ')} कम हो गया है`
                  : `${lowStockItems.map((i) => i.name).slice(0, 2).join(', ')} running low`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-rose-500/18 text-rose-600 dark:text-rose-300 text-[10px] font-extrabold flex items-center justify-center tabular-nums">
              {lowStockItems.length}
            </span>
            <ChevronRight className="w-4 h-4 text-ink-muted" />
          </div>
        </button>
      )}

      {/* Smart Reminders Hub Banner */}
      {dueCount > 0 && (
        <button
          type="button"
          onClick={() => {
            triggerHaptic('selection');
            onOpenReminders?.();
          }}
          className="anim-rise anim-delay-2 w-full lg-surface rounded-[22px] p-3.5 flex items-center justify-between gap-3 text-left press-card"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 text-white ${
                attentionList.length > 0 ? 'lg-pill-amber' : 'lg-pill-emerald'
              }`}
            >
              <BellRing className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-bold text-ink truncate">
                {isHi ? 'रिमाइंडर हब' : 'Reminders Hub'}
              </div>
              <div className="text-[11px] font-medium text-ink-muted truncate tabular-nums">
                {attentionList.length > 0
                  ? isHi
                    ? `${attentionList.length} लोगों की तारीख / लिमिट पार`
                    : `${attentionList.length} urgent follow-ups`
                  : isHi
                  ? `${dueCount} बाकीदारों को एक टैप में याद दिलाएं`
                  : `Remind ${dueCount} due accounts in one tap`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`min-w-[22px] h-[22px] px-1.5 rounded-full text-[10px] font-extrabold flex items-center justify-center tabular-nums ${
                attentionList.length > 0
                  ? 'bg-amber-500/18 text-amber-700 dark:text-amber-300'
                  : 'bg-emerald-500/16 text-emerald-600 dark:text-emerald-300'
              }`}
            >
              {attentionList.length > 0 ? attentionList.length : dueCount}
            </span>
            <ChevronRight className="w-4 h-4 text-ink-muted" />
          </div>
        </button>
      )}

      {/* 7-Day Poppy Pulse Chart */}
      {(transactions.length > 0 || sales.length > 0) && (
        <section className="anim-rise anim-delay-2 lg-surface rounded-[24px] p-4">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <div>
              <h4 className="text-[13px] font-bold text-ink leading-tight">
                {isHi ? 'पिछले 7 दिन का हाल' : 'Last 7 Days Pulse'}
              </h4>
              <div className="flex items-center gap-2.5 mt-1 text-[9.5px] font-bold text-ink-muted tabular-nums flex-wrap">
                {sparkData.weekSold > 0 && (
                  <span className={`inline-flex items-center gap-1 ${blurClass}`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                    <span className="text-cyan-600 dark:text-cyan-300">{formatCurrency(sparkData.weekSold)}</span>
                  </span>
                )}
                <span className={`inline-flex items-center gap-1 ${blurClass}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  <span className="text-rose-600 dark:text-rose-400">{formatCurrency(sparkData.weekGiven)}</span>
                </span>
                <span className={`inline-flex items-center gap-1 ${blurClass}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">{formatCurrency(sparkData.weekGot)}</span>
                </span>
              </div>
            </div>
            <span className="lg-eyebrow px-2 py-1 rounded-full lg-subtile">7D</span>
          </div>

          <div className="relative h-[86px] pt-1">
            <div
              className="absolute inset-x-0 top-1 bottom-6 flex flex-col justify-between pointer-events-none"
              aria-hidden="true"
            >
              <div className="border-t border-dashed border-[color:var(--lg-gridline)]" />
              <div className="border-t border-dashed border-[color:var(--lg-gridline)]" />
              <div className="border-t border-[color:var(--lg-divider)]" />
            </div>

            <div className="relative flex items-end justify-between gap-1.5 h-full px-0.5">
              {sparkData.days.map((day, idx) => {
                const soldPct = Math.max(day.sold > 0 ? 12 : 4, (day.sold / sparkData.maxVal) * 100);
                const gotPct = Math.max(day.got > 0 ? 12 : 4, (day.got / sparkData.maxVal) * 100);
                const givenPct = Math.max(day.given > 0 ? 12 : 4, (day.given / sparkData.maxVal) * 100);
                return (
                  <div key={day.key} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <div className="flex items-end gap-[3px] h-[58px] w-full justify-center">
                      <div
                        style={{ height: `${soldPct}%`, animationDelay: `${idx * 25}ms` }}
                        className={`anim-grow-y w-[6px] rounded-full ${
                          day.sold > 0
                            ? 'bg-gradient-to-t from-cyan-500 to-sky-300'
                            : 'bg-slate-400/20 dark:bg-white/10'
                        }`}
                      />
                      <div
                        style={{ height: `${givenPct}%`, animationDelay: `${idx * 25 + 30}ms` }}
                        className={`anim-grow-y w-[6px] rounded-full ${
                          day.given > 0
                            ? 'bg-gradient-to-t from-rose-500 to-pink-400'
                            : 'bg-slate-400/20 dark:bg-white/10'
                        }`}
                      />
                      <div
                        style={{ height: `${gotPct}%`, animationDelay: `${idx * 25 + 55}ms` }}
                        className={`anim-grow-y w-[6px] rounded-full ${
                          day.got > 0
                            ? 'bg-gradient-to-t from-emerald-500 to-teal-300'
                            : 'bg-slate-400/20 dark:bg-white/10'
                        }`}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-ink-muted leading-none">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Urgent Follow-Ups */}
      {attentionList.length > 0 && (
        <section className="anim-rise anim-delay-3 space-y-2">
          <div className="flex items-center justify-between px-1.5">
            <span className="lg-eyebrow !text-rose-600 dark:!text-rose-400 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{t.overdueAlertsTitle}</span>
            </span>
            <span className="text-[10px] font-bold text-ink-muted tabular-nums">
              {Math.min(3, attentionList.length)} / {attentionList.length}
            </span>
          </div>

          <div className="lg-surface rounded-[24px] overflow-hidden">
            {attentionList.slice(0, 3).map((c) => (
              <div
                key={c.id}
                onClick={() => {
                  triggerHaptic('light');
                  onSelectCustomer(c);
                }}
                className="lg-list-row p-3.5 flex items-center justify-between gap-2.5 cursor-pointer press-card"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-[12px] lg-pill-rose text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                    {c.name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[13px] text-ink truncate">{c.name}</span>
                      {c.nickname && (
                        <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-300 truncate">
                          ({c.nickname})
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                      {c.isOverLimit && (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-500/14 text-rose-600 dark:text-rose-300 text-[9px] font-bold">
                          {t.overLimitLabel}
                        </span>
                      )}
                      {c.daysPast !== null && c.daysPast >= 0 && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[9px] font-bold">
                          <Calendar className="w-2.5 h-2.5" />
                          {c.daysPast === 0
                            ? isHi ? 'आज देय' : 'Due today'
                            : isHi ? `${c.daysPast} दिन लेट` : `${c.daysPast}d late`}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-[13px] font-extrabold text-rose-600 dark:text-rose-400 tabular-nums ${blurClass}`}>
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
                    className="w-8 h-8 rounded-full bg-emerald-500/16 text-emerald-600 dark:text-emerald-300 border border-emerald-500/26 flex items-center justify-center press-btn"
                    aria-label={t.reminderLabel}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Unified Activity Feed (Sales + Khata) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1.5">
          <span className="lg-eyebrow flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>{t.recentTransactions}</span>
          </span>
          <span className="text-[10px] font-bold text-ink-muted tabular-nums">
            {combinedFeed.length} {t.entries}
          </span>
        </div>

        <GlassSegmentedControl
          size="sm"
          value={feedFilter}
          onChange={setFeedFilter}
          options={[
            { value: 'all', label: t.filterAll },
            { value: 'sales', label: isHi ? 'सेल बिल' : 'Sales', activeBgClass: 'lg-tint-cyan' },
            { value: 'diya', label: t.giveCredit, activeBgClass: 'lg-tint-rose' },
            { value: 'liya', label: t.receivePayment, activeBgClass: 'lg-tint-emerald' }
          ]}
        />

        {combinedFeed.length === 0 ? (
          <div className="lg-surface rounded-[24px] p-7 text-center text-ink-muted text-xs font-semibold">
            {t.noTransactions}
          </div>
        ) : (
          <div className="lg-surface rounded-[24px] overflow-hidden">
            {combinedFeed.map((entry) => {
              if (entry.kind === 'sale') {
                const s = entry.data;
                const wLabel = formatWeightSummary(s.totalWeightKg || 0, lang);
                return (
                  <div
                    key={entry.id}
                    onClick={() => onOpenSaleReceipt?.(s)}
                    className="lg-list-row p-3.5 flex items-center justify-between gap-2.5 cursor-pointer press-card"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0 text-white ${
                          s.isBulk ? 'lg-pill-sunset' : 'lg-pill-cyan'
                        }`}
                      >
                        {s.isBulk ? <Truck className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-[13px] text-ink truncate">{s.customerName}</span>
                          <span className="text-[9px] font-extrabold text-cyan-600 dark:text-cyan-300 tabular-nums">
                            {s.invoiceNo}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10.5px] text-ink-muted mt-0.5 truncate">
                          <span>{(s.items || []).length} {isHi ? 'आइटम' : 'items'}</span>
                          {wLabel && (
                            <span className="px-1.5 py-0.5 rounded-full bg-amber-500/14 text-amber-700 dark:text-amber-300 text-[9px] font-bold tabular-nums">
                              {wLabel}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className={`font-extrabold text-[13px] text-cyan-700 dark:text-cyan-300 tabular-nums ${blurClass}`}>
                        {formatCurrency(s.grandTotal)}
                      </span>
                      <span className="block text-[10px] font-medium text-ink-muted">
                        {formatRelativeDate(s.date)}
                      </span>
                    </div>
                  </div>
                );
              }

              const tx = entry.data;
              const cust = custMap[tx.customerId];
              const isDiya = tx.type === 'diya';
              return (
                <div
                  key={entry.id}
                  onClick={() => cust && onSelectCustomer(cust)}
                  className="lg-list-row p-3.5 flex items-center justify-between gap-2.5 cursor-pointer press-card"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0 border ${
                        isDiya
                          ? 'bg-rose-500/12 border-rose-500/20 text-rose-600 dark:text-rose-400'
                          : 'bg-emerald-500/12 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {isDiya ? <ArrowUpRight className="w-4 h-4 stroke-[2.3]" /> : <ArrowDownLeft className="w-4 h-4 stroke-[2.3]" />}
                    </div>
                    <div className="min-w-0">
                      <span className="font-bold text-[13px] text-ink truncate block">
                        {cust?.name || (isHi ? 'अज्ञात' : 'Unknown')}
                      </span>
                      <span className="text-[11px] text-ink-muted truncate block">
                        {tx.tag} {tx.note ? `• ${tx.note}` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`font-extrabold text-[13px] tabular-nums ${
                        isDiya ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                      } ${blurClass}`}
                    >
                      {isDiya ? '−' : '+'} {formatCurrency(tx.amount)}
                    </span>
                    <span className="block text-[10px] font-medium text-ink-muted">
                      {formatRelativeDate(tx.date)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
