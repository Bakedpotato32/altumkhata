import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  X,
  Check,
  Search,
  Calendar,
  UserPlus,
  MapPin,
  Calculator,
  ListPlus,
  Plus,
  Trash2,
  MessageCircle,
  ArrowUpRight,
  ArrowDownLeft,
  Banknote,
  Smartphone,
  Landmark,
  Delete
} from 'lucide-react';
import { fireConfetti } from '../utils/confetti';
import { GlassSheet } from './GlassSheet';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { GlassDatePicker } from './GlassDatePicker';
import { GlassDialog } from './GlassDialog';
import { GlassSelect } from './GlassSelect';
import { useLanguage, formatLocalYMD, parseLocalDate } from '../context/LanguageContext';
import { formatCurrency, sendDirectWhatsAppInvoice } from '../utils/whatsapp';
import { triggerHaptic } from '../utils/haptics';
import { UNIT_LIST, computeLineItem, getUnitLabel, formatQtyNumber } from '../utils/units';

const QUICK_AMOUNTS = [50, 100, 200, 500, 1000];

/**
 * Safe arithmetic expression evaluator (supports +, -, ×, ÷, decimals).
 * Zero eval() / new Function() usage.
 */
const safeEvalExpression = (expr) => {
  try {
    const cleaned = String(expr || '')
      .replace(/,/g, '')
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/[^0-9+\-*/.]/g, '');
    if (!cleaned) return 0;

    // Tokenize numbers and operators
    const tokens = cleaned.match(/(\d+\.?\d*|\.\d+|[+\-*/])/g);
    if (!tokens || tokens.length === 0) return 0;

    // Strip trailing operator
    while (tokens.length && /[+\-*/]/.test(tokens[tokens.length - 1])) {
      tokens.pop();
    }
    if (tokens.length === 0) return 0;

    // Pass 1: * and /
    const pass1 = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (tok === '*' || tok === '/') {
        const left = Number(pass1.pop() ?? 0);
        const right = Number(tokens[++i] ?? 0);
        if (tok === '*') pass1.push(left * right);
        else pass1.push(right === 0 ? 0 : left / right);
      } else {
        pass1.push(tok);
      }
    }

    // Pass 2: + and -
    let result = Number(pass1[0]) || 0;
    for (let i = 1; i < pass1.length; i += 2) {
      const op = pass1[i];
      const next = Number(pass1[i + 1]) || 0;
      if (op === '+') result += next;
      if (op === '-') result -= next;
    }

    return Number.isFinite(result) ? Math.max(0, Math.round(result * 100) / 100) : 0;
  } catch {
    return 0;
  }
};

