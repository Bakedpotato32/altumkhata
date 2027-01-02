import React, { useMemo, useState } from 'react';
import {
  History,
  Search,
  X,
  RotateCcw,
  Trash2,
  ArrowUpRight,
  ArrowDownLeft,
  UserPlus,
  UserPen,
  UserMinus,
  Archive,
  ArchiveRestore,
  Edit3,
  CheckCircle2,
  Wallet,
  Settings,
  Tag,
  Upload,
  AlertTriangle,
  ShoppingBag,
  Package,
  Banknote
} from 'lucide-react';
import { GlassDialog } from './GlassDialog';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from './GlassToast';
import { formatCurrency } from '../utils/whatsapp';
import { triggerHaptic } from '../utils/haptics';

const FIELD_LABELS = {
  hi: {
    name: 'नाम',
    nickname: 'निकनेम',
    phone: 'फ़ोन',
    village: 'एरिया',
    creditLimit: 'लिमिट',
    openingBalance: 'पुराना बैलेंस',
    promiseDate: 'पेमेंट डेट',
    notes: 'नोट',
    accountType: 'टाइप',
    shopName: 'शॉप नाम',
    ownerName: 'ओनर नाम',
    upiId: 'UPI ID',
    address: 'एड्रेस',
    shopType: 'शॉप टाइप',
    billFooter: 'बिल फुटर',
    defaultCreditLimit: 'डिफ़ॉल्ट लिमिट',
    receiptStyle: 'बिल डिज़ाइन',
    receiptPrefs: 'रसीद सेटिंग्स',
    customTags: 'टैग्स',
    pinEnabled: 'ऐप लॉक',
    logo: 'लोगो'
  },
  en: {
    name: 'Name',
    nickname: 'Nickname',
    phone: 'Phone',
    village: 'Area',
    creditLimit: 'Limit',
    openingBalance: 'Old Bal',
    promiseDate: 'Pay Date',
    notes: 'Notes',
    accountType: 'Type',
    shopName: 'Shop Name',
    ownerName: 'Owner',
    upiId: 'UPI ID',
    address: 'Address',
    shopType: 'Shop Type',
    billFooter: 'Footer',
    defaultCreditLimit: 'Default Limit',
    receiptStyle: 'Bill Style',
    receiptPrefs: 'Receipt Prefs',
    customTags: 'Tags',
    pinEnabled: 'PIN Lock',
    logo: 'Logo'
  }
};

