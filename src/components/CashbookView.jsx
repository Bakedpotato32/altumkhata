import React, { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  Trash2,
  Banknote,
  Smartphone,
  Wallet,
  X,
  Check
} from 'lucide-react';
import { GlassSheet } from './GlassSheet';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { useLanguage, formatLocalYMD, parseLocalDate } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency } from '../utils/whatsapp';
import { triggerHaptic } from '../utils/haptics';

const SALE_CATEGORIES = {
  hi: ['नकद बिक्री', 'UPI बिक्री', 'ऑर्डर पेमेंट', 'अन्य कमाई'],
  en: ['Cash Sale', 'UPI Sale', 'Order Payment', 'Other Income']
};

const EXPENSE_CATEGORIES = {
  hi: ['माल खरीद', 'किराया', 'बिजली बिल', 'स्टाफ सैलरी', 'भाड़ा / पेट्रोल', 'चाय / नाश्ता', 'अन्य खर्च'],
  en: ['Stock Purchase', 'Rent', 'Electricity', 'Staff', 'Transport', 'Tea / Snacks', 'Other']
};

export const CashbookView = ({
  cashbook = [],
  transactions = [],
  onAddCashbookEntry,
  onDeleteCashbookEntry
}) => {
  const { lang, t } = useLanguage();
  const { hideBalances } = useTheme();
  const isHi = lang === 'hi';
  const blurClass = hideBalances ? 'balance-hidden' : 'balance-visible';

  const [selectedYmd, setSelectedYmd] = useState(() => formatLocalYMD(new Date()));
  const [sheetState, setSheetState] = useState({ open: false, type: 'sale' });
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [paymentMode, setPaymentMode] = useState('cash');
  const [note, setNote] = useState('');

  const todayYmd = formatLocalYMD(new Date());

  const shiftDay = (delta) => {
    triggerHaptic('selection');
    const [y, m, d] = selectedYmd.split('-').map(Number);
    const next = new Date(y, m - 1, d + delta);
    setSelectedYmd(formatLocalYMD(next));
  };

  const dayEntries = useMemo(() => {
    return cashbook
      .filter((e) => {
        const d = parseLocalDate(e.date);
        return d && formatLocalYMD(d) === selectedYmd;
      })
      .sort((a, b) => (parseLocalDate(b.date)?.getTime() || 0) - (parseLocalDate(a.date)?.getTime() || 0));
  }, [cashbook, selectedYmd]);

  // Also include customer payments received on this date (for true drawer total!)
  const khataCollections = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (tx.type !== 'liya') return false;
        const d = parseLocalDate(tx.date);
        return d && formatLocalYMD(d) === selectedYmd;
      })
      .reduce(
        (acc, tx) => {
          const amt = Number(tx.amount) || 0;
          if (tx.paymentMode === 'upi' || tx.paymentMode === 'bank') acc.online += amt;
          else acc.cash += amt;
          return acc;
        },
        { cash: 0, online: 0 }
      );
  }, [transactions, selectedYmd]);

  const totals = useMemo(() => {
    return dayEntries.reduce(
      (acc, e) => {
        const amt = Number(e.amount) || 0;
        if (e.type === 'sale') {
          acc.sales += amt;
          if (e.paymentMode === 'cash') acc.cashSales += amt;
          else acc.onlineSales += amt;
        } else {
          acc.expenses += amt;
          if (e.paymentMode === 'cash') acc.cashExpenses += amt;
        }
        return acc;
      },
      { sales: 0, cashSales: 0, onlineSales: 0, expenses: 0, cashExpenses: 0 }
    );
  }, [dayEntries]);

  const drawerBalance = totals.cashSales + khataCollections.cash - totals.cashExpenses;
  const totalIn = totals.sales + khataCollections.cash + khataCollections.online;

  const openEntry = (type) => {
    triggerHaptic(type === 'sale' ? 'success' : 'medium');
    setAmount('');
    setNote('');
    setPaymentMode('cash');
    const cats = type === 'sale' ? SALE_CATEGORIES[lang] || SALE_CATEGORIES.hi : EXPENSE_CATEGORIES[lang] || EXPENSE_CATEGORIES.hi;
    setCategory(cats[0]);
    setSheetState({ open: true, type });
  };

  const handleSave = (e) => {
    e.preventDefault();
    const num = Number(amount);
    if (!num || num <= 0) return;
    const [y, m, d] = selectedYmd.split('-').map(Number);
    const entryDate = new Date(y, m - 1, d, new Date().getHours(), new Date().getMinutes());
    onAddCashbookEntry?.({
      type: sheetState.type,
      amount: num,
      category,
      note: note.trim(),
      paymentMode,
      date: entryDate.toISOString()
    });
    setSheetState({ open: false, type: 'sale' });
  };

  const displayDateLabel = (() => {
    if (selectedYmd === todayYmd) return t.today;
    const [y, m, d] = selectedYmd.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  })();

  const categories =
    sheetState.type === 'sale'
      ? SALE_CATEGORIES[lang] || SALE_CATEGORIES.hi
      : EXPENSE_CATEGORIES[lang] || EXPENSE_CATEGORIES.hi;

  return (
    <div className="space-y-3.5">
      {/* Date Navigator */}
      <div className="lg-pill rounded-2xl p-1.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shiftDay(-1)}
          className="w-9 h-9 rounded-xl lg-input flex items-center justify-center text-ink active:scale-90 transition-transform"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="text-center">
          <div className="text-xs font-black text-ink">{displayDateLabel}</div>
          <div className="text-[10px] text-ink-muted tabular-nums">{selectedYmd}</div>
        </div>
        <button
          type="button"
          onClick={() => shiftDay(1)}
          disabled={selectedYmd >= todayYmd}
          className="w-9 h-9 rounded-xl lg-input flex items-center justify-center text-ink active:scale-90 transition-transform disabled:opacity-30"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Live Drawer Balance Card */}
      <div className="rounded-[1.75rem] p-4 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white glass-sheen shadow-lg shadow-emerald-500/25">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase text-emerald-100 flex items-center gap-1">
              <Wallet className="w-3.5 h-3.5" />
              {isHi ? 'गल्ले में कैश (Drawer)' : 'Cash in Drawer'}
            </span>
            <div className={`text-3xl font-black tabular-nums mt-0.5 ${blurClass}`}>
              {formatCurrency(drawerBalance)}
            </div>
          </div>
          <div className="text-right text-[10px] font-bold text-emerald-100 space-y-0.5 tabular-nums">
            <div className={blurClass}>
              {isHi ? 'कुल आया:' : 'Total In:'} {formatCurrency(totalIn)}
            </div>
            <div className={blurClass}>
              {isHi ? 'खर्च:' : 'Expense:'} {formatCurrency(totals.expenses)}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => openEntry('sale')}
          className="py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black text-xs shadow-md shadow-emerald-500/25 flex items-center justify-center gap-1.5 glass-sheen press-btn"
        >
          <Plus className="w-4 h-4 stroke-[2.6]" />
          <span>{isHi ? 'बिक्री लिखें' : 'Add Sale'}</span>
        </button>
        <button
          type="button"
          onClick={() => openEntry('expense')}
          className="py-3 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-600 text-white font-black text-xs shadow-md shadow-rose-500/25 flex items-center justify-center gap-1.5 glass-sheen press-btn"
        >
          <Minus className="w-4 h-4 stroke-[2.6]" />
          <span>{isHi ? 'खर्च लिखें' : 'Add Expense'}</span>
        </button>
      </div>

      {/* Khata Collections note */}
      {(khataCollections.cash > 0 || khataCollections.online > 0) && (
        <div className="lg-input rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-[11px]">
          <span className="font-bold text-ink-secondary">
            {isHi ? 'खाता से वसूली (ऑटो)' : 'Khata payments (auto)'}
          </span>
          <span className={`font-black text-emerald-600 tabular-nums ${blurClass}`}>
            +{formatCurrency(khataCollections.cash + khataCollections.online)}
          </span>
        </div>
      )}

      {/* Entries List */}
      <div className="space-y-2">
        {dayEntries.length === 0 ? (
          <div className="lg-surface rounded-2xl p-6 text-center text-xs font-semibold text-ink-muted">
            {isHi ? 'इस दिन की कोई बिक्री या खर्च नहीं लिखा है।' : 'No sales or expenses logged for this day.'}
          </div>
        ) : (
          dayEntries.map((entry) => {
            const isSale = entry.type === 'sale';
            return (
              <div
                key={entry.id}
                className="lg-surface rounded-2xl p-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-ink truncate">{entry.category}</span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-500/12 text-[9px] font-bold uppercase text-ink-muted">
                      {entry.paymentMode}
                    </span>
                  </div>
                  {entry.note && (
                    <p className="text-[10px] text-ink-muted truncate mt-0.5">{entry.note}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-sm font-black tabular-nums ${
                      isSale ? 'text-emerald-600' : 'text-rose-600'
                    } ${blurClass}`}
                  >
                    {isSale ? '+' : '-'} {formatCurrency(entry.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteCashbookEntry?.(entry.id)}
                    className="text-ink-subtle hover:text-rose-500 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Sale / Expense Sheet */}
      <GlassSheet
        isOpen={sheetState.open}
        onClose={() => setSheetState({ open: false, type: 'sale' })}
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleSave} className="p-5 pt-2 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-glass">
            <h3 className="text-base font-black text-ink">
              {sheetState.type === 'sale'
                ? isHi ? 'बिक्री जोड़ें' : 'Add Sale'
                : isHi ? 'खर्च जोड़ें' : 'Add Expense'}
            </h3>
            <button
              type="button"
              onClick={() => setSheetState({ open: false, type: 'sale' })}
              className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink-secondary"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xl font-black text-ink-muted">₹</span>
            <input
              type="number"
              step="any"
              min="0.01"
              inputMode="decimal"
              required
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full pl-9 pr-3 py-3 rounded-2xl lg-input text-2xl font-black tabular-nums"
            />
          </div>

          <GlassSegmentedControl
            layoutId="cb-payment-mode"
            size="sm"
            value={paymentMode}
            onChange={setPaymentMode}
            options={[
              { value: 'cash', label: isHi ? 'कैश' : 'Cash', icon: Banknote },
              { value: 'upi', label: 'UPI', icon: Smartphone }
            ]}
          />

          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setCategory(cat);
                }}
                className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                  category === cat
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'lg-pill text-ink-secondary'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t.addNote}
            className="w-full px-3.5 py-2.5 rounded-2xl lg-input text-xs font-semibold"
          />

          <button
            type="submit"
            className={`w-full py-3 rounded-2xl text-white font-black text-sm shadow-lg flex items-center justify-center gap-1.5 glass-sheen active:scale-95 ${
              sheetState.type === 'sale'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600'
                : 'bg-gradient-to-r from-rose-500 to-pink-600'
            }`}
          >
            <Check className="w-4 h-4 stroke-[2.6]" />
            <span>{t.save}</span>
          </button>
        </form>
      </GlassSheet>
    </div>
  );
};