export const TransactionModal = ({
  isOpen,
  onClose,
  type: initialType = 'diya',
  customers = [],
  shop = {},
  transactions = [],
  catalog = [],
  preSelectedCustomerId = null,
  editingTransaction = null,
  onAddTransaction,
  onUpdateTransaction,
  onUpdateCustomer,
  onOpenAddCustomer
}) => {
  const { t, lang } = useLanguage();
  const isHi = lang === 'hi';
  const isEdit = Boolean(editingTransaction);

  const availableTags = useMemo(() => {
    const custom = shop?.customTags;
    if (Array.isArray(custom) && custom.length > 0) return custom;
    return isHi
      ? ['राशन', 'तेल / मसाला', 'दूध / दही', 'दाल / चावल', 'नकद उधार', 'हिसाब क्लियर']
      : ['Groceries', 'Oil / Spices', 'Milk / Dairy', 'Rice / Dal', 'Cash Loan', 'Settled'];
  }, [shop?.customTags, isHi]);

  const availableTagsRef = useRef(availableTags);
  availableTagsRef.current = availableTags;

  const getDefaultTagForType = (targetType) => {
    const tags = availableTagsRef.current;
    if (targetType === 'liya') {
      const paymentTag = tags.find((tg) => /क्लियर|पेमेंट|जमा|clear|settl|paid|payment/i.test(tg));
      return paymentTag || (isHi ? 'हिसाब क्लियर' : 'Payment');
    }
    return tags[0] || (isHi ? 'राशन' : 'Groceries');
  };

  const [txType, setTxType] = useState(initialType);
  const [entryMode, setEntryMode] = useState('quick'); // 'quick' | 'items'
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [pickerFilter, setPickerFilter] = useState('all'); // 'all' | 'due' | 'favorite'
  const [amountExpr, setAmountExpr] = useState('');
  const [showCalc, setShowCalc] = useState(false);
  const [selectedTag, setSelectedTag] = useState('');
  const [paymentMode, setPaymentMode] = useState('cash'); // 'cash' | 'upi' | 'bank'
  const [note, setNote] = useState('');
  const [customDate, setCustomDate] = useState('');
  const [nextPromiseDate, setNextPromiseDate] = useState('');
  const [datePickerTarget, setDatePickerTarget] = useState(null); // 'tx' | 'promise' | null
  const [confirmSave, setConfirmSave] = useState(null); // { alsoSendWhatsApp: boolean } | null

  // Itemized Bill state (supports weight, units & bulk like 500kg / 1000kg!)
  const [items, setItems] = useState([{ name: '', qty: '1', unit: 'kg', rate: '' }]);

  // Initialize state cleanly whenever sheet opens (doesn't reset on unrelated shop updates)
  const editingTxId = editingTransaction?.id || null;
  const editingTxRef = useRef(editingTransaction);
  editingTxRef.current = editingTransaction;

  useEffect(() => {
    if (!isOpen) return;
    const tx = editingTxRef.current;
    setPickerFilter('all');
    if (tx) {
      setTxType(tx.type || 'diya');
      setSelectedCustomerId(tx.customerId || '');
      setAmountExpr(String(tx.amount || ''));
      setSelectedTag(tx.tag || getDefaultTagForType(tx.type || 'diya'));
      setPaymentMode(tx.paymentMode || (tx.type === 'liya' ? 'cash' : 'credit'));
      setNote(tx.note || '');
      setCustomDate(tx.date ? formatLocalYMD(new Date(tx.date)) : '');
      setNextPromiseDate('');
      if (Array.isArray(tx.items) && tx.items.length > 0) {
        setEntryMode('items');
        setItems(
          tx.items.map((it) => ({
            name: it.name || '',
            qty: String(it.netQty ?? it.qty ?? 1),
            unit: it.unit || 'kg',
            rate: String(it.rate ?? '')
          }))
        );
      } else {
        setEntryMode('quick');
        setItems([{ name: '', qty: '1', unit: 'kg', rate: '' }]);
      }
    } else {
      const nextType = initialType || 'diya';
      setTxType(nextType);
      setSelectedCustomerId(preSelectedCustomerId || '');
      setCustomerSearch('');
      setAmountExpr('');
      setSelectedTag(getDefaultTagForType(nextType));
      setPaymentMode('cash');
      setNote('');
      setCustomDate('');
      setNextPromiseDate('');
      setEntryMode('quick');
      setShowCalc(false);
      setItems([{ name: '', qty: '1', unit: 'kg', rate: '' }]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialType, preSelectedCustomerId, editingTxId]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.toLowerCase().trim();
    return customers.filter((c) => {
      if (pickerFilter === 'due' && c.balance <= 0) return false;
      if (pickerFilter === 'favorite' && !c.favorite) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.nickname && c.nickname.toLowerCase().includes(q)) ||
        (c.village && c.village.toLowerCase().includes(q)) ||
        (c.phone && c.phone.includes(q))
      );
    });
  }, [customers, customerSearch, pickerFilter]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  const itemsTotal = useMemo(() => {
    return items.reduce((sum, it) => {
      const q = Number(it.qty) || 0;
      const r = Number(it.rate) || 0;
      return sum + q * r;
    }, 0);
  }, [items]);

  const computedAmount = useMemo(() => {
    if (entryMode === 'items') return Math.round(itemsTotal * 100) / 100;
    return safeEvalExpression(amountExpr);
  }, [entryMode, itemsTotal, amountExpr]);

  const hasOperator = /[+\-×÷*/]/.test(amountExpr);
  const isDiya = txType === 'diya';

  // Calculator keypad press
  const handleCalcKey = (key) => {
    triggerHaptic('selection');
    if (key === 'C') {
      setAmountExpr('');
      return;
    }
    if (key === 'DEL') {
      setAmountExpr((prev) => prev.slice(0, -1));
      return;
    }
    if (key === '=') {
      const val = safeEvalExpression(amountExpr);
      setAmountExpr(val > 0 ? String(val) : '');
      return;
    }
    setAmountExpr((prev) => {
      if (/[+\-×÷]/.test(key) && (!prev || /[+\-×÷]$/.test(prev))) {
        return prev ? prev.slice(0, -1) + key : prev;
      }
      return prev + key;
    });
  };

  // Itemized line helpers
  const updateItem = (idx, field, val) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [field]: val } : it)));
  };
  const addItemRow = () => {
    triggerHaptic('light');
    setItems((prev) => [...prev, { name: '', qty: '1', unit: 'kg', rate: '' }]);
  };
  const addCatalogQuickItem = (cat) => {
    triggerHaptic('selection');
    setItems((prev) => {
      const nextRow = {
        name: cat.name,
        qty: '1',
        unit: cat.unit || 'kg',
        rate: String(cat.sellPrice || '')
      };
      if (prev.length === 1 && !prev[0].name.trim() && !prev[0].rate) return [nextRow];
      return [...prev, nextRow];
    });
  };
  const removeItemRow = (idx) => {
    triggerHaptic('selection');
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : [{ name: '', qty: '1', unit: 'kg', rate: '' }]));
  };

  const executeTransactionCommit = (alsoSendWhatsApp = false) => {
    if (!selectedCustomerId || computedAmount <= 0) return;

    const cleanItems =
      entryMode === 'items'
        ? items
            .filter((it) => (Number(it.rate) || 0) > 0 && (Number(it.qty) || 0) > 0)
            .map((it) => {
              const u = it.unit || 'kg';
              const calc = computeLineItem({
                qty: Number(it.qty) || 1,
                unit: u,
                rate: Number(it.rate) || 0,
                priceUnit: u
              });
              return {
                name: it.name.trim() || (isHi ? 'सामान' : 'Item'),
                qty: calc.netQty,
                netQty: calc.netQty,
                rawQty: calc.rawQty,
                unit: u,
                priceUnit: u,
                weightKg: calc.weightKg,
                rate: Number(it.rate) || 0,
                total: calc.total
              };
            })
        : [];

    const autoNote =
      note.trim() ||
      (cleanItems.length > 0
        ? cleanItems.map((it) => `${it.name} (${formatQtyNumber(it.qty)} ${getUnitLabel(it.unit, lang)} × ₹${it.rate})`).join(', ')
        : '');

    const todayYmd = formatLocalYMD(new Date());
    const existingYmd = editingTransaction?.date
      ? formatLocalYMD(new Date(editingTransaction.date))
      : '';
    let resolvedDate;
    if (!customDate) {
      resolvedDate = editingTransaction?.date || new Date().toISOString();
    } else if (isEdit && customDate === existingYmd) {
      resolvedDate = editingTransaction.date;
    } else if (!isEdit && customDate === todayYmd) {
      resolvedDate = new Date().toISOString();
    } else {
      resolvedDate = parseLocalDate(customDate)?.toISOString() || new Date().toISOString();
    }

    const payload = {
      customerId: selectedCustomerId,
      type: txType,
      amount: computedAmount,
      tag: selectedTag || getDefaultTagForType(txType),
      note: autoNote,
      paymentMode: isDiya ? 'credit' : paymentMode,
      items: cleanItems,
      date: resolvedDate
    };

    let savedTx = null;
    if (isEdit) {
      onUpdateTransaction?.(editingTransaction.id, payload);
      savedTx = { ...editingTransaction, ...payload };
    } else {
      savedTx = onAddTransaction?.(payload);
    }

    // Optional update of customer's next pay date
    if (nextPromiseDate && onUpdateCustomer) {
      onUpdateCustomer(selectedCustomerId, { promiseDate: nextPromiseDate });
    }

    if (!isEdit && txType === 'liya') {
      fireConfetti({ particleCount: 44, spread: 64, origin: { y: 0.78 } });
    }

    if (alsoSendWhatsApp && selectedCustomer) {
      const newSigned = isDiya ? computedAmount : -computedAmount;
      const oldSigned = isEdit
        ? editingTransaction.type === 'diya'
          ? Number(editingTransaction.amount) || 0
          : -(Number(editingTransaction.amount) || 0)
        : 0;
      const nextBalance =
        isEdit && editingTransaction.customerId === selectedCustomer.id
          ? selectedCustomer.balance - oldSigned + newSigned
          : selectedCustomer.balance + newSigned;
      const updatedCustomer = { ...selectedCustomer, balance: nextBalance };
      const txList = savedTx ? [savedTx, ...transactions.filter((tx) => tx.id !== savedTx.id)] : transactions;
      sendDirectWhatsAppInvoice({
        customer: updatedCustomer,
        shop,
        transactions: txList,
        lang
      });
    }

    onClose();
  };

  // Ask shopkeeper confirmation before editing an existing entry or saving a very large amount (>= ₹50,000)
  const commitTransaction = (alsoSendWhatsApp = false) => {
    if (!selectedCustomerId || computedAmount <= 0) return;
    if (isEdit || computedAmount >= 50000) {
      triggerHaptic('medium');
      setConfirmSave({ alsoSendWhatsApp });
      return;
    }
    executeTransactionCommit(alsoSendWhatsApp);
  };

  const calcKeys = [
    ['7', '8', '9', '÷'],
    ['4', '5', '6', '×'],
    ['1', '2', '3', '-'],
    ['C', '0', '.', '+']
  ];

  return (
    <>
      <GlassSheet
        isOpen={isOpen}
        onClose={onClose}
        maxWidth="max-w-lg"
        zIndex={9992}
        height="h-[90dvh]"
        maxHeight="max-h-[90dvh]"
      >
        {/* Translucent Jewel-Tinted Liquid Glass Header */}
        <div
          className={`mx-3 mt-0.5 px-4 py-3 rounded-[22px] text-white flex items-center justify-between shrink-0 glass-sheen ${
            isDiya ? 'lg-pill-rose' : 'lg-pill-emerald'
          }`}
        >
          <div>
            <h3 className="text-base font-black leading-tight">
              {isEdit
                ? isHi ? 'एंट्री एडिट करें' : 'Edit Entry'
                : isDiya ? t.giveCredit : t.receivePayment}
            </h3>
            <p className="text-[11px] text-white/85 font-medium">
              {isDiya
                ? isHi ? 'उधार लिखें (बाकी बढ़ेगा)' : 'Credit goes up'
                : isHi ? 'जमा लिखें (बाकी घटेगा)' : 'Balance goes down'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 active:scale-90 flex items-center justify-center transition-transform"
          >
            <X className="w-4.5 h-4.5 text-white" />
          </button>
        </div>

        {/* Fixed-Height Persistent Type Toggle */}
        <div className="px-4 pt-3 pb-1 shrink-0">
          <GlassSegmentedControl
            layoutId="tx-type-toggle-persistent"
            size="sm"
            value={txType}
            onChange={(val) => {
              const prevDefault = getDefaultTagForType(txType);
              setTxType(val);
              if (val === 'liya' && paymentMode === 'credit') setPaymentMode('cash');
              if (!isEdit && selectedTag === prevDefault) {
                setSelectedTag(getDefaultTagForType(val));
              }
            }}
            options={[
              {
                value: 'diya',
                label: t.giveCredit,
                icon: ArrowUpRight,
                activeBgClass: 'lg-tint-rose'
              },
              {
                value: 'liya',
                label: t.receivePayment,
                icon: ArrowDownLeft,
                activeBgClass: 'lg-tint-emerald'
              }
            ]}
          />
        </div>

        {/* Full-Height Spacious Step 1: Customer Picker OR Step 2: Entry Form */}
        {!selectedCustomer && !isEdit ? (
          <div className="flex flex-col flex-1 min-h-0 px-4 pt-2 pb-4 space-y-3">
            {/* Prominent Search + Quick Filter Pills */}
            <div className="space-y-2.5 shrink-0">
              <div className="relative">
                <Search className="w-4.5 h-4.5 text-blue-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder={t.searchPlaceholder}
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  className="w-full pl-11 pr-9 py-3 rounded-2xl lg-input text-sm font-semibold"
                />
                {customerSearch && (
                  <button
                    type="button"
                    onClick={() => setCustomerSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full lg-pill flex items-center justify-center text-ink-secondary"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {[
                    { id: 'all', label: t.filterAll },
                    { id: 'due', label: t.filterDue },
                    { id: 'favorite', label: t.filterFavorites }
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setPickerFilter(f.id);
                      }}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold press-btn ${
                        pickerFilter === f.id
                          ? 'lg-pill-brand text-white'
                          : 'lg-pill text-ink-secondary'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onOpenAddCustomer}
                  className="px-2.5 py-1 rounded-full bg-blue-500/12 text-blue-600 text-[11px] font-extrabold inline-flex items-center gap-1 active:scale-95"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{isHi ? 'नया' : 'New'}</span>
                </button>
              </div>
            </div>

            {/* Roomy Scrollable Customer Cards */}
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-2 pb-2">
              {filteredCustomers.length === 0 ? (
                <div className="py-12 text-center lg-surface rounded-3xl">
                  <p className="text-xs font-bold text-ink-muted">{t.noMatchingCustomers}</p>
                  <button
                    type="button"
                    onClick={onOpenAddCustomer}
                    className="mt-3 px-4 py-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{t.addNewCustomer}</span>
                  </button>
                </div>
              ) : (
                filteredCustomers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setSelectedCustomerId(c.id);
                    }}
                    className="w-full p-3.5 rounded-2xl lg-surface flex items-center justify-between gap-3 text-left active:scale-[0.985] transition-transform"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {c.photo ? (
                        <img
                          src={c.photo}
                          alt={c.name}
                          className="w-12 h-12 rounded-2xl object-cover border border-white/80 shrink-0"
                        />
                      ) : (
                        <div
                          className={`w-12 h-12 rounded-2xl text-white font-black text-lg flex items-center justify-center shrink-0 ${
                            c.balance <= 0
                              ? 'bg-gradient-to-tr from-emerald-500 to-teal-500'
                              : c.accountType === 'supplier'
                              ? 'bg-gradient-to-tr from-violet-600 to-purple-600'
                              : 'bg-gradient-to-tr from-blue-600 to-indigo-600'
                          }`}
                        >
                          {c.name.charAt(0)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-black text-ink truncate">
                          {c.name}{' '}
                          {c.nickname && (
                            <span className="text-xs font-bold text-indigo-600">({c.nickname})</span>
                          )}
                        </div>
                        <div className="text-[11px] text-ink-muted flex items-center gap-1.5 mt-0.5 truncate">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span>{c.village}</span>
                          {c.phone && <span className="tabular-nums">• {c.phone}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-sm font-black tabular-nums ${
                          c.balance > 0 ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        {formatCurrency(c.balance)}
                      </span>
                      <span className="block text-[9px] font-bold text-ink-muted uppercase">
                        {c.balance > 0 ? (isHi ? 'बाकी' : 'Due') : t.paidInFull}
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        ) : (
        /* Step 2: Spacious Entry Form with Pinned Footer */
        <form
          onSubmit={(e) => {
            e.preventDefault();
            commitTransaction(false);
          }}
          className="flex flex-col flex-1 min-h-0"
        >
          <div className="px-4 pt-2 pb-3 space-y-3.5 overflow-y-auto no-scrollbar flex-1 min-h-0">

          {/* Selected Customer Banner */}
          {selectedCustomer && (
            <div className="p-3 rounded-2xl lg-input flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {selectedCustomer.photo ? (
                  <img
                    src={selectedCustomer.photo}
                    alt={selectedCustomer.name}
                    className="w-10 h-10 rounded-xl object-cover border border-white/70 shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black flex items-center justify-center shrink-0">
                    {selectedCustomer.name.charAt(0)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-black text-ink truncate">
                    {selectedCustomer.name}{' '}
                    {selectedCustomer.nickname && (
                      <span className="text-indigo-600 font-bold">({selectedCustomer.nickname})</span>
                    )}
                  </div>
                  <div className="text-[10px] text-ink-muted inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {selectedCustomer.village}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="text-right">
                  <span className="text-[9px] font-bold text-ink-muted block uppercase">
                    {isHi ? 'बाकी' : 'Due'}
                  </span>
                  <span
                    className={`text-xs font-black tabular-nums ${
                      selectedCustomer.balance > 0 ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {formatCurrency(selectedCustomer.balance)}
                  </span>
                </div>
                {!isEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setSelectedCustomerId('');
                    }}
                    className="px-2.5 py-1.5 rounded-xl lg-pill text-[10px] font-extrabold text-blue-600 active:scale-95"
                  >
                    {isHi ? 'बदलें' : 'Change'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Entry Mode Switcher: Quick vs Itemized Bill */}
          <GlassSegmentedControl
            layoutId="tx-entry-mode"
            size="sm"
            value={entryMode}
            onChange={setEntryMode}
            options={[
              { value: 'quick', label: isHi ? 'सीधी रकम' : 'Quick Amount', icon: Calculator },
              { value: 'items', label: isHi ? 'आइटम बिल' : 'Itemized Bill', icon: ListPlus }
            ]}
          />

          {entryMode === 'quick' ? (
            <div className="space-y-2.5">
              {/* Amount Input + Calculator Toggle */}
              <div className="relative flex items-center gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xl font-black text-ink-muted pointer-events-none">
                    ₹
                  </span>
                  <input
                    type="text"
                    inputMode={showCalc ? 'none' : 'decimal'}
                    placeholder="0"
                    value={amountExpr}
                    onChange={(e) => setAmountExpr(e.target.value.replace(/[^0-9+\-×÷*/.,]/g, ''))}
                    className="w-full pl-9 pr-3 py-3 rounded-2xl lg-input text-2xl font-black text-ink tabular-nums"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    setShowCalc((prev) => !prev);
                  }}
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-all active:scale-90 border ${
                    showCalc
                      ? 'bg-blue-600 text-white border-blue-500 shadow-md'
                      : 'lg-pill text-ink-secondary'
                  }`}
                  aria-label="Calculator"
                >
                  <Calculator className="w-5 h-5" />
                </button>
              </div>

              {hasOperator && (
                <div className="px-2 text-xs font-extrabold text-blue-600 tabular-nums">
                  = {formatCurrency(computedAmount)}
                </div>
              )}

              {/* Quick Chips + Settle Full Chip */}
              <div className="flex flex-wrap gap-1.5">
                {!isDiya && selectedCustomer && selectedCustomer.balance > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      setAmountExpr(String(selectedCustomer.balance));
                    }}
                    className="px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 text-[11px] font-black tabular-nums active:scale-95 transition-transform"
                  >
                    {isHi ? 'पूरा ' : 'Full '}
                    {formatCurrency(selectedCustomer.balance)}
                  </button>
                )}
                {QUICK_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      const next = safeEvalExpression(amountExpr) + amt;
                      setAmountExpr(String(next));
                    }}
                    className="px-2.5 py-1.5 rounded-full lg-pill text-[11px] font-extrabold text-ink-secondary tabular-nums active:scale-95 transition-transform"
                  >
                    +₹{amt}
                  </button>
                ))}
              </div>

              {/* Built-in Glass Calculator Keypad */}
              {showCalc && (
                <div className="p-2.5 rounded-2xl lg-surface space-y-1.5">
                  {calcKeys.map((row, ri) => (
                    <div key={ri} className="grid grid-cols-4 gap-1.5">
                      {row.map((key) => {
                        const isOp = /[+\-×÷]/.test(key);
                        const isClear = key === 'C';
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => handleCalcKey(key)}
                            className={`h-10 rounded-xl text-sm font-black tabular-nums active:scale-92 transition-transform ${
                              isOp
                                ? 'bg-blue-500/15 text-blue-600 border border-blue-500/20'
                                : isClear
                                ? 'bg-rose-500/15 text-rose-600 border border-rose-500/20'
                                : 'lg-input text-ink'
                            }`}
                          >
                            {key}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCalcKey('DEL')}
                      className="h-10 rounded-xl lg-input text-ink-secondary font-bold flex items-center justify-center active:scale-95"
                    >
                      <Delete className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCalcKey('=')}
                      className="h-10 rounded-xl lg-pill-brand text-white font-extrabold text-base press-btn"
                    >
                      =
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Itemized Bill Mode with weight units & bulk presets */
            <div className="space-y-2.5 p-3 rounded-[22px] lg-surface">
              {catalog.length > 0 && (
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {catalog.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => addCatalogQuickItem(cat)}
                      className="px-2.5 py-1 rounded-full lg-pill text-[10px] font-bold text-ink inline-flex items-center gap-1 whitespace-nowrap shrink-0 press-btn"
                    >
                      <span>{cat.emoji || '📦'}</span>
                      <span>{cat.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {items.map((it, idx) => (
                <div key={idx} className="p-2.5 rounded-[16px] lg-subtile space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      placeholder={isHi ? 'सामान का नाम' : 'Item name'}
                      value={it.name}
                      onChange={(e) => updateItem(idx, 'name', e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded-xl lg-input text-xs font-bold min-w-0"
                    />
                    <button
                      type="button"
                      onClick={() => removeItemRow(idx)}
                      className="w-7 h-7 rounded-lg text-rose-500 flex items-center justify-center active:scale-90 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-[1fr_auto_1fr] gap-1.5 items-center">
                    <input
                      type="number"
                      step="any"
                      min="0"
                      inputMode="decimal"
                      placeholder={isHi ? 'वज़न/Qty' : 'Qty'}
                      value={it.qty}
                      onChange={(e) => updateItem(idx, 'qty', e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl lg-input text-xs font-bold tabular-nums min-w-0"
                    />
                    <GlassSelect
                      size="sm"
                      showValueOnly
                      title={isHi ? 'यूनिट चुनें' : 'Select Unit'}
                      value={it.unit || 'kg'}
                      onChange={(val) => updateItem(idx, 'unit', val)}
                      options={UNIT_LIST.map((u) => ({
                        value: u.id,
                        label: isHi ? u.shortHi : u.shortEn,
                        subtitle: isHi ? u.labelHi : u.labelEn
                      }))}
                      triggerClassName="!rounded-xl min-w-[70px] !py-1.5"
                    />
                    <input
                      type="number"
                      step="any"
                      min="0"
                      inputMode="decimal"
                      placeholder={`₹/${getUnitLabel(it.unit || 'kg', lang)}`}
                      value={it.rate}
                      onChange={(e) => updateItem(idx, 'rate', e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl lg-input text-xs font-bold text-right tabular-nums min-w-0"
                    />
                  </div>

                  <div className="flex items-center gap-1 flex-wrap">
                    {[1, 5, 50, 100, 500, 1000].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => {
                          triggerHaptic('selection');
                          updateItem(idx, 'qty', String(q));
                          if (q >= 50) updateItem(idx, 'unit', 'kg');
                        }}
                        className="px-2 py-0.5 rounded-full bg-amber-500/12 text-amber-700 dark:text-amber-300 text-[9px] font-extrabold tabular-nums press-btn"
                      >
                        {q}{q >= 50 ? 'kg' : ''}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between pt-2 border-t border-glass">
                <button
                  type="button"
                  onClick={addItemRow}
                  className="px-3 py-1.5 rounded-full lg-pill text-[11px] font-extrabold text-blue-600 inline-flex items-center gap-1 active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isHi ? 'और आइटम जोड़ें' : 'Add item'}</span>
                </button>
                <div className="text-right tabular-nums">
                  <span className="text-[10px] font-bold text-ink-muted block">
                    {isHi ? 'टोटल' : 'Total'}
                  </span>
                  <span className="text-base font-black text-ink">{formatCurrency(itemsTotal)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Payment Mode Chips (only on Got Paid) */}
          {!isDiya && (
            <div>
              <span className="text-[10px] font-bold text-ink-muted block mb-1.5">
                {isHi ? 'पैसे कैसे मिले?' : 'How was it paid?'}
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'cash', label: isHi ? 'कैश' : 'Cash', icon: Banknote },
                  { id: 'upi', label: 'UPI / QR', icon: Smartphone },
                  { id: 'bank', label: isHi ? 'बैंक' : 'Bank', icon: Landmark }
                ].map((m) => {
                  const Icon = m.icon;
                  const active = paymentMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setPaymentMode(m.id);
                      }}
                      className={`py-2 px-2 rounded-2xl text-[11px] font-extrabold flex items-center justify-center gap-1.5 border transition-all active:scale-95 ${
                        active
                          ? 'bg-emerald-500/18 border-emerald-500/40 text-emerald-600'
                          : 'lg-input text-ink-secondary'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Custom Shop Tags */}
          <div>
            <span className="text-[10px] font-bold text-ink-muted block mb-1.5">{t.itemTag}</span>
            <div className="flex flex-wrap gap-1.5">
              {(selectedTag && !availableTags.includes(selectedTag)
                ? [selectedTag, ...availableTags]
                : availableTags
              ).map((tag) => {
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setSelectedTag(tag);
                    }}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold press-btn ${
                      active
                        ? 'bg-slate-900/85 text-white dark:bg-white/90 dark:text-slate-900 border border-white/25'
                        : 'lg-pill text-ink-secondary'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dates Row */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-ink-muted mb-1">
                {isHi ? 'एंट्री तारीख' : 'Entry Date'}
              </label>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setDatePickerTarget('tx');
                }}
                className="w-full px-3 py-2 rounded-2xl lg-input text-[11px] font-bold flex items-center justify-between"
              >
                <span className="text-ink tabular-nums">{customDate || t.today}</span>
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
              </button>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-ink-muted mb-1">
                {isHi ? 'अगली तारीख (वैकल्पिक)' : 'Next Pay Date'}
              </label>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setDatePickerTarget('promise');
                }}
                className="w-full px-3 py-2 rounded-2xl lg-input text-[11px] font-bold flex items-center justify-between"
              >
                <span className={nextPromiseDate ? 'text-ink tabular-nums' : 'text-ink-subtle'}>
                  {nextPromiseDate || t.selectDate}
                </span>
                <Calendar className="w-3.5 h-3.5 text-amber-500" />
              </button>
            </div>
          </div>

          {/* Note */}
          <input
            type="text"
            placeholder={t.addNote}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl lg-input text-xs font-semibold"
          />
          </div>

          {/* Pinned Translucent Glass Submit Bar */}
          <div className="px-4 py-3 lg-footer-glass grid grid-cols-[1fr_auto] gap-2 shrink-0">
            <button
              type="submit"
              disabled={!selectedCustomerId || computedAmount <= 0}
              className={`py-3.5 rounded-[18px] text-white font-bold text-sm press-btn flex items-center justify-center gap-1.5 glass-sheen disabled:opacity-45 ${
                isDiya ? 'lg-pill-rose' : 'lg-pill-emerald'
              }`}
            >
              <Check className="w-4.5 h-4.5 stroke-[2.6]" />
              <span>{isEdit ? t.updateEntry : t.confirmEntry}</span>
              {computedAmount > 0 && (
                <span className="ml-1 px-2 py-0.5 rounded-lg bg-white/20 text-xs tabular-nums">
                  {formatCurrency(computedAmount)}
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={!selectedCustomerId || computedAmount <= 0}
              onClick={() => commitTransaction(true)}
              title={t.billDirectWa}
              className="px-4 py-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 font-extrabold text-xs flex items-center justify-center gap-1 active:scale-95 transition-transform disabled:opacity-40"
            >
              <MessageCircle className="w-4.5 h-4.5" />
              <span>WA</span>
            </button>
          </div>
        </form>
        )}
      </GlassSheet>

      <GlassDatePicker
        isOpen={Boolean(datePickerTarget)}
        onClose={() => setDatePickerTarget(null)}
        value={datePickerTarget === 'tx' ? customDate : nextPromiseDate}
        onChange={(val) => {
          if (datePickerTarget === 'tx') setCustomDate(val);
          else setNextPromiseDate(val);
        }}
        title={datePickerTarget === 'tx' ? t.pickDateTitle : t.pickPromiseTitle}
      />

      <GlassDialog
        isOpen={Boolean(confirmSave)}
        onClose={() => setConfirmSave(null)}
        onConfirm={() => {
          const mode = confirmSave?.alsoSendWhatsApp || false;
          setConfirmSave(null);
          executeTransactionCommit(mode);
        }}
        type="info"
        title={
          isEdit
            ? isHi ? 'एंट्री अपडेट पक्का करें?' : 'Confirm entry update?'
            : isHi ? 'बड़ा अमाउंट एक बार चेक करो!' : 'Double-check big amount!'
        }
        message={
          isEdit
            ? isHi
              ? `${selectedCustomer?.name || ''}: ${formatCurrency(editingTransaction?.amount || 0)} → ${formatCurrency(computedAmount)} सेव करना है?`
              : `Update ${selectedCustomer?.name || ''}'s entry from ${formatCurrency(editingTransaction?.amount || 0)} to ${formatCurrency(computedAmount)}?`
            : isHi
            ? `${selectedCustomer?.name || ''} के खाते में ${formatCurrency(computedAmount)} (${isDiya ? 'उधार दिया' : 'पैसे मिले'}) लिखना है?`
            : `Add ${formatCurrency(computedAmount)} (${isDiya ? 'Gave Credit' : 'Got Paid'}) for ${selectedCustomer?.name || ''}?`
        }
        confirmText={isEdit ? (isHi ? 'हाँ, अपडेट करो' : 'Yes, Update') : (isHi ? 'हाँ, सेव करो' : 'Yes, Save')}
        cancelText={t.cancel}
      />
    </>
  );
};
