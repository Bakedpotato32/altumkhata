import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  BookOpen,
  TrendingUp,
  TrendingDown,
  MapPin,
  FileSpreadsheet,
  Clock,
  ShoppingBag,
  Scale,
  Truck
} from 'lucide-react';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { CashbookView } from './CashbookView';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from './GlassToast';
import { formatCurrency } from '../utils/whatsapp';
import { exportCustomersCsv, exportTransactionsCsv, exportSalesCsv } from '../utils/export';
import { formatWeightSummary } from '../utils/units';
import { triggerHaptic } from '../utils/haptics';

export const ReportsView = ({
  customers = [],
  allAccounts = [],
  transactions = [],
  cashbook = [],
  sales = [],
  onSelectCustomer,
  onAddCashbookEntry,
  onDeleteCashbookEntry
}) => {
  const { lang, t, weekdayNames } = useLanguage();
  const { hideBalances } = useTheme();
  const { showToast } = useToast();
  const isHi = lang === 'hi';
  const blurClass = hideBalances ? 'balance-hidden' : 'balance-visible';

  const [subTab, setSubTab] = useState('sales');
  const [period, setPeriod] = useState('7d');

  const customerIdSet = useMemo(() => new Set(customers.map((c) => c.id)), [customers]);
  const customerTxs = useMemo(
    () => transactions.filter((tx) => customerIdSet.has(tx.customerId)),
    [transactions, customerIdSet]
  );

  const filteredTxs = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setDate(tomorrowStart.getDate() + 1);
    return customerTxs.filter((tx) => {
      const txDate = new Date(tx.date);
      if (Number.isNaN(txDate.getTime())) return false;
      if (period === 'today') return txDate >= todayStart && txDate < tomorrowStart;
      const txDayStart = new Date(txDate);
      txDayStart.setHours(0, 0, 0, 0);
      const diffMs = todayStart - txDayStart;
      if (period === '7d') return diffMs >= 0 && diffMs <= 6 * 86400000;
      if (period === '30d') return diffMs >= 0 && diffMs <= 29 * 86400000;
      return true;
    });
  }, [customerTxs, period]);

  const summary = useMemo(() => {
    const given = filteredTxs
      .filter((tx) => tx.type === 'diya')
      .reduce((s, tx) => s + (Number(tx.amount) || 0), 0);
    const got = filteredTxs
      .filter((tx) => tx.type === 'liya')
      .reduce((s, tx) => s + (Number(tx.amount) || 0), 0);
    const total = given + got;
    const efficiency = total > 0 ? Math.round((got / total) * 100) : 0;
    return { given, got, net: got - given, efficiency };
  }, [filteredTxs]);

  const chartDays = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      days.push({
        key: d.toDateString(),
        label: weekdayNames[d.getDay()],
        given: 0,
        got: 0
      });
    }
    const map = {};
    days.forEach((d, idx) => {
      map[d.key] = idx;
    });
    customerTxs.forEach((tx) => {
      const txDate = new Date(tx.date);
      if (Number.isNaN(txDate.getTime())) return;
      const idx = map[txDate.toDateString()];
      if (idx === undefined) return;
      if (tx.type === 'diya') days[idx].given += Number(tx.amount) || 0;
      else days[idx].got += Number(tx.amount) || 0;
    });
    const maxVal = Math.max(100, ...days.flatMap((d) => [d.given, d.got]));
    return { days, maxVal };
  }, [customerTxs, weekdayNames]);

  const aging = useMemo(() => {
    const now = Date.now();
    const buckets = { fresh: 0, mid: 0, old: 0 };
    customers
      .filter((c) => c.balance > 0)
      .forEach((c) => {
        const refDate = c.lastTxDate || c.createdAt;
        const refTime = new Date(refDate).getTime();
        const ageDays = Number.isNaN(refTime) ? 0 : Math.floor((now - refTime) / 86400000);
        if (ageDays <= 7) buckets.fresh += c.balance;
        else if (ageDays <= 30) buckets.mid += c.balance;
        else buckets.old += c.balance;
      });
    const total = Math.max(1, buckets.fresh + buckets.mid + buckets.old);
    return { ...buckets, total };
  }, [customers]);

  const topDebtors = useMemo(() => {
    return customers
      .filter((c) => c.balance > 0)
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 5);
  }, [customers]);

  const areaBreakdown = useMemo(() => {
    const map = {};
    customers
      .filter((c) => c.balance > 0)
      .forEach((c) => {
        const area = c.village || (isHi ? 'अन्य' : 'Other');
        map[area] = (map[area] || 0) + c.balance;
      });
    const list = Object.entries(map)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
    const maxAmt = Math.max(1, ...list.map((a) => a.amount));
    return { list, maxAmt };
  }, [customers, isHi]);

  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (summary.efficiency / 100) * circumference;

  const handleExport = async (kind) => {
    try {
      triggerHaptic('light');
      const res =
        kind === 'accounts'
          ? await exportCustomersCsv(allAccounts, lang)
          : kind === 'sales'
          ? await exportSalesCsv(sales, lang)
          : await exportTransactionsCsv(transactions, allAccounts, lang);
      if (!res?.cancelled) {
        showToast({ message: isHi ? 'CSV फाइल तैयार!' : 'CSV exported!', type: 'success' });
      }
    } catch {
      showToast({ message: isHi ? 'एक्सपोर्ट नहीं हुआ।' : 'Export failed.', type: 'error' });
    }
  };

  const filteredSales = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setDate(tomorrowStart.getDate() + 1);
    return sales.filter((s) => {
      const sd = new Date(s.date);
      if (Number.isNaN(sd.getTime())) return false;
      if (period === 'today') return sd >= todayStart && sd < tomorrowStart;
      const sDayStart = new Date(sd);
      sDayStart.setHours(0, 0, 0, 0);
      const diffMs = todayStart - sDayStart;
      if (period === '7d') return diffMs >= 0 && diffMs <= 6 * 86400000;
      if (period === '30d') return diffMs >= 0 && diffMs <= 29 * 86400000;
      return true;
    });
  }, [sales, period]);

  const salesStats = useMemo(() => {
    const map = {};
    let revenue = 0;
    let profit = 0;
    let discount = 0;
    let weightKg = 0;
    let bulkCount = 0;
    let paidAmt = 0;
    let dueAmt = 0;

    filteredSales.forEach((s) => {
      revenue += Number(s.grandTotal) || 0;
      profit += Number(s.estimatedProfit) || 0;
      discount += Number(s.discountAmt) || 0;
      weightKg += Number(s.totalWeightKg) || 0;
      paidAmt += Number(s.paidAmount) || 0;
      dueAmt += Number(s.dueAmount) || 0;
      if (s.isBulk) bulkCount += 1;

      (s.items || []).forEach((it) => {
        const key = (it.name || 'Item').trim();
        if (!map[key]) map[key] = { name: key, revenue: 0, weightKg: 0, count: 0 };
        map[key].revenue += Number(it.total) || 0;
        map[key].weightKg += Number(it.weightKg) || 0;
        map[key].count += 1;
      });
    });

    const topItems = Object.values(map)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);
    const maxItemRev = Math.max(1, ...topItems.map((i) => i.revenue));

    return {
      count: filteredSales.length,
      bulkCount,
      revenue,
      profit,
      discount,
      weightKg,
      paidAmt,
      dueAmt,
      topItems,
      maxItemRev
    };
  }, [filteredSales]);

  return (
    <div className="space-y-4 pb-3">
      {/* Header */}
      <div className="px-0.5">
        <h2 className="text-[22px] font-extrabold text-ink tracking-[-0.025em] leading-tight">
          {t.reportsTitle}
        </h2>
        <p className="text-xs text-ink-muted font-medium mt-0.5">
          {isHi ? 'पूरी दुकान की कमाई, बाकी और रोज़नामचा' : 'Track collections, aging & daily cash'}
        </p>
      </div>

      {/* Sales ↔ Analytics ↔ Cashbook Switcher */}
      <GlassSegmentedControl
        layoutId="reports-subtab-seg"
        size="sm"
        value={subTab}
        onChange={setSubTab}
        options={[
          {
            value: 'sales',
            label: isHi ? 'सेल रिपोर्ट' : 'Sales',
            icon: ShoppingBag,
            activeBgClass: 'lg-tint-cyan'
          },
          { value: 'analytics', label: isHi ? 'खाता' : 'Khata', icon: BarChart3 },
          {
            value: 'cashbook',
            label: t.cashbook,
            icon: BookOpen,
            activeBgClass: 'lg-tint-emerald'
          }
        ]}
      />

      {subTab === 'sales' ? (
        <div className="space-y-3.5">
          {/* Period Filter */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'today', label: t.today },
              { id: '7d', label: isHi ? '7 दिन' : '7 Days' },
              { id: '30d', label: isHi ? '30 दिन' : '30 Days' },
              { id: 'all', label: t.filterAll }
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setPeriod(p.id);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap press-btn ${
                  period === p.id ? 'lg-pill-cyan text-white' : 'lg-pill text-ink-secondary'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Hero Sales Revenue & Profit */}
          <div className="rounded-[26px] p-4.5 lg-tint-cyan text-white glass-sheen space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.06em] text-white/85">
                  {isHi ? 'कुल बिक्री' : 'Total Sales Revenue'}
                </span>
                <div className={`text-[2.1rem] leading-tight font-extrabold tabular-nums mt-0.5 ${blurClass}`}>
                  {formatCurrency(salesStats.revenue)}
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-white/80 block">
                  {isHi ? 'अनुमानित मुनाफा' : 'Est. Profit'}
                </span>
                <span className={`text-lg font-extrabold text-emerald-100 tabular-nums ${blurClass}`}>
                  +{formatCurrency(salesStats.profit)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-[14px] bg-black/15 border border-white/18 p-2">
                <div className="text-[13px] font-extrabold tabular-nums">{salesStats.count}</div>
                <div className="text-[9px] text-white/85 font-semibold">{isHi ? 'बिल' : 'Bills'}</div>
              </div>
              <div className="rounded-[14px] bg-black/15 border border-white/18 p-2">
                <div className="text-[13px] font-extrabold tabular-nums inline-flex items-center gap-0.5">
                  <Truck className="w-3 h-3" />
                  {salesStats.bulkCount}
                </div>
                <div className="text-[9px] text-white/85 font-semibold">{isHi ? 'थोक' : 'Bulk'}</div>
              </div>
              <div className="rounded-[14px] bg-black/15 border border-white/18 p-2">
                <div className="text-[11px] font-extrabold tabular-nums truncate">
                  {formatWeightSummary(salesStats.weightKg, lang) || '0 kg'}
                </div>
                <div className="text-[9px] text-white/85 font-semibold">{isHi ? 'वज़न' : 'Sold Wt'}</div>
              </div>
            </div>
          </div>

          {/* Collected vs Credit Split */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="lg-surface rounded-[20px] p-3">
              <span className="text-[10px] font-bold text-ink-muted block">{isHi ? 'कैश/UPI मिला' : 'Paid Collected'}</span>
              <span className={`text-[16px] font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums ${blurClass}`}>
                {formatCurrency(salesStats.paidAmt)}
              </span>
            </div>
            <div className="lg-surface rounded-[20px] p-3">
              <span className="text-[10px] font-bold text-ink-muted block">{isHi ? 'बिल उधार बाकी' : 'Bill Credit Due'}</span>
              <span className={`text-[16px] font-extrabold text-rose-600 dark:text-rose-400 tabular-nums ${blurClass}`}>
                {formatCurrency(salesStats.dueAmt)}
              </span>
            </div>
          </div>

          {/* Top Selling Items */}
          {salesStats.topItems.length === 0 ? (
            <div className="lg-surface rounded-[24px] p-8 text-center text-xs font-semibold text-ink-muted">
              {isHi ? 'इस अवधि में कोई सेल बिल नहीं है।' : 'No sales bills in this period yet.'}
            </div>
          ) : (
            <section className="lg-surface rounded-[24px] p-4 space-y-3">
              <h3 className="text-[13px] font-bold text-ink flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-amber-500" />
                <span>{isHi ? 'सबसे ज़्यादा बिकने वाले आइटम' : 'Top Selling Items'}</span>
              </h3>
              {salesStats.topItems.map((it) => (
                <div key={it.name} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] gap-2 tabular-nums">
                    <span className="font-bold text-ink truncate">
                      {it.name}
                      {it.weightKg > 0 && (
                        <span className="ml-1.5 text-[9.5px] font-bold text-amber-600 dark:text-amber-300">
                          ({formatWeightSummary(it.weightKg, lang)})
                        </span>
                      )}
                    </span>
                    <span className={`font-extrabold text-ink shrink-0 ${blurClass}`}>{formatCurrency(it.revenue)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-500/14 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500"
                      style={{ width: `${Math.max(5, (it.revenue / salesStats.maxItemRev) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </section>
          )}

          <button
            type="button"
            onClick={() => handleExport('sales')}
            className="w-full py-3 rounded-[18px] lg-pill text-ink font-bold text-xs flex items-center justify-center gap-1.5 press-btn"
          >
            <FileSpreadsheet className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>{isHi ? 'सेल बिल CSV डाउनलोड करें' : 'Export Sales CSV'}</span>
          </button>
        </div>
      ) : subTab === 'cashbook' ? (
        <CashbookView
          cashbook={cashbook}
          transactions={customerTxs}
          onAddCashbookEntry={onAddCashbookEntry}
          onDeleteCashbookEntry={onDeleteCashbookEntry}
        />
      ) : (
        <div className="space-y-3.5">
          {/* Period Filter */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'today', label: t.today },
              { id: '7d', label: isHi ? '7 दिन' : '7 Days' },
              { id: '30d', label: isHi ? '30 दिन' : '30 Days' },
              { id: 'all', label: t.filterAll }
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setPeriod(p.id);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap press-btn ${
                  period === p.id
                    ? 'lg-tint-brand text-white'
                    : 'lg-pill text-ink-secondary'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* KPI Deck + Luminous SVG Efficiency Ring */}
          <section className="lg-elevated rounded-[26px] p-4 flex items-center justify-between gap-3">
            <div className="space-y-2.5 flex-1 min-w-0">
              <div className="flex items-center gap-2.5 p-2 rounded-[16px] lg-subtile">
                <div className="w-8 h-8 rounded-[11px] bg-emerald-500/15 border border-emerald-500/22 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-semibold text-ink-muted block leading-tight">
                    {t.receivePayment}
                  </span>
                  <span className={`text-[15px] font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums ${blurClass}`}>
                    {formatCurrency(summary.got)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2.5 p-2 rounded-[16px] lg-subtile">
                <div className="w-8 h-8 rounded-[11px] bg-rose-500/15 border border-rose-500/22 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
                  <TrendingDown className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-semibold text-ink-muted block leading-tight">
                    {t.giveCredit}
                  </span>
                  <span className={`text-[15px] font-extrabold text-rose-600 dark:text-rose-400 tabular-nums ${blurClass}`}>
                    {formatCurrency(summary.given)}
                  </span>
                </div>
              </div>
            </div>

            <div className="relative w-[86px] h-[86px] flex items-center justify-center shrink-0">
              <svg width="78" height="78" viewBox="0 0 78 78" className="-rotate-90">
                <circle
                  cx="39"
                  cy="39"
                  r={radius}
                  stroke="currentColor"
                  strokeWidth="7"
                  fill="none"
                  className="text-slate-400/20 dark:text-white/10"
                />
                <circle
                  cx="39"
                  cy="39"
                  r={radius}
                  stroke="#10b981"
                  strokeWidth="7"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[15px] font-extrabold text-ink tabular-nums leading-none">
                  {summary.efficiency}%
                </span>
                <span className="text-[8.5px] font-bold text-ink-muted mt-1">
                  {isHi ? 'वसूली' : 'Recovery'}
                </span>
              </div>
            </div>
          </section>

          {/* 7-Day Bar Chart with Gridlines */}
          <section className="lg-surface rounded-[24px] p-4">
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="text-[13px] font-bold text-ink">
                {isHi ? 'रोज़ का उधार vs जमा' : 'Daily Credit vs Collection'}
              </h3>
              <div className="flex items-center gap-2.5 text-[10px] font-semibold text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  {isHi ? 'उधार' : 'Given'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {isHi ? 'जमा' : 'Got'}
                </span>
              </div>
            </div>

            <div className="relative h-28 pt-1">
              <div
                className="absolute inset-x-0 top-1 bottom-6 flex flex-col justify-between pointer-events-none"
                aria-hidden="true"
              >
                <div className="border-t border-dashed border-[color:var(--lg-gridline)]" />
                <div className="border-t border-dashed border-[color:var(--lg-gridline)]" />
                <div className="border-t border-[color:var(--lg-divider)]" />
              </div>

              <div className="relative flex items-end justify-between gap-2 h-full px-1">
                {chartDays.days.map((d, idx) => {
                  const givenH = Math.max(d.given > 0 ? 12 : 4, (d.given / chartDays.maxVal) * 100);
                  const gotH = Math.max(d.got > 0 ? 12 : 4, (d.got / chartDays.maxVal) * 100);
                  return (
                    <div key={d.key} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                      <div className="flex items-end gap-1 h-20 w-full justify-center">
                        <div
                          style={{ height: `${givenH}%`, animationDelay: `${idx * 35}ms` }}
                          className={`anim-grow-y w-2.5 rounded-full ${
                            d.given > 0
                              ? 'bg-gradient-to-t from-rose-500/90 to-pink-400/90'
                              : 'bg-slate-400/20 dark:bg-white/10'
                          }`}
                        />
                        <div
                          style={{ height: `${gotH}%`, animationDelay: `${idx * 35 + 45}ms` }}
                          className={`anim-grow-y w-2.5 rounded-full ${
                            d.got > 0
                              ? 'bg-gradient-to-t from-emerald-500/90 to-teal-300/90'
                              : 'bg-slate-400/20 dark:bg-white/10'
                          }`}
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-ink-muted leading-none">
                        {d.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Aging Analysis */}
          <section className="lg-surface rounded-[24px] p-4 space-y-3">
            <h3 className="text-[13px] font-bold text-ink flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              <span>{isHi ? 'कितना पुराना बाकी है?' : 'Due Aging'}</span>
            </h3>
            {[
              { label: isHi ? '0–7 दिन' : '0–7 days', amt: aging.fresh, bar: 'from-emerald-500 to-teal-400' },
              { label: isHi ? '8–30 दिन' : '8–30 days', amt: aging.mid, bar: 'from-amber-400 to-orange-500' },
              { label: isHi ? '30+ दिन' : '30+ days', amt: aging.old, bar: 'from-rose-500 to-red-500' }
            ].map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-semibold tabular-nums">
                  <span className="text-ink-secondary">{row.label}</span>
                  <span className={`font-bold text-ink ${blurClass}`}>{formatCurrency(row.amt)}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-500/14 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${row.bar}`}
                    style={{ width: `${Math.max(row.amt > 0 ? 4 : 0, (row.amt / aging.total) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </section>

          {/* Top Debtors — Clean Inset Grouped Glass List */}
          {topDebtors.length > 0 && (
            <section className="space-y-2">
              <div className="px-1.5">
                <span className="lg-eyebrow">
                  {isHi ? 'सबसे ज़्यादा बाकी वाले' : 'Top Due Accounts'}
                </span>
              </div>
              <div className="lg-surface rounded-[24px] overflow-hidden">
                {topDebtors.map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectCustomer?.(c)}
                    className="lg-list-row w-full px-4 py-3 flex items-center justify-between gap-2.5 text-left press-card"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-full lg-subtile text-[10px] font-extrabold text-ink-secondary flex items-center justify-center shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold text-ink truncate">{c.name}</div>
                        <div className="text-[10.5px] text-ink-muted truncate">{c.village}</div>
                      </div>
                    </div>
                    <span className={`text-[13px] font-extrabold text-rose-600 dark:text-rose-400 tabular-nums shrink-0 ${blurClass}`}>
                      {formatCurrency(c.balance)}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Area / Village Breakdown */}
          {areaBreakdown.list.length > 0 && (
            <section className="lg-surface rounded-[24px] p-4 space-y-3">
              <h3 className="text-[13px] font-bold text-ink flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                <span>{isHi ? 'गाँव / एरिया के हिसाब से बाकी' : 'Dues by Area'}</span>
              </h3>
              {areaBreakdown.list.map((area) => (
                <div key={area.name} className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-semibold tabular-nums">
                    <span className="text-ink-secondary">{area.name}</span>
                    <span className={`font-bold text-ink ${blurClass}`}>{formatCurrency(area.amount)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-500/14 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-sky-400"
                      style={{ width: `${(area.amount / areaBreakdown.maxAmt) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* Export Buttons */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleExport('accounts')}
              className="py-3 rounded-[18px] lg-pill text-ink font-bold text-xs flex items-center justify-center gap-1.5 press-btn"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{isHi ? 'खाता CSV' : 'Accounts CSV'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleExport('ledger')}
              className="py-3 rounded-[18px] lg-pill text-ink font-bold text-xs flex items-center justify-center gap-1.5 press-btn"
            >
              <FileSpreadsheet className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>{isHi ? 'लेजर CSV' : 'Ledger CSV'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
