import React, { useState, useMemo } from 'react';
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
        const timeA = new Date(a.lastTxDate || a.createdAt).getTime() || 0;
        const timeB = new Date(b.lastTxDate || b.createdAt).getTime() || 0;
        return timeB - timeA;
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
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div>
          <h2 className="text-[22px] font-extrabold text-ink tracking-[-0.025em] leading-tight">
            {t.customerDirectory}
          </h2>
          <p className="text-xs text-ink-muted font-medium mt-0.5">
            {t.allRegistered(sourceList.length)}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {accountTab === 'customer' && customers.some((c) => c.balance > 0) && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                onOpenReminders?.();
              }}
              className="w-9 h-9 rounded-full lg-pill text-amber-500 flex items-center justify-center press-btn"
              aria-label={t.reminderLabel}
            >
              <BellRing className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              triggerHaptic('medium');
              onOpenAddCustomer?.(accountTab);
            }}
            className="h-9 px-3.5 rounded-full lg-tint-brand text-white font-bold text-xs flex items-center gap-1.5 glass-sheen whitespace-nowrap shrink-0 press-btn"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{accountTab === 'supplier' ? (isHi ? 'सप्लायर जोड़ें' : 'Add Supplier') : t.addNewCustomer}</span>
          </button>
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
            activeBgClass: 'lg-tint-violet'
          }
        ]}
      />

      {/* Search */}
      <div className="relative">
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600 dark:text-sky-400 pointer-events-none z-10">
          <Search className="w-4 h-4" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="w-full pl-10 pr-10 py-3 rounded-[18px] lg-input text-[13px] font-semibold placeholder:text-ink-subtle"
        />
        {searchQuery && (
          <button
            onClick={() => {
              triggerHaptic('light');
              setSearchQuery('');
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-6.5 h-6.5 rounded-full lg-pill flex items-center justify-center text-ink-secondary active:scale-90"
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
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap press-btn ${
                statusFilter === item.id
                  ? 'lg-tint-brand text-white'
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
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap press-btn ${
                selectedVillage === 'all'
                  ? 'bg-slate-900/85 text-white dark:bg-white/90 dark:text-slate-900 border border-white/25'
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
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap press-btn ${
                  selectedVillage === v
                    ? 'bg-slate-900/85 text-white dark:bg-white/90 dark:text-slate-900 border border-white/25'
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
        <span className="text-xs text-ink-muted font-semibold truncate tabular-nums">
          {t.accountsCount(filteredAccounts.length)} •{' '}
          <strong
            className={`font-extrabold ${
              accountTab === 'supplier'
                ? 'text-violet-600 dark:text-violet-400'
                : 'text-rose-600 dark:text-rose-400'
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

      {/* Helpful Swipe Hint */}
      {filteredAccounts.length > 0 && (
        <div className="flex justify-center -mt-0.5">
          <span className="px-3 py-1 rounded-full lg-subtile text-[10px] font-semibold text-ink-muted">
            {isHi
              ? 'स्वाइप करें: दाएँ = पैसे मिले • बाएँ = उधार दिया'
              : 'Swipe: right = Got Paid • left = Gave Credit'}
          </span>
        </div>
      )}

      {/* List */}
      <div>
        {sourceList.length === 0 ? (
          <div className="text-center py-12 px-6 lg-surface rounded-[26px] my-2">
            <div className="w-14 h-14 rounded-[18px] bg-blue-500/12 border border-blue-500/20 text-blue-600 dark:text-sky-400 flex items-center justify-center mx-auto mb-3">
              {accountTab === 'supplier' ? <Building2 className="w-7 h-7" /> : <Users className="w-7 h-7" />}
            </div>
            <h4 className="font-bold text-ink text-base">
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
              className="mt-4 px-5 py-2.5 rounded-full lg-tint-brand text-white font-bold text-xs inline-flex items-center gap-1.5 glass-sheen press-btn"
            >
              <UserPlus className="w-4 h-4" />
              <span>{accountTab === 'supplier' ? (isHi ? 'पहला सप्लायर जोड़ें' : 'Add Supplier') : t.addFirstCustomer}</span>
            </button>
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="text-center py-10 lg-surface rounded-[24px]">
            <p className="text-xs font-semibold text-ink-muted">{t.noMatchingCustomers}</p>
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
