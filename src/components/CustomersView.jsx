import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  X,
  UserPlus,
  MapPin,
  Users,
  TrendingDown,
  TrendingUp,
  Clock,
  SortAsc,
  Calendar,
  BellRing,
  Building2
} from 'lucide-react';
import { CustomerCard } from './CustomerCard';
import { GlassSelect } from './GlassSelect';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { useLanguage, formatLocalYMD } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency } from '../utils/whatsapp';
import { triggerHaptic } from '../utils/haptics';

export const CustomersView = ({
  shop,
  customers,
  suppliers = [],
  onSelectCustomer,
  onOpenReceipt,
  onOpenAddCustomer,
  onQuickEntry,
  onToggleFavorite,
  onMarkReminded,
  onOpenReminders
}) => {
  const { t, lang } = useLanguage();
  const { hideBalances } = useTheme();
  const isHi = lang === 'hi';

  const [accountTab, setAccountTab] = useState('customer'); // 'customer' | 'supplier'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVillage, setSelectedVillage] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('dues_high');

  const sourceList = accountTab === 'supplier' ? suppliers : customers;

  const uniqueVillages = useMemo(() => {
    const set = new Set();
    sourceList.forEach((c) => {
      if (c.village && c.village.trim()) set.add(c.village.trim());
    });
    return Array.from(set);
  }, [sourceList]);

  const filteredAccounts = useMemo(() => {
    const todayYmd = formatLocalYMD(new Date());
    const q = searchQuery.toLowerCase().trim();

    const result = sourceList.filter((c) => {
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.nickname && c.nickname.toLowerCase().includes(q)) ||
        (c.village && c.village.toLowerCase().includes(q)) ||
        (c.phone && c.phone.includes(q)) ||
        (c.notes && c.notes.toLowerCase().includes(q));

      if (!matchesSearch) return false;
      if (selectedVillage !== 'all' && c.village !== selectedVillage) return false;
      if (statusFilter === 'due' && c.balance <= 0) return false;
      if (statusFilter === 'settled' && c.balance > 0) return false;
      if (statusFilter === 'overdue' && !(c.balance > 0 && c.promiseDate && c.promiseDate <= todayYmd)) return false;
      if (statusFilter === 'overlimit' && !(c.balance > 0 && c.creditLimit > 0 && c.balance > c.creditLimit)) return false;
      if (statusFilter === 'favorite' && !c.favorite) return false;
      return true;
    });

    return result.sort((a, b) => {
      if (sortBy === 'dues_high') return b.balance - a.balance;
      if (sortBy === 'dues_low') return a.balance - b.balance;
      if (sortBy === 'name') return a.name.localeCompare(b.name, 'hi');
      if (sortBy === 'promise') {
        if (!a.promiseDate && !b.promiseDate) return 0;
        if (!a.promiseDate) return 1;
        if (!b.promiseDate) return -1;
        return a.promiseDate.localeCompare(b.promiseDate);
      }
      if (sortBy === 'recent') {
        const dateA = a.lastTxDate ? new Date(a.lastTxDate) : new Date(a.createdAt);
        const dateB = b.lastTxDate ? new Date(b.lastTxDate) : new Date(b.createdAt);
        return dateB - dateA;
      }
      return 0;
    });
  }, [sourceList, searchQuery, selectedVillage, statusFilter, sortBy]);

  const totalFilteredDues = useMemo(
    () => filteredAccounts.reduce((acc, c) => acc + Math.max(0, c.balance), 0),
    [filteredAccounts]
  );

  const blurClass = hideBalances ? 'balance-hidden' : 'balance-visible';

  return (
    <div className="space-y-3.5 pb-2">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-black text-ink tracking-tight">{t.customerDirectory}</h2>
          <p className="text-xs text-ink-muted font-medium">
            {t.allRegistered(sourceList.length)}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {accountTab === 'customer' && customers.some((c) => c.balance > 0) && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                triggerHaptic('selection');
                onOpenReminders?.();
              }}
              className="w-9 h-9 rounded-2xl lg-pill text-amber-500 flex items-center justify-center"
              aria-label={t.reminderLabel}
            >
              <BellRing className="w-4.5 h-4.5" />
            </motion.button>
          )}
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              triggerHaptic('medium');
              onOpenAddCustomer?.(accountTab);
            }}
            className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold text-xs shadow-md shadow-indigo-500/25 flex items-center gap-1.5 glass-sheen"
          >
            <UserPlus className="w-4 h-4" />
            <span>{accountTab === 'supplier' ? (isHi ? 'सप्लायर जोड़ें' : 'Add Supplier') : t.addNewCustomer}</span>
          </motion.button>
        </div>
      </div>

      {/* Customers ↔ Suppliers Morphing Switcher */}
      <GlassSegmentedControl
        layoutId="ledger-account-type"
        value={accountTab}
        onChange={(next) => {
          setAccountTab(next);
          setSelectedVillage('all');
          setStatusFilter('all');
        }}
        options={[
          {
            value: 'customer',
            label: `${t.customersTab} (${customers.length})`,
            icon: Users
          },
          {
            value: 'supplier',
            label: `${t.suppliersTab} (${suppliers.length})`,
            icon: Building2,
            activeBgClass: 'bg-gradient-to-r from-violet-600 to-purple-600 shadow-violet-500/25'
          }
        ]}
      />

      {/* Search */}
      <div className="relative">
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600 pointer-events-none z-10">
          <Search className="w-4.5 h-4.5" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="w-full pl-11 pr-10 py-3 rounded-2xl lg-input text-sm font-semibold placeholder:text-ink-subtle"
        />
        {searchQuery && (
          <button
            onClick={() => {
              triggerHaptic('light');
              setSearchQuery('');
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full lg-pill flex items-center justify-center text-ink-secondary active:scale-90"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Status Filter Strip */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {[
            { id: 'all', label: t.filterAll },
            { id: 'due', label: t.filterDue },
            { id: 'overdue', label: t.filterOverdue },
            { id: 'overlimit', label: t.overLimitLabel },
            { id: 'favorite', label: t.filterFavorites },
            { id: 'settled', label: t.filterSettled }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => {
                triggerHaptic('selection');
                setStatusFilter(item.id);
              }}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all active:scale-95 ${
                statusFilter === item.id
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25'
                  : 'lg-pill text-ink-secondary'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {uniqueVillages.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            <MapPin className="w-3 h-3 text-ink-muted shrink-0 ml-1" />
            <button
              onClick={() => {
                triggerHaptic('selection');
                setSelectedVillage('all');
              }}
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap transition-all ${
                selectedVillage === 'all'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'lg-pill text-ink-secondary'
              }`}
            >
              {t.allVillages}
            </button>
            {uniqueVillages.map((v) => (
              <button
                key={v}
                onClick={() => {
                  triggerHaptic('selection');
                  setSelectedVillage(v);
                }}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap transition-all ${
                  selectedVillage === v
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'lg-pill text-ink-secondary'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Summary Bar + Custom Sort Menu */}
      <div className="flex items-center justify-between gap-2 px-1 py-2 border-y border-glass">
        <span className="text-xs text-ink-muted font-bold truncate tabular-nums">
          {t.accountsCount(filteredAccounts.length)} •{' '}
          <strong
            className={`font-black ${
              accountTab === 'supplier' ? 'text-violet-600' : 'text-rose-600'
            } ${blurClass}`}
          >
            {formatCurrency(totalFilteredDues)}
          </strong>
        </span>

        <GlassSelect
          size="sm"
          value={sortBy}
          onChange={setSortBy}
          title={t.sortLabel}
          options={[
            { value: 'dues_high', label: t.sortHighDue, icon: TrendingDown },
            { value: 'dues_low', label: t.sortLowDue, icon: TrendingUp },
            { value: 'promise', label: t.promiseDate, icon: Calendar },
            { value: 'recent', label: t.sortRecent, icon: Clock },
            { value: 'name', label: t.sortName, icon: SortAsc }
          ]}
        />
      </div>

      {/* Helpful Swipe Hint (only when list has items) */}
      {filteredAccounts.length > 0 && (
        <p className="text-[10px] font-semibold text-ink-muted text-center -mt-1">
          {isHi
            ? 'स्वाइप करें: दाएँ = पैसे मिले • बाएँ = उधार दिया'
            : 'Swipe card: right = Got Paid • left = Gave Credit'}
        </p>
      )}

      {/* List */}
      <div>
        {sourceList.length === 0 ? (
          <div className="text-center py-12 px-6 lg-surface rounded-3xl my-2">
            <div className="w-14 h-14 rounded-2xl bg-blue-500/12 text-blue-600 flex items-center justify-center mx-auto mb-3">
              {accountTab === 'supplier' ? <Building2 className="w-7 h-7" /> : <Users className="w-7 h-7" />}
            </div>
            <h4 className="font-extrabold text-ink text-base">
              {accountTab === 'supplier'
                ? isHi ? 'अभी कोई सप्लायर नहीं है' : 'No suppliers yet'
                : t.noCustomers}
            </h4>
            <p className="text-xs text-ink-muted mt-1">
              {accountTab === 'supplier'
                ? isHi ? 'जिनसे थोक माल लेते हैं उनका हिसाब यहाँ रखें।' : 'Track wholesalers & distributors you owe.'
                : t.noCustomersDesc}
            </p>
            <button
              onClick={() => {
                triggerHaptic('medium');
                onOpenAddCustomer?.(accountTab);
              }}
              className="mt-4 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-xs shadow-md inline-flex items-center gap-1.5 glass-sheen"
            >
              <UserPlus className="w-4 h-4" />
              <span>{accountTab === 'supplier' ? (isHi ? 'पहला सप्लायर जोड़ें' : 'Add Supplier') : t.addFirstCustomer}</span>
            </button>
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="text-center py-10 lg-surface rounded-3xl">
            <p className="text-xs font-bold text-ink-muted">{t.noMatchingCustomers}</p>
          </div>
        ) : (
          filteredAccounts.map((customer) => (
            <CustomerCard
              key={customer.id}
              customer={customer}
              shop={shop}
              onSelectCustomer={onSelectCustomer}
              onOpenReceipt={onOpenReceipt}
              onQuickEntry={onQuickEntry}
              onToggleFavorite={onToggleFavorite}
              onMarkReminded={onMarkReminded}
            />
          ))
        )}
      </div>
    </div>
  );
};