const getActionMeta = (item, isHi) => {
  const name = item.subjectName || '';
  const amtStr = item.amount != null ? formatCurrency(item.amount) : '';
  const oldStr = item.oldAmount != null ? formatCurrency(item.oldAmount) : '';
  const fields = (item.changedKeys || [])
    .slice(0, 3)
    .map((k) => (isHi ? FIELD_LABELS.hi[k] : FIELD_LABELS.en[k]) || k)
    .join(', ');

  switch (item.action) {
    case 'tx_add': {
      const isDiya = item.txType === 'diya';
      return {
        icon: isDiya ? ArrowUpRight : ArrowDownLeft,
        orbClass: isDiya
          ? 'bg-rose-500/14 border-rose-500/22 text-rose-600 dark:text-rose-400'
          : 'bg-emerald-500/14 border-emerald-500/22 text-emerald-600 dark:text-emerald-400',
        title: isDiya
          ? isHi ? `${name || 'कस्टमर'} को उधार दिया` : `Credit to ${name || 'Customer'}`
          : isHi ? `${name || 'कस्टमर'} से पैसे मिले` : `Payment from ${name || 'Customer'}`,
        sub: item.detail || (isDiya ? (isHi ? 'उधार एंट्री' : 'Credit entry') : (isHi ? 'पेमेंट एंट्री' : 'Payment entry')),
        badge: `${isDiya ? '↑ ' : '↓ '}${amtStr}`,
        badgeClass: isDiya
          ? 'text-rose-600 dark:text-rose-400'
          : 'text-emerald-600 dark:text-emerald-400'
      };
    }
    case 'tx_settle':
      return {
        icon: CheckCircle2,
        orbClass: 'bg-emerald-500/16 border-emerald-500/25 text-emerald-600 dark:text-emerald-400',
        title: isHi ? `${name || 'कस्टमर'} का हिसाब क्लियर` : `Settled ${name || 'Customer'}`,
        sub: isHi ? 'पूरा अकाउंट क्लियर किया' : 'Full balance cleared',
        badge: `✓ ${amtStr}`,
        badgeClass: 'text-emerald-600 dark:text-emerald-400'
      };
    case 'tx_edit':
      return {
        icon: Edit3,
        orbClass: 'bg-blue-500/14 border-blue-500/22 text-blue-600 dark:text-sky-400',
        title: isHi ? `${name || 'कस्टमर'} की एंट्री एडिट` : `Edited entry (${name || 'Customer'})`,
        sub: oldStr && amtStr && oldStr !== amtStr ? `${oldStr} → ${amtStr}` : item.detail || (isHi ? 'एंट्री अपडेट की' : 'Entry updated'),
        badge: amtStr,
        badgeClass: 'text-blue-600 dark:text-sky-400'
      };
    case 'tx_delete':
      return {
        icon: Trash2,
        orbClass: 'bg-rose-500/14 border-rose-500/24 text-rose-600 dark:text-rose-400',
        title: isHi ? `${name || 'कस्टमर'} की एंट्री डिलीट` : `Deleted entry (${name || 'Customer'})`,
        sub: item.detail || (item.txType === 'diya' ? (isHi ? 'उधार एंट्री हटाई' : 'Credit deleted') : (isHi ? 'पेमेंट एंट्री हटाई' : 'Payment deleted')),
        badge: amtStr,
        badgeClass: 'text-rose-600 dark:text-rose-400 line-through opacity-85'
      };
    case 'customer_add':
      return {
        icon: UserPlus,
        orbClass: 'bg-blue-500/14 border-blue-500/22 text-blue-600 dark:text-sky-400',
        title: isHi ? `नया कस्टमर: ${name}` : `Added ${name}`,
        sub: item.detail || (isHi ? 'नया अकाउंट बनाया' : 'New account'),
        badge: amtStr || null,
        badgeClass: 'text-blue-600 dark:text-sky-400'
      };
    case 'customer_edit':
      return {
        icon: UserPen,
        orbClass: 'bg-indigo-500/14 border-indigo-500/22 text-indigo-600 dark:text-indigo-300',
        title: isHi ? `${name} अपडेट किया` : `Updated ${name}`,
        sub: fields || (isHi ? 'डिटेल चेंज की' : 'Details changed'),
        badge: oldStr && amtStr ? `${oldStr} → ${amtStr}` : null,
        badgeClass: 'text-indigo-600 dark:text-indigo-300'
      };
    case 'customer_delete':
      return {
        icon: UserMinus,
        orbClass: 'bg-rose-500/16 border-rose-500/26 text-rose-600 dark:text-rose-400',
        title: isHi ? `${name} डिलीट किया` : `Deleted ${name}`,
        sub: isHi ? `${item.detail || 0} एंट्री के साथ हटाया` : `Removed with ${item.detail || 0} entries`,
        badge: amtStr || null,
        badgeClass: 'text-rose-600 dark:text-rose-400'
      };
    case 'customer_archive':
      return {
        icon: Archive,
        orbClass: 'bg-amber-500/15 border-amber-500/24 text-amber-600 dark:text-amber-300',
        title: isHi ? `${name} आर्काइव किया` : `Archived ${name}`,
        sub: isHi ? 'लिस्ट से छुपाया' : 'Hidden from active list',
        badge: null,
        badgeClass: ''
      };
    case 'customer_restore':
      return {
        icon: ArchiveRestore,
        orbClass: 'bg-emerald-500/15 border-emerald-500/24 text-emerald-600 dark:text-emerald-300',
        title: isHi ? `${name} वापस लाया` : `Restored ${name}`,
        sub: isHi ? 'लिस्ट में वापस जोड़ा' : 'Moved back to active',
        badge: null,
        badgeClass: ''
      };
    case 'cashbook_add': {
      const isSale = item.txType === 'sale';
      return {
        icon: Wallet,
        orbClass: isSale
          ? 'bg-emerald-500/14 border-emerald-500/22 text-emerald-600 dark:text-emerald-400'
          : 'bg-rose-500/14 border-rose-500/22 text-rose-600 dark:text-rose-400',
        title: isSale
          ? isHi ? `कैशबुक सेल: ${name}` : `Sale: ${name}`
          : isHi ? `कैशबुक खर्च: ${name}` : `Expense: ${name}`,
        sub: item.detail || (isSale ? (isHi ? 'बिक्री ऐड' : 'Sale added') : (isHi ? 'खर्च ऐड' : 'Expense added')),
        badge: `${isSale ? '+' : '−'}${amtStr}`,
        badgeClass: isSale
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-rose-600 dark:text-rose-400'
      };
    }
    case 'cashbook_delete':
      return {
        icon: Trash2,
        orbClass: 'bg-rose-500/14 border-rose-500/24 text-rose-600 dark:text-rose-400',
        title: isHi ? `कैशबुक डिलीट: ${name}` : `Deleted cashbook: ${name}`,
        sub: item.detail || (isHi ? 'कैशबुक से हटाया' : 'Removed from cashbook'),
        badge: amtStr,
        badgeClass: 'text-rose-600 dark:text-rose-400 line-through opacity-85'
      };
    case 'tags_update':
      return {
        icon: Tag,
        orbClass: 'bg-violet-500/14 border-violet-500/22 text-violet-600 dark:text-violet-300',
        title: isHi ? 'आइटम टैग्स अपडेट' : 'Updated item tags',
        sub: item.detail || '',
        badge: null,
        badgeClass: ''
      };
    case 'backup_restore':
      return {
        icon: Upload,
        orbClass: 'bg-sky-500/14 border-sky-500/22 text-sky-600 dark:text-sky-300',
        title: isHi ? `बैकअप रिस्टोर (${name})` : `Restored backup (${name})`,
        sub: item.detail || '',
        badge: null,
        badgeClass: ''
      };
    case 'purge_all':
      return {
        icon: AlertTriangle,
        orbClass: 'bg-rose-500/16 border-rose-500/26 text-rose-600 dark:text-rose-400',
        title: isHi ? 'सारा डेटा रीसेट किया' : 'Reset all data',
        sub: item.subjectName || '',
        badge: null,
        badgeClass: ''
      };
    case 'sale_add':
      return {
        icon: ShoppingBag,
        orbClass: 'bg-cyan-500/14 border-cyan-500/24 text-cyan-700 dark:text-cyan-300',
        title: isHi ? `सेल बिल: ${name}` : `Sale bill: ${name}`,
        sub: item.detail || (isHi ? 'बिल बनाया' : 'Invoice created'),
        badge: amtStr,
        badgeClass: 'text-cyan-700 dark:text-cyan-300'
      };
    case 'sale_payment':
      return {
        icon: Banknote,
        orbClass: 'bg-emerald-500/14 border-emerald-500/24 text-emerald-600 dark:text-emerald-400',
        title: isHi ? `बिल पेमेंट मिला: ${name}` : `Bill payment: ${name}`,
        sub: item.detail || '',
        badge: `+${amtStr}`,
        badgeClass: 'text-emerald-600 dark:text-emerald-400'
      };
    case 'sale_delete':
      return {
        icon: Trash2,
        orbClass: 'bg-rose-500/14 border-rose-500/24 text-rose-600 dark:text-rose-400',
        title: isHi ? `सेल बिल डिलीट: ${name}` : `Deleted bill: ${name}`,
        sub: item.detail || '',
        badge: amtStr,
        badgeClass: 'text-rose-600 dark:text-rose-400 line-through opacity-85'
      };
    case 'item_add':
      return {
        icon: Package,
        orbClass: 'bg-amber-500/14 border-amber-500/24 text-amber-700 dark:text-amber-300',
        title: isHi ? `नया आइटम: ${name}` : `Added item: ${name}`,
        sub: item.detail || '',
        badge: amtStr || null,
        badgeClass: 'text-amber-700 dark:text-amber-300'
      };
    case 'item_edit':
      return {
        icon: Edit3,
        orbClass: 'bg-amber-500/14 border-amber-500/24 text-amber-700 dark:text-amber-300',
        title: isHi ? `आइटम एडिट: ${name}` : `Edited item: ${name}`,
        sub: oldStr && amtStr && oldStr !== amtStr ? `${oldStr} → ${amtStr}` : item.detail || '',
        badge: amtStr || null,
        badgeClass: 'text-amber-700 dark:text-amber-300'
      };
    case 'item_restock':
      return {
        icon: Package,
        orbClass: 'bg-emerald-500/14 border-emerald-500/24 text-emerald-600 dark:text-emerald-300',
        title: isHi ? `स्टॉक अपडेट: ${name}` : `Stock updated: ${name}`,
        sub: item.detail || '',
        badge: null,
        badgeClass: ''
      };
    case 'item_delete':
      return {
        icon: Trash2,
        orbClass: 'bg-rose-500/14 border-rose-500/24 text-rose-600 dark:text-rose-400',
        title: isHi ? `आइटम डिलीट: ${name}` : `Deleted item: ${name}`,
        sub: item.detail || '',
        badge: amtStr || null,
        badgeClass: 'text-rose-600 dark:text-rose-400 line-through opacity-85'
      };
    default:
      return {
        icon: Settings,
        orbClass: 'bg-blue-500/14 border-blue-500/22 text-blue-600 dark:text-sky-400',
        title: isHi ? 'शॉप सेटिंग्स अपडेट' : 'Updated shop settings',
        sub: fields || name || '',
        badge: null,
        badgeClass: ''
      };
  }
};

