import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { triggerHaptic } from '../utils/haptics';
import { exportJsonBackup } from '../utils/export';
import { DEFAULT_RECEIPT_PREFS } from '../utils/receiptModel';

export const SHOP_TYPE_PRESETS = {
  kirana: {
    labelHi: 'किराना / जनरल स्टोर',
    labelEn: 'Kirana / General Store',
    tagsHi: ['राशन', 'तेल / मसाला', 'दूध / दही', 'दाल / चावल', 'सब्ज़ी / फल', 'नकद उधार', 'हिसाब क्लियर'],
    tagsEn: ['Groceries', 'Oil / Spices', 'Milk / Dairy', 'Rice / Dal', 'Veggies', 'Cash Loan', 'Settled']
  },
  medical: {
    labelHi: 'मेडिकल / फ़ार्मेसी',
    labelEn: 'Medical / Pharmacy',
    tagsHi: ['दवाई', 'टेस्ट', 'बेबी केयर', 'हेल्थ प्रोडक्ट', 'इमरजेंसी', 'हिसाब क्लियर'],
    tagsEn: ['Medicine', 'Lab Test', 'Baby Care', 'Health Item', 'Emergency', 'Settled']
  },
  hardware: {
    labelHi: 'हार्डवेयर / इलेक्ट्रिकल',
    labelEn: 'Hardware / Electrical',
    tagsHi: ['पाइप / फिटिंग', 'पेंट', 'तार / स्विच', 'सीमेंट / सरिया', 'मज़दूरी', 'हिसाब क्लियर'],
    tagsEn: ['Pipes', 'Paint', 'Wire / Switch', 'Cement', 'Labor', 'Settled']
  },
  dairy: {
    labelHi: 'डेयरी / दूध की दुकान',
    labelEn: 'Dairy / Milk Shop',
    tagsHi: ['दूध', 'दही', 'घी / मक्खन', 'पनीर', 'महीने का कार्ड', 'हिसाब क्लियर'],
    tagsEn: ['Milk', 'Curd', 'Ghee / Butter', 'Paneer', 'Monthly Plan', 'Settled']
  },
  clothing: {
    labelHi: 'कपड़े / रेडीमेड',
    labelEn: 'Clothing / Apparel',
    tagsHi: ['शर्ट / पैंट', 'साड़ी', 'बच्चों के कपड़े', 'सिलाई', 'त्योहार', 'हिसाब क्लियर'],
    tagsEn: ['Shirt / Pant', 'Saree', 'Kids Wear', 'Tailoring', 'Festive', 'Settled']
  },
  general: {
    labelHi: 'कोई भी बिज़नेस',
    labelEn: 'General Business',
    tagsHi: ['सामान', 'सर्विस', 'एडवांस', 'नकद उधार', 'ट्रांसपोर्ट', 'हिसाब क्लियर'],
    tagsEn: ['Items', 'Service', 'Advance', 'Cash Loan', 'Transport', 'Settled']
  }
};

export const DEFAULT_TAGS = SHOP_TYPE_PRESETS.kirana.tagsHi;

const MAX_HISTORY_ITEMS = 150;
const MAX_SNAPSHOT_BYTES = 240_000;

const INITIAL_SHOP = {
  isConfigured: false,
  shopName: '',
  ownerName: '',
  phone: '',
  upiId: '',
  address: '',
  logo: null,
  shopType: 'kirana',
  customTags: DEFAULT_TAGS,
  billFooter: '',
  receiptStyle: 'glass',
  receiptPrefs: DEFAULT_RECEIPT_PREFS,
  includeWatermark: true,
  defaultCreditLimit: 3000,
  lastBackupAt: null
};

const makeId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const safeLoad = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const safeSave = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

const jsonSize = (obj) => {
  try {
    return JSON.stringify(obj).length;
  } catch {
    return Infinity;
  }
};

