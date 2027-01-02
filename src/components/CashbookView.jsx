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
import { GlassDialog } from './GlassDialog';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { useLanguage, formatLocalYMD, parseLocalDate } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency } from '../utils/whatsapp';
import { triggerHaptic } from '../utils/haptics';

const SALE_CATEGORIES = {
  hi: ['कैश सेल', 'UPI सेल', 'ऑर्डर पेमेंट', 'अदर इनकम'],
  en: ['Cash Sale', 'UPI Sale', 'Order Payment', 'Other Income']
};

const EXPENSE_CATEGORIES = {
  hi: ['माल खरीद', 'किराया', 'बिजली बिल', 'स्टाफ सैलरी', 'भाड़ा / पेट्रोल', 'चाय / नाश्ता', 'अदर खर्च'],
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
  const [pendingDeleteEntry, setPendingDeleteEntry] = useState(null);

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
    const cats =
      type === 'sale'
        ? SALE_CATEGORIES[lang] || SALE_CATEGORIES.hi
        : EXPENSE_CATEGORIES[lang] || EXPENSE_CATEGORIES.hi;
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
      {/* Date Navigator Capsule */}
      <div className="lg-pill rounded-full p-1 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shiftDay(-1)}
          className="w-9 h-9 rounded-full lg-subtile flex items-center justify-center text-ink press-btn"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="text-center">
          <div className="text-xs font-bold text-ink">{displayDateLabel}</div>
          <div className="text-[10px] text-ink-muted tabular-nums">{selectedYmd}</div>
        </div>
        <button
          type="button"
          onClick={() => shiftDay(1)}
          disabled={selectedYmd >= todayYmd}
          className="w-9 h-9 rounded-full lg-subtile flex items-center justify-center text-ink press-btn disabled:opacity-30"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Vibrant Translucent Jade-Emerald Drawer Balance Card */}
      <div className="rounded-[26px] p-4.5 lg-tint-emerald text-white glass-sheen">
        <div className="flex items-center justify-between gap-2 relative z-10">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.05em] text-white/85 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5" />
              {isHi ? 'गल्ले में कैश (Drawer)' : 'Cash in Drawer'}
            </span>
            <div className={`text-[2rem] leading-tight font-extrabold tracking-[-0.03em] tabular-nums mt-1 ${blurClass}`}>
              {formatCurrency(drawerBalance)}
            </div>
          </div>
          <div className="text-right text-[11px] font-semibold text-white/90 space-y-1 tabular-nums bg-emerald-950/20 border border-white/15 rounded-[14px] px-3 py-2">
            <div className={blurClass}>
              {isHi ? 'आया:' : 'In:'} <strong>{formatCurrency(totalIn)}</strong>
            </div>
            <div className={blurClass}>
              {isHi ? 'खर्च:' : 'Out:'} <strong>{formatCurrency(totals.expenses)}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => openEntry('sale')}
          className="py-3 rounded-[18px] lg-tint-emerald text-white font-bold text-xs flex items-center justify-center gap-1.5 glass-sheen press-btn"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>{isHi ? 'सेल ऐड करो' : 'Add Sale'}</span>
        </button>
        <button
          type="button"
          onClick={() => openEntry('expense')}
          className="py-3 rounded-[18px] lg-tint-rose text-white font-bold text-xs flex items-center justify-center gap-1.5 glass-sheen press-btn"
        >
          <Minus className="w-4 h-4 stroke-[2.5]" />
          <span>{isHi ? 'खर्च ऐड करो' : 'Add Expense'}</span>
        </button>
      </div>

      {/* Auto Khata Collections Strip */}
      {(khataCollections.cash > 0 || khataCollections.online > 0) && (
        <div className="lg-surface rounded-[18px] px-3.5 py-2.5 flex items-center justify-between text-[11px]">
          <span className="font-semibold text-ink-secondary">
            {isHi ? 'खाता पेमेंट (ऑटो)' : 'Khata payments (auto)'}
          </span>
          <span className={`font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums ${blurClass}`}>
            +{formatCurrency(khataCollections.cash + khataCollections.online)}
          </span>
        </div>
      )}

      {/* Inset Grouped Entries List */}
      {dayEntries.length === 0 ? (
        <div className="lg-surface rounded-[22px] p-7 text-center text-xs font-semibold text-ink-muted">
          {isHi ? 'इस दिन की कोई सेल या खर्च एंट्री नहीं है।' : 'No sales or expenses logged for this day.'}
        </div>
      ) : (
        <div className="lg-surface rounded-[24px] overflow-hidden">
          {dayEntries.map((entry) => {
            const isSale = entry.type === 'sale';
            return (
              <div
                key={entry.id}
                className="lg-list-row p-3.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13px] font-bold text-ink truncate">{entry.category}</span>
                    <span className="px-1.5 py-0.5 rounded-full lg-subtile text-[9px] font-bold uppercase text-ink-muted">
                      {entry.paymentMode}
                    </span>
                  </div>
                  {entry.note && (
                    <p className="text-[11px] text-ink-muted truncate mt-0.5">{entry.note}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[13px] font-extrabold tabular-nums ${
                      isSale
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    } ${blurClass}`}
                  >
                    {isSale ? '+' : '−'} {formatCurrency(entry.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      setPendingDeleteEntry(entry);
                    }}
                    className="text-ink-subtle hover:text-rose-500 p-1"
                    aria-label={t.delete}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Sale / Expense Sheet */}
      <GlassSheet
        isOpen={sheetState.open}
        onClose={() => setSheetState({ open: false, type: 'sale' })}
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleSave} className="p-5 pt-2 space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-glass">
            <h3 className="text-base font-extrabold text-ink">
              {sheetState.type === 'sale'
                ? isHi ? 'सेल ऐड करो' : 'Add Sale'
                : isHi ? 'खर्च ऐड करो' : 'Add Expense'}
            </h3>
            <button
              type="button"
              onClick={() => setSheetState({ open: false, type: 'sale' })}
              className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink-secondary press-btn"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xl font-bold text-ink-muted">₹</span>
            <input
              type="number"
              step="any"
              min="0.01"
              inputMode="decimal"
              required
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full pl-9 pr-3 py-3 rounded-[18px] lg-input text-2xl font-extrabold tabular-nums"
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
                className={`px-3 py-1 rounded-full text-[11px] font-bold press-btn ${
                  category === cat ? 'lg-pill-brand text-white' : 'lg-pill text-ink-secondary'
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
            className="w-full px-3.5 py-2.5 rounded-[16px] lg-input text-xs font-semibold"
          />

          <button
            type="submit"
            className={`w-full py-3 rounded-[18px] text-white font-bold text-sm flex items-center justify-center gap-1.5 glass-sheen press-btn ${
              sheetState.type === 'sale' ? 'lg-pill-emerald' : 'lg-pill-rose'
            }`}
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>{t.save}</span>
          </button>
        </form>
      </GlassSheet>

      <GlassDialog
        isOpen={Boolean(pendingDeleteEntry)}
        onClose={() => setPendingDeleteEntry(null)}
        onConfirm={() => {
          const entry = pendingDeleteEntry;
          setPendingDeleteEntry(null);
          if (entry) onDeleteCashbookEntry?.(entry.id);
        }}
        type="danger"
        title={isHi ? 'कैशबुक एंट्री डिलीट करें?' : 'Delete cashbook entry?'}
        message={
          pendingDeleteEntry
            ? isHi
              ? `${pendingDeleteEntry.category} • ${formatCurrency(pendingDeleteEntry.amount)} डिलीट करनी है?`
              : `Delete ${pendingDeleteEntry.category} • ${formatCurrency(pendingDeleteEntry.amount)}?`
            : ''
        }
        confirmText={t.yesDelete}
        cancelText={t.cancel}
      />
    </div>
  );
};