export const HistoryView = ({
  history = [],
  onUndoHistory,
  onDeleteHistoryItem,
  onClearHistory
}) => {
  const { t, lang, formatDate } = useLanguage();
  const { hideBalances } = useTheme();
  const { showToast } = useToast();
  const isHi = lang === 'hi';
  const blurClass = hideBalances ? 'balance-hidden' : 'balance-visible';

  const [filter, setFilter] = useState('all'); // 'all' | 'tx' | 'customer' | 'cashbook' | 'settings' | 'deleted'
  const [search, setSearch] = useState('');
  const [confirmState, setConfirmState] = useState(null); // { kind: 'undo'|'delete'|'clear', item?, meta? }

  const filteredItems = useMemo(() => {
    const q = search.toLowerCase().trim();
    return history.filter((item) => {
      if (filter === 'deleted') {
        if (!['tx_delete', 'customer_delete', 'cashbook_delete', 'sale_delete', 'item_delete', 'purge_all'].includes(item.action)) {
          return false;
        }
      } else if (filter !== 'all' && item.category !== filter) {
        return false;
      }

      if (!q) return true;
      const meta = getActionMeta(item, isHi);
      return (
        meta.title.toLowerCase().includes(q) ||
        meta.sub.toLowerCase().includes(q) ||
        (item.subjectName || '').toLowerCase().includes(q) ||
        String(item.amount ?? '').includes(q)
      );
    });
  }, [history, filter, search, isHi]);

  const groupedByDay = useMemo(() => {
    const todayStr = new Date().toDateString();
    const yest = new Date();
    yest.setDate(yest.getDate() - 1);
    const yestStr = yest.toDateString();

    const groups = [];
    const map = {};
    filteredItems.forEach((item) => {
      const d = new Date(item.timestamp);
      const key = Number.isNaN(d.getTime()) ? 'other' : d.toDateString();
      if (!map[key]) {
        const label =
          key === todayStr
            ? t.today
            : key === yestStr
            ? t.yesterday
            : key === 'other'
            ? ''
            : formatDate(d, { day: '2-digit', month: 'short', year: 'numeric' });
        map[key] = { key, label, items: [] };
        groups.push(map[key]);
      }
      map[key].items.push(item);
    });
    return groups;
  }, [filteredItems, t.today, t.yesterday, formatDate]);

  const undoableCount = useMemo(
    () => history.filter((h) => h.canUndo && !h.undone).length,
    [history]
  );

  const formatTime = (iso) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString(isHi ? 'hi-IN' : 'en-IN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleConfirm = () => {
    if (!confirmState) return;
    if (confirmState.kind === 'undo' && confirmState.item) {
      const res = onUndoHistory?.(confirmState.item.id);
      if (res?.ok) {
        showToast({
          message: isHi ? 'बढ़िया! बदलाव Undo हो गया।' : 'Action undone!',
          type: 'success'
        });
      } else {
        showToast({
          message: isHi ? 'ये Undo नहीं हो पाया।' : 'Could not undo this item.',
          type: 'error'
        });
      }
    } else if (confirmState.kind === 'delete' && confirmState.item) {
      onDeleteHistoryItem?.(confirmState.item.id);
      showToast({
        message: isHi ? 'हिस्ट्री से डिलीट हो गया' : 'Removed from history',
        type: 'info'
      });
    } else if (confirmState.kind === 'clear') {
      onClearHistory?.();
      showToast({
        message: isHi ? 'पूरी हिस्ट्री क्लियर हो गई!' : 'History cleared!',
        type: 'success'
      });
    }
    setConfirmState(null);
  };

  const filterChips = [
    { id: 'all', label: t.historyAll },
    { id: 'sale', label: t.historySales },
    { id: 'catalog', label: t.historyItems },
    { id: 'tx', label: t.historyEntries },
    { id: 'customer', label: t.historyCustomers },
    { id: 'cashbook', label: t.historyCashbook },
    { id: 'deleted', label: t.historyDeleted },
    { id: 'settings', label: t.historySettings }
  ];

  return (
    <div className="space-y-4 pb-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 px-0.5">
        <div>
          <h2 className="text-[22px] font-extrabold text-ink tracking-[-0.025em] leading-tight">
            {t.historyTitle}
          </h2>
          <p className="text-xs text-ink-muted font-medium mt-0.5">
            {t.historySubtitle}
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('heavy');
              setConfirmState({ kind: 'clear' });
            }}
            className="h-8 px-3 rounded-full bg-rose-500/14 border border-rose-500/24 text-rose-600 dark:text-rose-300 text-[11px] font-bold flex items-center gap-1 shrink-0 press-btn"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.clearHistory}</span>
          </button>
        )}
      </div>

      {/* Quick Summary Pills */}
      {history.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5">
          <div className="lg-surface rounded-[20px] p-3 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[12px] bg-blue-500/14 border border-blue-500/22 text-blue-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <History className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[16px] font-extrabold text-ink tabular-nums leading-tight">
                {history.length}
              </div>
              <div className="text-[10px] font-semibold text-ink-muted">
                {isHi ? 'टोटल अपडेट' : 'Total Updates'}
              </div>
            </div>
          </div>

          <div className="lg-surface rounded-[20px] p-3 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[12px] bg-emerald-500/14 border border-emerald-500/22 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[16px] font-extrabold text-ink tabular-nums leading-tight">
                {undoableCount}
              </div>
              <div className="text-[10px] font-semibold text-ink-muted">
                {isHi ? 'Undo हो सकते हैं' : 'Can Undo'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search */}
      {history.length > 0 && (
        <div className="relative">
          <Search className="w-4 h-4 text-blue-600 dark:text-sky-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.historySearchPlaceholder}
            className="w-full pl-10 pr-9 py-2.5 rounded-[18px] lg-input text-[13px] font-semibold placeholder:text-ink-subtle"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full lg-pill flex items-center justify-center text-ink-secondary"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Filter Pills */}
      {history.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {filterChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                setFilter(chip.id);
              }}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap press-btn ${
                filter === chip.id
                  ? 'lg-pill-brand text-white'
                  : 'lg-pill text-ink-secondary'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      )}

      {/* Empty State or Day-Grouped Timeline */}
      {groupedByDay.length === 0 ? (
        <div className="lg-surface rounded-[26px] p-10 text-center">
          <div className="w-14 h-14 rounded-[18px] bg-blue-500/14 border border-blue-500/22 text-blue-600 dark:text-sky-400 flex items-center justify-center mx-auto mb-3">
            <History className="w-7 h-7" />
          </div>
          <h4 className="font-bold text-ink text-base">
            {history.length === 0 ? t.historyEmpty : isHi ? 'कुछ मैच नहीं हुआ' : 'No matching logs'}
          </h4>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed">
            {history.length === 0
              ? t.historyEmptyDesc
              : isHi
              ? 'दूसरा फ़िल्टर या सर्च ट्राई करो।'
              : 'Try another filter or search term.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDay.map((group) => (
            <section key={group.key} className="space-y-2">
              {group.label && (
                <div className="px-1.5 flex items-center justify-between">
                  <span className="lg-eyebrow">{group.label}</span>
                  <span className="text-[10px] font-bold text-ink-muted tabular-nums">
                    {group.items.length}
                  </span>
                </div>
              )}

              <div className="lg-surface rounded-[24px] overflow-hidden">
                {group.items.map((item) => {
                  const meta = getActionMeta(item, isHi);
                  const Icon = meta.icon;
                  return (
                    <div
                      key={item.id}
                      className={`lg-list-row p-3.5 space-y-2.5 ${item.undone ? 'opacity-65' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <div className={`w-9 h-9 rounded-[12px] border flex items-center justify-center shrink-0 ${meta.orbClass}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[13px] font-bold text-ink leading-snug">
                                {meta.title}
                              </span>
                              {item.undone && (
                                <span className="px-1.5 py-0.5 rounded-full bg-amber-500/18 text-amber-700 dark:text-amber-300 text-[9px] font-bold">
                                  {t.undoneBadge}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10.5px] text-ink-muted mt-0.5 flex-wrap tabular-nums">
                              {meta.sub && <span className="truncate">{meta.sub}</span>}
                              {meta.sub && <span>•</span>}
                              <span>{formatTime(item.timestamp)}</span>
                            </div>
                          </div>
                        </div>

                        {meta.badge && (
                          <span className={`text-[12.5px] font-extrabold tabular-nums shrink-0 ${meta.badgeClass} ${blurClass}`}>
                            {meta.badge}
                          </span>
                        )}
                      </div>

                      {/* Row Actions: Undo + Delete Log */}
                      <div className="flex items-center justify-end gap-1.5">
                        {item.canUndo && !item.undone && (
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic('medium');
                              setConfirmState({ kind: 'undo', item, meta });
                            }}
                            className="px-3 py-1.5 rounded-full bg-blue-500/14 border border-blue-500/24 text-blue-700 dark:text-sky-300 text-[10.5px] font-bold flex items-center gap-1 press-btn"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{t.undo}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            setConfirmState({ kind: 'delete', item, meta });
                          }}
                          className="px-2.5 py-1.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-300 text-[10.5px] font-bold flex items-center gap-1 press-btn"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>{t.delete}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Confirmation Dialog for Undo / Delete / Clear History */}
      <GlassDialog
        isOpen={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={handleConfirm}
        type={confirmState?.kind === 'undo' ? 'info' : 'danger'}
        title={
          confirmState?.kind === 'undo'
            ? isHi ? 'पक्का Undo करना है?' : 'Undo this change?'
            : confirmState?.kind === 'clear'
            ? isHi ? 'पूरी हिस्ट्री क्लियर करें?' : 'Clear all history?'
            : isHi ? 'हिस्ट्री से डिलीट करें?' : 'Delete this log?'
        }
        message={
          confirmState?.kind === 'undo'
            ? isHi
              ? `"${confirmState.meta?.title || ''}" वापस पहले जैसा हो जाएगा।`
              : `This will revert "${confirmState.meta?.title || ''}" back to how it was before.`
            : confirmState?.kind === 'clear'
            ? isHi
              ? 'सारी अपडेट हिस्ट्री हट जाएगी (आपका खाता डेटा सेफ रहेगा)।'
              : 'All history logs will be wiped. Your customers & ledger stay safe.'
            : isHi
            ? `"${confirmState?.meta?.title || ''}" हिस्ट्री लिस्ट से हमेशा के लिए हट जाएगा।`
            : `"${confirmState?.meta?.title || ''}" will be removed from the history list.`
        }
        confirmText={
          confirmState?.kind === 'undo'
            ? isHi ? 'हाँ, Undo करो' : 'Yes, Undo'
            : confirmState?.kind === 'clear'
            ? isHi ? 'हाँ, क्लियर करो' : 'Yes, Clear'
            : t.yesDelete
        }
        cancelText={t.cancel}
      />
    </div>
  );
};