const parseCreditLimit = (val, fallback = 3000) => {
  if (val === 0 || val === '0') return 0;
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const safeParseDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const local = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isNaN(local.getTime()) ? null : local;
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const normalizeCustomer = (c) => ({
  ...c,
  id: c.id || makeId('cust'),
  accountType: c.accountType || 'customer',
  openingBalance: Number(c.openingBalance) || 0,
  creditLimit: parseCreditLimit(c.creditLimit, 3000),
  notes: c.notes || '',
  favorite: Boolean(c.favorite),
  lastRemindedAt: c.lastRemindedAt || null,
  archived: Boolean(c.archived)
});

const normalizeTransaction = (tx) => ({
  ...tx,
  id: tx.id || makeId('tx'),
  amount: Math.abs(Number(tx.amount) || 0),
  paymentMode: tx.paymentMode || (tx.type === 'diya' ? 'credit' : 'cash'),
  items: Array.isArray(tx.items) ? tx.items : []
});

const stripLargeFields = (obj) => {
  if (!obj) return obj;
  const copy = { ...obj };
  if (typeof copy.photo === 'string' && copy.photo.length > 15_000) delete copy.photo;
  if (typeof copy.logo === 'string' && copy.logo.length > 15_000) delete copy.logo;
  return copy;
};

const KhataContext = createContext();

export const KhataProvider = ({ children }) => {
  const [shop, setShop] = useState(() => ({
    ...INITIAL_SHOP,
    ...safeLoad('altum_shop', {})
  }));

  const [customersRaw, setCustomersRaw] = useState(() => {
    const saved = safeLoad('altum_customers', []);
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((c) => !['cust-1', 'cust-2', 'cust-3'].includes(c.id))
      .map(normalizeCustomer);
  });

  const [transactions, setTransactions] = useState(() => {
    const saved = safeLoad('altum_transactions', []);
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((t) => !['tx-1', 'tx-2', 'tx-3', 'tx-4', 'tx-5'].includes(t.id))
      .map(normalizeTransaction);
  });

  const [cashbook, setCashbook] = useState(() => {
    const saved = safeLoad('altum_cashbook', []);
    return Array.isArray(saved) ? saved : [];
  });

  const [history, setHistory] = useState(() => {
    const saved = safeLoad('altum_history_v1', []);
    return Array.isArray(saved) ? saved.slice(0, MAX_HISTORY_ITEMS) : [];
  });

  const [storageWarning, setStorageWarning] = useState(false);

  // Refs for synchronous lookups without stale closures
  const shopRef = useRef(shop);
  const customersRef = useRef(customersRaw);
  const transactionsRef = useRef(transactions);
  const cashbookRef = useRef(cashbook);
  const historyRef = useRef(history);

  shopRef.current = shop;
  customersRef.current = customersRaw;
  transactionsRef.current = transactions;
  cashbookRef.current = cashbook;
  historyRef.current = history;

  useEffect(() => {
    if (!safeSave('altum_shop', shop)) setStorageWarning(true);
  }, [shop]);

  useEffect(() => {
    if (!safeSave('altum_customers', customersRaw)) setStorageWarning(true);
  }, [customersRaw]);

  useEffect(() => {
    if (!safeSave('altum_transactions', transactions)) setStorageWarning(true);
  }, [transactions]);

  useEffect(() => {
    if (!safeSave('altum_cashbook', cashbook)) setStorageWarning(true);
  }, [cashbook]);

  useEffect(() => {
    safeSave('altum_history_v1', history);
  }, [history]);

  const recordHistory = useCallback((entry) => {
    const item = {
      id: makeId('hist'),
      timestamp: new Date().toISOString(),
      category: entry.category || 'tx',
      action: entry.action,
      subjectName: entry.subjectName || '',
      amount: entry.amount ?? null,
      oldAmount: entry.oldAmount ?? null,
      txType: entry.txType || null,
      detail: entry.detail || '',
      changedKeys: Array.isArray(entry.changedKeys) ? entry.changedKeys : [],
      canUndo: entry.canUndo !== false && Boolean(entry.snapshot),
      undone: false,
      undoneAt: null,
      snapshot: entry.snapshot || null
    };
    setHistory((prev) => [item, ...prev].slice(0, MAX_HISTORY_ITEMS));
    return item.id;
  }, []);

  const markHistoryUndoneByMatch = useCallback((predicate) => {
    const now = new Date().toISOString();
    setHistory((prev) => {
      let matched = false;
      return prev.map((item) => {
        if (!matched && !item.undone && predicate(item)) {
          matched = true;
          return { ...item, undone: true, undoneAt: now };
        }
        return item;
      });
    });
  }, []);

  // Live aggregated balances including openingBalance
  const accountMap = useMemo(() => {
    const map = {};
    customersRaw.forEach((c) => {
      const opening = Number(c.openingBalance) || 0;
      map[c.id] = {
        ...c,
        balance: opening,
        totalDiya: opening > 0 ? opening : 0,
        totalLiya: opening < 0 ? Math.abs(opening) : 0,
        txCount: 0,
        lastTxDate: null
      };
    });

    transactions.forEach((tx) => {
      if (!map[tx.customerId]) return;
      const amt = Number(tx.amount) || 0;
      map[tx.customerId].txCount += 1;
      if (tx.type === 'diya') {
        map[tx.customerId].balance += amt;
        map[tx.customerId].totalDiya += amt;
      } else {
        map[tx.customerId].balance -= amt;
        map[tx.customerId].totalLiya += amt;
      }
      const txDate = safeParseDate(tx.date);
      const prevLast = safeParseDate(map[tx.customerId].lastTxDate);
      if (txDate && (!prevLast || txDate > prevLast)) {
        map[tx.customerId].lastTxDate = tx.date;
      }
    });

    return map;
  }, [customersRaw, transactions]);

  const allAccounts = useMemo(() => {
    return Object.values(accountMap).sort((a, b) => b.balance - a.balance);
  }, [accountMap]);

  const customers = useMemo(
    () => allAccounts.filter((c) => !c.archived && c.accountType !== 'supplier'),
    [allAccounts]
  );

  const suppliers = useMemo(
    () => allAccounts.filter((c) => !c.archived && c.accountType === 'supplier'),
    [allAccounts]
  );

  const archivedCustomers = useMemo(
    () => allAccounts.filter((c) => c.archived),
    [allAccounts]
  );

  const totalReceivables = useMemo(
    () => customers.reduce((acc, curr) => acc + Math.max(0, curr.balance), 0),
    [customers]
  );

  const totalPayables = useMemo(
    () => suppliers.reduce((acc, curr) => acc + Math.max(0, curr.balance), 0),
    [suppliers]
  );

  const todayStr = new Date().toDateString();

  const customerIdSet = useMemo(
    () => new Set(customers.map((c) => c.id)),
    [customers]
  );

  const todayCollected = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (tx.type !== 'liya' || !customerIdSet.has(tx.customerId)) return false;
        const d = safeParseDate(tx.date);
        return d && d.toDateString() === todayStr;
      })
      .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  }, [transactions, customerIdSet, todayStr]);

  const todayGiven = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (tx.type !== 'diya' || !customerIdSet.has(tx.customerId)) return false;
        const d = safeParseDate(tx.date);
        return d && d.toDateString() === todayStr;
      })
      .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  }, [transactions, customerIdSet, todayStr]);

  // CRUD: Customers & Suppliers
  const addCustomer = useCallback((payload) => {
    const fallbackLimit = parseCreditLimit(shopRef.current.defaultCreditLimit, 3000);
    const newCust = normalizeCustomer({
      id: makeId('cust'),
      name: (payload.name || '').trim(),
      nickname: (payload.nickname || '').trim(),
      phone: (payload.phone || '').trim(),
      village: (payload.village || '').trim() || 'गाँव',
      creditLimit: parseCreditLimit(payload.creditLimit, fallbackLimit),
      openingBalance: Number(payload.openingBalance) || 0,
      accountType: payload.accountType || 'customer',
      notes: (payload.notes || '').trim(),
      photo: payload.photo || null,
      promiseDate: payload.promiseDate || '',
      favorite: Boolean(payload.favorite),
      lastRemindedAt: null,
      archived: false,
      createdAt: new Date().toISOString()
    });
    setCustomersRaw((prev) => [newCust, ...prev]);
    recordHistory({
      category: 'customer',
      action: 'customer_add',
      subjectName: newCust.name,
      amount: newCust.openingBalance > 0 ? newCust.openingBalance : null,
      detail: newCust.village,
      snapshot: { customerId: newCust.id, accountType: newCust.accountType }
    });
    triggerHaptic('success');
    return newCust;
  }, [recordHistory]);

  const updateCustomer = useCallback((id, patch) => {
    const prevCust = customersRef.current.find((c) => c.id === id);
    if (!prevCust) return;

    const changedKeys = Object.keys(patch || {}).filter((k) => {
      if (k === 'id') return false;
      return JSON.stringify(prevCust[k]) !== JSON.stringify(patch[k]);
    });

    setCustomersRaw((prev) =>
      prev.map((c) => (c.id === id ? normalizeCustomer({ ...c, ...patch, id }) : c))
    );

    if (changedKeys.length > 0) {
      const beforePatch = {};
      changedKeys.forEach((k) => {
        beforePatch[k] = prevCust[k];
      });
      const canSavePhoto = jsonSize(beforePatch) < MAX_SNAPSHOT_BYTES;
      recordHistory({
        category: 'customer',
        action: 'customer_edit',
        subjectName: patch.name || prevCust.name,
        oldAmount: changedKeys.includes('openingBalance') ? prevCust.openingBalance : null,
        amount: changedKeys.includes('openingBalance') ? Number(patch.openingBalance) || 0 : null,
        changedKeys: changedKeys.filter((k) => k !== 'photo'),
        canUndo: canSavePhoto,
        snapshot: canSavePhoto ? { customerId: id, before: beforePatch } : null
      });
    }
    triggerHaptic('success');
  }, [recordHistory]);

  const toggleFavorite = useCallback((id) => {
    setCustomersRaw((prev) =>
      prev.map((c) => (c.id === id ? { ...c, favorite: !c.favorite } : c))
    );
    triggerHaptic('selection');
  }, []);

  const archiveCustomer = useCallback((id) => {
    const cust = customersRef.current.find((c) => c.id === id);
    if (!cust) return;
    setCustomersRaw((prev) =>
      prev.map((c) => (c.id === id ? { ...c, archived: true } : c))
    );
    recordHistory({
      category: 'customer',
      action: 'customer_archive',
      subjectName: cust.name,
      snapshot: { customerId: id }
    });
    triggerHaptic('medium');
  }, [recordHistory]);

  const restoreCustomer = useCallback((id) => {
    const cust = customersRef.current.find((c) => c.id === id);
    if (!cust) return;
    setCustomersRaw((prev) =>
      prev.map((c) => (c.id === id ? { ...c, archived: false } : c))
    );
    recordHistory({
      category: 'customer',
      action: 'customer_restore',
      subjectName: cust.name,
      snapshot: { customerId: id }
    });
    triggerHaptic('success');
  }, [recordHistory]);

  const markReminded = useCallback((id) => {
    setCustomersRaw((prev) =>
      prev.map((c) => (c.id === id ? { ...c, lastRemindedAt: new Date().toISOString() } : c))
    );
  }, []);

  // Delete returns full snapshot for Undo toast + logs full reversible history entry
  const deleteCustomer = useCallback((customerId) => {
    const cust = customersRef.current.find((c) => c.id === customerId) || null;
    if (!cust) return null;
    const custTxs = transactionsRef.current.filter((t) => t.customerId === customerId);
    const liveBal = accountMap[customerId]?.balance ?? cust.openingBalance ?? 0;

    setCustomersRaw((prev) => prev.filter((c) => c.id !== customerId));
    setTransactions((prev) => prev.filter((t) => t.customerId !== customerId));

    const snapCust = stripLargeFields(cust);
    const snap = { customer: snapCust, transactions: custTxs };
    const fit = jsonSize(snap) < MAX_SNAPSHOT_BYTES;

    recordHistory({
      category: 'customer',
      action: 'customer_delete',
      subjectName: cust.name,
      amount: liveBal > 0 ? liveBal : null,
      detail: `${custTxs.length}`,
      canUndo: fit,
      snapshot: fit ? snap : null
    });

    triggerHaptic('heavy');
    return { customer: cust, transactions: custTxs };
  }, [accountMap, recordHistory]);

  const restoreDeletedCustomer = useCallback((snapshot) => {
    if (!snapshot?.customer) return;
    setCustomersRaw((prev) => {
      if (prev.some((c) => c.id === snapshot.customer.id)) return prev;
      return [snapshot.customer, ...prev];
    });
    if (Array.isArray(snapshot.transactions) && snapshot.transactions.length > 0) {
      setTransactions((prev) => {
        const existingIds = new Set(prev.map((t) => t.id));
        const restored = snapshot.transactions.filter((t) => !existingIds.has(t.id));
        return [...restored, ...prev];
      });
    }
    markHistoryUndoneByMatch(
      (item) => item.action === 'customer_delete' && item.snapshot?.customer?.id === snapshot.customer.id
    );
    triggerHaptic('success');
  }, [markHistoryUndoneByMatch]);

  // CRUD: Transactions
  const addTransaction = useCallback(
    ({ customerId, type, amount, tag, note, date, paymentMode, items }, meta = {}) => {
      const parsed = safeParseDate(date);
      const resolvedDate = parsed ? parsed.toISOString() : new Date().toISOString();

      const newTx = normalizeTransaction({
        id: makeId('tx'),
        customerId,
        type,
        amount: Math.abs(Number(amount)),
        tag: tag || (type === 'diya' ? (shopRef.current.customTags?.[0] || 'राशन') : 'हिसाब क्लियर'),
        note: (note || '').trim(),
        date: resolvedDate,
        paymentMode: paymentMode || (type === 'diya' ? 'credit' : 'cash'),
        items: Array.isArray(items) ? items : []
      });

      const custName = customersRef.current.find((c) => c.id === customerId)?.name || '';
      setTransactions((prev) => [newTx, ...prev]);

      if (!meta.skipHistory) {
        recordHistory({
          category: 'tx',
          action: meta.actionOverride || 'tx_add',
          subjectName: custName,
          amount: newTx.amount,
          txType: newTx.type,
          detail: newTx.tag,
          snapshot: { tx: newTx }
        });
      }

      triggerHaptic(type === 'liya' ? 'success' : 'medium');
      return newTx;
    },
    [recordHistory]
  );

  const updateTransaction = useCallback((id, patch) => {
    const prevTx = transactionsRef.current.find((tx) => tx.id === id);
    if (!prevTx) return;
    const nextTx = normalizeTransaction({
      ...prevTx,
      ...patch,
      id,
      updatedAt: new Date().toISOString()
    });
    const custName = customersRef.current.find((c) => c.id === nextTx.customerId)?.name || '';

    setTransactions((prev) => prev.map((tx) => (tx.id === id ? nextTx : tx)));

    recordHistory({
      category: 'tx',
      action: 'tx_edit',
      subjectName: custName,
      oldAmount: prevTx.amount,
      amount: nextTx.amount,
      txType: nextTx.type,
      detail: nextTx.tag,
      snapshot: { before: prevTx, after: nextTx }
    });
    triggerHaptic('success');
  }, [recordHistory]);

  const settleCustomerAccount = useCallback((customerId, paymentMode = 'cash', lang = 'hi') => {
    const cust = accountMap[customerId];
    if (!cust || cust.balance <= 0) return null;

    const tx = addTransaction(
      {
        customerId,
        type: 'liya',
        amount: cust.balance,
        tag: lang === 'en' ? 'Settled' : 'पूरा क्लियर',
        note: lang === 'en' ? 'Account settled in full' : 'पूरा अकाउंट क्लियर किया',
        paymentMode
      },
      { actionOverride: 'tx_settle' }
    );
    triggerHaptic('success');
    return tx;
  }, [accountMap, addTransaction]);

  const deleteTransaction = useCallback((id) => {
    const tx = transactionsRef.current.find((t) => t.id === id) || null;
    if (!tx) return null;
    const custName = customersRef.current.find((c) => c.id === tx.customerId)?.name || '';

    setTransactions((prev) => prev.filter((t) => t.id !== id));
    recordHistory({
      category: 'tx',
      action: 'tx_delete',
      subjectName: custName,
      amount: tx.amount,
      txType: tx.type,
      detail: tx.tag,
      snapshot: { tx }
    });
    triggerHaptic('selection');
    return tx;
  }, [recordHistory]);

  const restoreDeletedTransaction = useCallback((tx) => {
    if (!tx) return;
    setTransactions((prev) => {
      if (prev.some((item) => item.id === tx.id)) return prev;
      return [tx, ...prev];
    });
    markHistoryUndoneByMatch(
      (item) => item.action === 'tx_delete' && item.snapshot?.tx?.id === tx.id
    );
    triggerHaptic('success');
  }, [markHistoryUndoneByMatch]);

  // CRUD: Cashbook (walk-in cash/UPI sales & expenses)
  const addCashbookEntry = useCallback(({ type, amount, category, note, paymentMode = 'cash', date }) => {
    const resolvedDate =
      date && !Number.isNaN(new Date(date).getTime())
        ? new Date(date).toISOString()
        : new Date().toISOString();

    const entry = {
      id: makeId('cb'),
      type: type === 'expense' ? 'expense' : 'sale',
      amount: Math.abs(Number(amount) || 0),
      category: category || (type === 'expense' ? 'खर्च' : 'कैश सेल'),
      note: (note || '').trim(),
      paymentMode,
      date: resolvedDate
    };
    setCashbook((prev) => [entry, ...prev]);
    recordHistory({
      category: 'cashbook',
      action: 'cashbook_add',
      subjectName: entry.category,
      amount: entry.amount,
      txType: entry.type,
      detail: entry.paymentMode.toUpperCase(),
      snapshot: { entry }
    });
    triggerHaptic('success');
    return entry;
  }, [recordHistory]);

  const deleteCashbookEntry = useCallback((id) => {
    const entry = cashbookRef.current.find((e) => e.id === id) || null;
    if (!entry) return null;
    setCashbook((prev) => prev.filter((e) => e.id !== id));
    recordHistory({
      category: 'cashbook',
      action: 'cashbook_delete',
      subjectName: entry.category,
      amount: entry.amount,
      txType: entry.type,
      detail: entry.paymentMode.toUpperCase(),
      snapshot: { entry }
    });
    triggerHaptic('selection');
    return entry;
  }, [recordHistory]);

  const restoreCashbookEntry = useCallback((entry) => {
    if (!entry) return;
    setCashbook((prev) => (prev.some((e) => e.id === entry.id) ? prev : [entry, ...prev]));
    markHistoryUndoneByMatch(
      (item) => item.action === 'cashbook_delete' && item.snapshot?.entry?.id === entry.id
    );
    triggerHaptic('success');
  }, [markHistoryUndoneByMatch]);

  // Shop Profile & Settings
  const setupShop = useCallback((details) => {
    const prevShop = shopRef.current;
    const wasConfigured = prevShop.isConfigured;
    const changedKeys = Object.keys(details || {}).filter(
      (k) => k !== 'lastBackupAt' && JSON.stringify(prevShop[k]) !== JSON.stringify(details[k])
    );

    setShop((prev) => ({
      ...prev,
      ...details,
      isConfigured: true
    }));

    if (wasConfigured && changedKeys.length > 0) {
      const beforePatch = {};
      changedKeys.forEach((k) => {
        beforePatch[k] = prevShop[k];
      });
      // Don't log pinCode plaintext or huge base64 logos into history
      const safeBefore = { ...beforePatch };
      if ('pinCode' in safeBefore) delete safeBefore.pinCode;
      if (typeof safeBefore.logo === 'string' && safeBefore.logo.length > 15_000) delete safeBefore.logo;
      const canUndo =
        !changedKeys.includes('pinCode') &&
        !changedKeys.includes('pinEnabled') &&
        Object.keys(safeBefore).length > 0 &&
        jsonSize(safeBefore) < MAX_SNAPSHOT_BYTES;

      recordHistory({
        category: 'settings',
        action: 'shop_update',
        subjectName: details.shopName || prevShop.shopName || 'Shop',
        changedKeys: changedKeys.filter((k) => k !== 'pinCode'),
        canUndo,
        snapshot: canUndo ? { before: safeBefore } : null
      });
    }
    triggerHaptic('success');
  }, [recordHistory]);

  const updateCustomTags = useCallback((tags) => {
    const cleaned = Array.from(new Set(tags.map((t) => String(t).trim()).filter(Boolean)));
    const prevTags = shopRef.current.customTags || [];
    setShop((prev) => ({ ...prev, customTags: cleaned }));
    recordHistory({
      category: 'settings',
      action: 'tags_update',
      subjectName: `${cleaned.length}`,
      detail: `${prevTags.length} → ${cleaned.length}`,
      snapshot: { before: { customTags: prevTags } }
    });
    triggerHaptic('selection');
  }, [recordHistory]);

  // Clean wipe (saves full snapshot in history if compact enough so user can undo!)
  const purgeAllData = useCallback(() => {
    const prevSnapshot = {
      prevCustomers: customersRef.current.map(stripLargeFields),
      prevTransactions: transactionsRef.current,
      prevCashbook: cashbookRef.current
    };
    const countLabel = `${customersRef.current.length} • ${transactionsRef.current.length}`;
    const fit = jsonSize(prevSnapshot) < MAX_SNAPSHOT_BYTES;

    try {
      localStorage.removeItem('altum_customers');
      localStorage.removeItem('altum_transactions');
      localStorage.removeItem('altum_cashbook');
    } catch {
      // ignore
    }
    setCustomersRaw([]);
    setTransactions([]);
    setCashbook([]);
    recordHistory({
      category: 'settings',
      action: 'purge_all',
      subjectName: countLabel,
      canUndo: fit,
      snapshot: fit ? prevSnapshot : null
    });
    triggerHaptic('heavy');
  }, [recordHistory]);

  // Native Backup & Restore
  const backupData = useCallback(async () => {
    const exportedAt = await exportJsonBackup({
      shop,
      customers: customersRaw,
      transactions,
      cashbook
    });
    setShop((prev) => ({ ...prev, lastBackupAt: exportedAt }));
    triggerHaptic('success');
    return exportedAt;
  }, [shop, customersRaw, transactions, cashbook]);

  const restoreFromBackup = useCallback((parsed, mode = 'merge') => {
    const incomingCusts = (parsed.customers || []).map(normalizeCustomer);
    const incomingTxs = (parsed.transactions || []).map(normalizeTransaction);
    const incomingCb = Array.isArray(parsed.cashbook)
      ? parsed.cashbook.map((e) => ({ ...e, id: e.id || makeId('cb'), amount: Math.abs(Number(e.amount) || 0) }))
      : [];

    const prevSnapshot = {
      prevCustomers: customersRef.current.map(stripLargeFields),
      prevTransactions: transactionsRef.current,
      prevCashbook: cashbookRef.current
    };
    const fit = jsonSize(prevSnapshot) < MAX_SNAPSHOT_BYTES;

    if (mode === 'replace') {
      if (parsed.shop) setShop({ ...INITIAL_SHOP, ...parsed.shop, isConfigured: true });
      setCustomersRaw(incomingCusts);
      setTransactions(incomingTxs);
      setCashbook(incomingCb);
    } else {
      if (parsed.shop && !shopRef.current.isConfigured) {
        setShop({ ...INITIAL_SHOP, ...parsed.shop, isConfigured: true });
      }
      setCustomersRaw((prev) => {
        const ids = new Set(prev.map((c) => c.id));
        return [...prev, ...incomingCusts.filter((c) => !ids.has(c.id))];
      });
      setTransactions((prev) => {
        const ids = new Set(prev.map((t) => t.id));
        return [...prev, ...incomingTxs.filter((t) => !ids.has(t.id))];
      });
      setCashbook((prev) => {
        const ids = new Set(prev.map((e) => e.id));
        return [...prev, ...incomingCb.filter((e) => !ids.has(e.id))];
      });
    }

    recordHistory({
      category: 'settings',
      action: 'backup_restore',
      subjectName: mode.toUpperCase(),
      detail: `${incomingCusts.length} • ${incomingTxs.length}`,
      canUndo: fit,
      snapshot: fit ? prevSnapshot : null
    });
    triggerHaptic('success');
  }, [recordHistory]);

  // History Management: Undo any reversible action, delete single log item, or clear all
  const undoHistoryItem = useCallback((historyId) => {
    const item = historyRef.current.find((h) => h.id === historyId);
    if (!item || item.undone || !item.canUndo || !item.snapshot) {
      return { ok: false, reason: 'unavailable' };
    }

    const s = item.snapshot;
    switch (item.action) {
      case 'tx_add':
      case 'tx_settle':
        if (s.tx?.id) {
          setTransactions((prev) => prev.filter((t) => t.id !== s.tx.id));
        }
        break;
      case 'tx_edit':
        if (s.before?.id) {
          setTransactions((prev) => {
            const exists = prev.some((t) => t.id === s.before.id);
            return exists
              ? prev.map((t) => (t.id === s.before.id ? normalizeTransaction(s.before) : t))
              : [normalizeTransaction(s.before), ...prev];
          });
        }
        break;
      case 'tx_delete':
        if (s.tx?.id) {
          setTransactions((prev) =>
            prev.some((t) => t.id === s.tx.id) ? prev : [normalizeTransaction(s.tx), ...prev]
          );
        }
        break;
      case 'customer_add':
        if (s.customerId) {
          setCustomersRaw((prev) => prev.filter((c) => c.id !== s.customerId));
          setTransactions((prev) => prev.filter((t) => t.customerId !== s.customerId));
        }
        break;
      case 'customer_edit':
        if (s.customerId && s.before) {
          setCustomersRaw((prev) =>
            prev.map((c) =>
              c.id === s.customerId ? normalizeCustomer({ ...c, ...s.before, id: c.id }) : c
            )
          );
        }
        break;
      case 'customer_delete':
        if (s.customer?.id) {
          setCustomersRaw((prev) =>
            prev.some((c) => c.id === s.customer.id) ? prev : [normalizeCustomer(s.customer), ...prev]
          );
          if (Array.isArray(s.transactions) && s.transactions.length > 0) {
            setTransactions((prev) => {
              const ids = new Set(prev.map((t) => t.id));
              return [...s.transactions.filter((t) => !ids.has(t.id)).map(normalizeTransaction), ...prev];
            });
          }
        }
        break;
      case 'customer_archive':
        if (s.customerId) {
          setCustomersRaw((prev) =>
            prev.map((c) => (c.id === s.customerId ? { ...c, archived: false } : c))
          );
        }
        break;
      case 'customer_restore':
        if (s.customerId) {
          setCustomersRaw((prev) =>
            prev.map((c) => (c.id === s.customerId ? { ...c, archived: true } : c))
          );
        }
        break;
      case 'cashbook_add':
        if (s.entry?.id) {
          setCashbook((prev) => prev.filter((e) => e.id !== s.entry.id));
        }
        break;
      case 'cashbook_delete':
        if (s.entry?.id) {
          setCashbook((prev) => (prev.some((e) => e.id === s.entry.id) ? prev : [s.entry, ...prev]));
        }
        break;
      case 'shop_update':
      case 'tags_update':
        if (s.before) {
          setShop((prev) => ({ ...prev, ...s.before }));
        }
        break;
      case 'purge_all':
      case 'backup_restore':
        if (Array.isArray(s.prevCustomers)) setCustomersRaw(s.prevCustomers.map(normalizeCustomer));
        if (Array.isArray(s.prevTransactions)) setTransactions(s.prevTransactions.map(normalizeTransaction));
        if (Array.isArray(s.prevCashbook)) setCashbook(s.prevCashbook);
        break;
      default:
        return { ok: false, reason: 'unsupported' };
    }

    const now = new Date().toISOString();
    setHistory((prev) =>
      prev.map((h) => (h.id === historyId ? { ...h, undone: true, undoneAt: now } : h))
    );
    triggerHaptic('success');
    return { ok: true };
  }, []);

  const deleteHistoryItem = useCallback((historyId) => {
    setHistory((prev) => prev.filter((h) => h.id !== historyId));
    triggerHaptic('selection');
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    try {
      localStorage.removeItem('altum_history_v1');
    } catch {
      // ignore
    }
    triggerHaptic('heavy');
  }, []);

  return (
    <KhataContext.Provider
      value={{
        shop,
        customers,
        suppliers,
        archivedCustomers,
        allAccounts,
        transactions,
        cashbook,
        history,
        totalReceivables,
        totalPayables,
        todayCollected,
        todayGiven,
        storageWarning,
        clearStorageWarning: () => setStorageWarning(false),
        setupShop,
        updateCustomTags,
        addCustomer,
        updateCustomer,
        toggleFavorite,
        archiveCustomer,
        restoreCustomer,
        markReminded,
        deleteCustomer,
        restoreDeletedCustomer,
        addTransaction,
        updateTransaction,
        settleCustomerAccount,
        deleteTransaction,
        restoreDeletedTransaction,
        addCashbookEntry,
        deleteCashbookEntry,
        restoreCashbookEntry,
        purgeAllData,
        backupData,
        restoreFromBackup,
        undoHistoryItem,
        deleteHistoryItem,
        clearHistory
      }}
    >
      {children}
    </KhataContext.Provider>
  );
};

export const useKhata = () => useContext(KhataContext);
