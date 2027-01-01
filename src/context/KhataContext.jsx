import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { triggerHaptic } from '../utils/haptics';
import { exportJsonBackup } from '../utils/export';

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

  const [storageWarning, setStorageWarning] = useState(false);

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
    const fallbackLimit = parseCreditLimit(shop.defaultCreditLimit, 3000);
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
    triggerHaptic('success');
    return newCust;
  }, [shop.defaultCreditLimit]);

  const updateCustomer = useCallback((id, patch) => {
    setCustomersRaw((prev) =>
      prev.map((c) => (c.id === id ? normalizeCustomer({ ...c, ...patch, id }) : c))
    );
    triggerHaptic('success');
  }, []);

  const toggleFavorite = useCallback((id) => {
    setCustomersRaw((prev) =>
      prev.map((c) => (c.id === id ? { ...c, favorite: !c.favorite } : c))
    );
    triggerHaptic('selection');
  }, []);

  const archiveCustomer = useCallback((id) => {
    setCustomersRaw((prev) =>
      prev.map((c) => (c.id === id ? { ...c, archived: true } : c))
    );
    triggerHaptic('medium');
  }, []);

  const restoreCustomer = useCallback((id) => {
    setCustomersRaw((prev) =>
      prev.map((c) => (c.id === id ? { ...c, archived: false } : c))
    );
    triggerHaptic('success');
  }, []);

  const markReminded = useCallback((id) => {
    setCustomersRaw((prev) =>
      prev.map((c) => (c.id === id ? { ...c, lastRemindedAt: new Date().toISOString() } : c))
    );
  }, []);

  // Delete returns full snapshot for 5s Undo!
  const deleteCustomer = useCallback((customerId) => {
    const cust = customersRaw.find((c) => c.id === customerId) || null;
    const custTxs = transactions.filter((t) => t.customerId === customerId);
    setCustomersRaw((prev) => prev.filter((c) => c.id !== customerId));
    setTransactions((prev) => prev.filter((t) => t.customerId !== customerId));
    triggerHaptic('heavy');
    return cust ? { customer: cust, transactions: custTxs } : null;
  }, [customersRaw, transactions]);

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
    triggerHaptic('success');
  }, []);

  // CRUD: Transactions
  const addTransaction = useCallback(({ customerId, type, amount, tag, note, date, paymentMode, items }) => {
    const parsed = safeParseDate(date);
    const resolvedDate = parsed ? parsed.toISOString() : new Date().toISOString();

    const newTx = normalizeTransaction({
      id: makeId('tx'),
      customerId,
      type,
      amount: Math.abs(Number(amount)),
      tag: tag || (type === 'diya' ? (shop.customTags?.[0] || 'राशन') : 'हिसाब क्लियर'),
      note: (note || '').trim(),
      date: resolvedDate,
      paymentMode: paymentMode || (type === 'diya' ? 'credit' : 'cash'),
      items: Array.isArray(items) ? items : []
    });
    setTransactions((prev) => [newTx, ...prev]);
    triggerHaptic(type === 'liya' ? 'success' : 'medium');
    return newTx;
  }, [shop.customTags]);

  const updateTransaction = useCallback((id, patch) => {
    setTransactions((prev) =>
      prev.map((tx) =>
        tx.id === id
          ? normalizeTransaction({ ...tx, ...patch, id, updatedAt: new Date().toISOString() })
          : tx
      )
    );
    triggerHaptic('success');
  }, []);

  const settleCustomerAccount = useCallback((customerId, paymentMode = 'cash', lang = 'hi') => {
    const cust = accountMap[customerId];
    if (!cust || cust.balance <= 0) return null;

    const tx = addTransaction({
      customerId,
      type: 'liya',
      amount: cust.balance,
      tag: lang === 'en' ? 'Settled' : 'पूरा क्लियर',
      note: lang === 'en' ? 'Account settled in full' : 'खाता पूरा चुकता किया',
      paymentMode
    });
    triggerHaptic('success');
    return tx;
  }, [accountMap, addTransaction]);

  // Delete returns transaction snapshot for Undo
  const deleteTransaction = useCallback((id) => {
    const tx = transactions.find((t) => t.id === id) || null;
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    triggerHaptic('selection');
    return tx;
  }, [transactions]);

  const restoreDeletedTransaction = useCallback((tx) => {
    if (!tx) return;
    setTransactions((prev) => {
      if (prev.some((item) => item.id === tx.id)) return prev;
      return [tx, ...prev];
    });
    triggerHaptic('success');
  }, []);

  // CRUD: Cashbook (रोज़नामचा — walk-in cash/UPI sales & expenses)
  const addCashbookEntry = useCallback(({ type, amount, category, note, paymentMode = 'cash', date }) => {
    const resolvedDate =
      date && !Number.isNaN(new Date(date).getTime())
        ? new Date(date).toISOString()
        : new Date().toISOString();

    const entry = {
      id: makeId('cb'),
      type: type === 'expense' ? 'expense' : 'sale',
      amount: Math.abs(Number(amount) || 0),
      category: category || (type === 'expense' ? 'खर्च' : 'नकद बिक्री'),
      note: (note || '').trim(),
      paymentMode,
      date: resolvedDate
    };
    setCashbook((prev) => [entry, ...prev]);
    triggerHaptic('success');
    return entry;
  }, []);

  const deleteCashbookEntry = useCallback((id) => {
    const entry = cashbook.find((e) => e.id === id) || null;
    setCashbook((prev) => prev.filter((e) => e.id !== id));
    triggerHaptic('selection');
    return entry;
  }, [cashbook]);

  const restoreCashbookEntry = useCallback((entry) => {
    if (!entry) return;
    setCashbook((prev) => (prev.some((e) => e.id === entry.id) ? prev : [entry, ...prev]));
    triggerHaptic('success');
  }, []);

  // Shop Profile & Settings
  const setupShop = useCallback((details) => {
    setShop((prev) => ({
      ...prev,
      ...details,
      isConfigured: true
    }));
    triggerHaptic('success');
  }, []);

  const updateCustomTags = useCallback((tags) => {
    const cleaned = Array.from(new Set(tags.map((t) => String(t).trim()).filter(Boolean)));
    setShop((prev) => ({ ...prev, customTags: cleaned }));
    triggerHaptic('selection');
  }, []);

  // Clean wipe
  const purgeAllData = useCallback(() => {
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
    triggerHaptic('heavy');
  }, []);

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

    if (mode === 'replace') {
      if (parsed.shop) setShop({ ...INITIAL_SHOP, ...parsed.shop, isConfigured: true });
      setCustomersRaw(incomingCusts);
      setTransactions(incomingTxs);
      setCashbook(incomingCb);
    } else {
      if (parsed.shop && !shop.isConfigured) {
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
    triggerHaptic('success');
  }, [shop.isConfigured]);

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
        restoreFromBackup
      }}
    >
      {children}
    </KhataContext.Provider>
  );
};

export const useKhata = () => useContext(KhataContext);
