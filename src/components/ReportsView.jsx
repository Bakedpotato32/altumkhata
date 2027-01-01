import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  BookOpen,
  TrendingUp,
  TrendingDown,
  MapPin,
  FileSpreadsheet,
  Clock
} from 'lucide-react';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { CashbookView } from './CashbookView';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from './GlassToast';
import { formatCurrency } from '../utils/whatsapp';
import { exportCustomersCsv, exportTransactionsCsv } from '../utils/export';
import { triggerHaptic } from '../utils/haptics';

export const ReportsView = ({
  customers = [],
  allAccounts = [],
  transactions = [],
  cashbook = [],
  onSelectCustomer,
  onAddCashbookEntry,
  onDeleteCashbookEntry
}) => {
  const { lang, t, weekdayNames } = useLanguage();
  const { hideBalances } = useTheme();
  const { showToast } = useToast();
  const isHi = lang === 'hi';
  const blurClass = hideBalances ? 'balance-hidden' : 'balance-visible';

  const [subTab, setSubTab] = useState('analytics'); // 'analytics' | 'cashbook'
  const [period, setPeriod] = useState('7d'); // 'today' | '7d' | '30d' | 'all'

  // Only include customer transactions in cashbook drawer & customer analytics
  const customerIdSet = useMemo(() => new Set(customers.map((c) => c.id)), [customers]);
  const customerTxs = useMemo(
    () => transactions.filter((tx) => customerIdSet.has(tx.customerId)),
    [transactions, customerIdSet]
  );

  // Filter transactions by selected period (aligned to local day starts, excludes future dates)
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

  // 7-day bar buckets for crisp animated chart (safe Devanagari weekday names)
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

  // Aging analysis across due customers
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

  // Top debtors
  const topDebtors = useMemo(() => {
    return customers
      .filter((c) => c.balance > 0)
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 5);
  }, [customers]);

  // Village / Area breakdown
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

  // SVG Donut math
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (summary.efficiency / 100) * circumference;

  const handleExport = async (kind) => {
    try {
      triggerHaptic('light');
      const res =
        kind === 'accounts'
          ? await exportCustomersCsv(allAccounts, lang)
          : await exportTransactionsCsv(transactions, allAccounts, lang);
      if (!res?.cancelled) {
        showToast({ message: isHi ? 'CSV फाइल तैयार!' : 'CSV exported!', type: 'success' });
      }
    } catch {
      showToast({ message: isHi ? 'एक्सपोर्ट नहीं हुआ।' : 'Export failed.', type: 'error' });
    }
  };

  return (
    <div className="space-y-4 pb-3">
      {/* Header */}
      <div>
        <h2 className="text-xl font-black text-ink tracking-tight">{t.reportsTitle}</h2>
        <p className="text-xs text-ink-muted font-medium">
          {isHi ? 'पूरी दुकान की कमाई, बाकी और रोज़नामचा' : 'Track collections, aging & daily cash'}
        </p>
      </div>

      {/* Analytics ↔ Cashbook Switcher */}
      <GlassSegmentedControl
        layoutId="reports-subtab-seg"
        value={subTab}
        onChange={setSubTab}
        options={[
          { value: 'analytics', label: isHi ? 'एनालिटिक्स' : 'Analytics', icon: BarChart3 },
          {
            value: 'cashbook',
            label: t.cashbook,
            icon: BookOpen,
            activeBgClass: 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/25'
          }
        ]}
      />

      {subTab === 'cashbook' ? (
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
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all active:scale-95 ${
                  period === p.id
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md'
                    : 'lg-pill text-ink-secondary'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* KPI Deck + SVG Efficiency Ring */}
          <div className="lg-elevated rounded-[1.75rem] p-4 flex items-center justify-between gap-3">
            <div className="space-y-2.5 flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-ink-muted block">{t.receivePayment}</span>
                  <span className={`text-sm font-black text-emerald-600 tabular-nums ${blurClass}`}>
                    {formatCurrency(summary.got)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-600 flex items-center justify-center shrink-0">
                  <TrendingDown className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-ink-muted block">{t.giveCredit}</span>
                  <span className={`text-sm font-black text-rose-600 tabular-nums ${blurClass}`}>
                    {formatCurrency(summary.given)}
                  </span>
                </div>
              </div>
            </div>

            {/* SVG Recovery Ring */}
            <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
              <svg width="72" height="72" className="-rotate-90">
                <circle cx="36" cy="36" r={radius} stroke="currentColor" strokeWidth="7" fill="none" className="text-slate-400/20" />
                <circle
                  cx="36"
                  cy="36"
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
                <span className="text-sm font-black text-ink tabular-nums">{summary.efficiency}%</span>
                <span className="text-[8px] font-bold text-ink-muted">{isHi ? 'वसूली' : 'Recovery'}</span>
              </div>
            </div>
          </div>

          {/* 7-Day Bar Chart */}
          <div className="lg-surface rounded-[1.75rem] p-4">
            <h3 className="text-xs font-black text-ink mb-3">
              {isHi ? 'रोज़ का उधार vs जमा' : 'Daily Credit vs Collection'}
            </h3>
            <div className="flex items-end justify-between gap-2 h-28 px-1">
              {chartDays.days.map((d, idx) => {
                const givenH = Math.max(d.given > 0 ? 10 : 3, (d.given / chartDays.maxVal) * 100);
                const gotH = Math.max(d.got > 0 ? 10 : 3, (d.got / chartDays.maxVal) * 100);
                return (
                  <div key={d.key} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <div className="flex items-end gap-1 h-20 w-full justify-center">
                      <div
                        style={{ height: `${givenH}%`, animationDelay: `${idx * 35}ms` }}
                        className={`anim-grow-y w-2.5 rounded-t-full ${
                          d.given > 0 ? 'bg-gradient-to-t from-rose-500 to-pink-400' : 'bg-slate-400/20'
                        }`}
                      />
                      <div
                        style={{ height: `${gotH}%`, animationDelay: `${idx * 35 + 45}ms` }}
                        className={`anim-grow-y w-2.5 rounded-t-full ${
                          d.got > 0 ? 'bg-gradient-to-t from-emerald-500 to-teal-300' : 'bg-slate-400/20'
                        }`}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-ink-muted">{d.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Aging Analysis */}
          <div className="lg-surface rounded-[1.75rem] p-4 space-y-2.5">
            <h3 className="text-xs font-black text-ink flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              <span>{isHi ? 'कितना पुराना बाकी है?' : 'Due Aging'}</span>
            </h3>
            {[
              { label: isHi ? '0–7 दिन' : '0–7 days', amt: aging.fresh, bar: 'from-emerald-500 to-teal-400' },
              { label: isHi ? '8–30 दिन' : '8–30 days', amt: aging.mid, bar: 'from-amber-400 to-orange-500' },
              { label: isHi ? '30+ दिन' : '30+ days', amt: aging.old, bar: 'from-rose-500 to-red-600' }
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold tabular-nums">
                  <span className="text-ink-secondary">{row.label}</span>
                  <span className={`text-ink ${blurClass}`}>{formatCurrency(row.amt)}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-500/15 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${row.bar}`}
                    style={{ width: `${Math.max(row.amt > 0 ? 4 : 0, (row.amt / aging.total) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Top Debtors */}
          {topDebtors.length > 0 && (
            <div className="lg-surface rounded-[1.75rem] p-4 space-y-2">
              <h3 className="text-xs font-black text-ink">
                {isHi ? 'सबसे ज़्यादा बाकी वाले' : 'Top Due Accounts'}
              </h3>
              {topDebtors.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCustomer?.(c)}
                  className="w-full p-2.5 rounded-2xl lg-input flex items-center justify-between gap-2 text-left active:scale-[0.99]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded-full lg-pill text-[10px] font-black text-ink-muted flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-ink truncate">{c.name}</div>
                      <div className="text-[10px] text-ink-muted truncate">{c.village}</div>
                    </div>
                  </div>
                  <span className={`text-xs font-black text-rose-600 tabular-nums shrink-0 ${blurClass}`}>
                    {formatCurrency(c.balance)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Area / Village Breakdown */}
          {areaBreakdown.list.length > 0 && (
            <div className="lg-surface rounded-[1.75rem] p-4 space-y-2.5">
              <h3 className="text-xs font-black text-ink flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-blue-600" />
                <span>{isHi ? 'गाँव / एरिया के हिसाब से बाकी' : 'Dues by Area'}</span>
              </h3>
              {areaBreakdown.list.map((area) => (
                <div key={area.name} className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold tabular-nums">
                    <span className="text-ink-secondary">{area.name}</span>
                    <span className={`text-ink ${blurClass}`}>{formatCurrency(area.amount)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-500/15 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"
                      style={{ width: `${(area.amount / areaBreakdown.maxAmt) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Export Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleExport('accounts')}
              className="py-2.5 rounded-2xl lg-pill text-ink font-extrabold text-xs flex items-center justify-center gap-1.5 active:scale-95"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>{isHi ? 'खाता CSV' : 'Accounts CSV'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleExport('ledger')}
              className="py-2.5 rounded-2xl lg-pill text-ink font-extrabold text-xs flex items-center justify-center gap-1.5 active:scale-95"
            >
              <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
              <span>{isHi ? 'लेजर CSV' : 'Ledger CSV'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
