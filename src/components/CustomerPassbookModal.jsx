import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  Trash2,
  Phone,
  FileText,
  MoreVertical,
  Edit3,
  Archive,
  Star,
  Search,
  MessageCircle,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar
} from 'lucide-react';
import { fireConfetti } from '../utils/confetti';
import { GlassSheet } from './GlassSheet';
import { GlassDialog } from './GlassDialog';
import { GlassActionMenu } from './GlassActionMenu';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { formatCurrency, sendWhatsAppReminder, dialPhone } from '../utils/whatsapp';
import { triggerHaptic } from '../utils/haptics';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

export const CustomerPassbookModal = ({
  isOpen,
  onClose,
  customer,
  shop,
  transactions = [],
  onSettleAll,
  onDeleteTransaction,
  onDeleteCustomer,
  onArchiveCustomer,
  onEditCustomer,
  onEditTransaction,
  onQuickEntry,
  onToggleFavorite,
  onMarkReminded,
  onOpenReceipt
}) => {
  const { t, lang, formatDate } = useLanguage();
  const { hideBalances } = useTheme();
  const isHi = lang === 'hi';

  const [filter, setFilter] = useState('all'); // 'all' | 'diya' | 'liya'
  const [search, setSearch] = useState('');
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showSettleConfirm, setShowSettleConfirm] = useState(false);
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);
  const [pendingDeleteTx, setPendingDeleteTx] = useState(null);
  const [waMode, setWaMode] = useState('polite');

  useEffect(() => {
    setFilter('all');
    setSearch('');
  }, [customer?.id]);

  const blurClass = hideBalances ? 'balance-hidden' : 'balance-visible';

  // Compute running balance chronologically (including openingBalance), then display newest first
  const enrichedTxs = useMemo(() => {
    if (!customer) return [];
    const chronological = transactions
      .filter((tx) => tx.customerId === customer.id)
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    let running = Number(customer.openingBalance) || 0;
    const withBal = chronological.map((tx) => {
      running += tx.type === 'diya' ? Number(tx.amount) || 0 : -(Number(tx.amount) || 0);
      return { ...tx, runningBalance: running };
    });

    return withBal.reverse();
  }, [customer, transactions]);

  const filteredTxs = useMemo(() => {
    const q = search.toLowerCase().trim();
    return enrichedTxs.filter((tx) => {
      if (filter !== 'all' && tx.type !== filter) return false;
      if (!q) return true;
      return (
        (tx.tag && tx.tag.toLowerCase().includes(q)) ||
        (tx.note && tx.note.toLowerCase().includes(q)) ||
        String(tx.amount).includes(q)
      );
    });
  }, [enrichedTxs, filter, search]);

  const limit = Number(customer?.creditLimit) || 0;
  const usagePct =
    customer && limit > 0
      ? Math.min(100, Math.round((Math.max(0, customer.balance) / limit) * 100))
      : 0;
  const isSupplier = customer?.accountType === 'supplier';

  const handleConfirmDelete = () => {
    if (!customer) return;
    triggerHaptic('heavy');
    onDeleteCustomer?.(customer.id);
    setShowDeleteConfirm(false);
    onClose();
  };

  return (
    <>
      <GlassSheet
        isOpen={isOpen && Boolean(customer)}
        onClose={onClose}
        maxWidth="max-w-lg"
        zIndex={9990}
        height="h-[90dvh]"
        maxHeight="max-h-[90dvh]"
      >
        {customer && (
          <div className="flex flex-col flex-1 min-h-0">
            {/* Header */}
            <div className="px-4 py-3 border-b border-glass flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                {customer.photo ? (
                  <img
                    src={customer.photo}
                    alt={customer.name}
                    className="w-11 h-11 rounded-2xl object-cover border border-white/80 shrink-0"
                  />
                ) : (
                  <div
                    className={`w-11 h-11 rounded-2xl text-white font-black text-lg flex items-center justify-center shrink-0 ${
                      customer.balance <= 0
                        ? 'bg-gradient-to-tr from-emerald-500 to-teal-500'
                        : isSupplier
                        ? 'bg-gradient-to-tr from-violet-600 to-purple-600'
                        : 'bg-gradient-to-tr from-blue-600 to-indigo-600'
                    }`}
                  >
                    {customer.name.charAt(0)}
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="font-black text-ink text-sm leading-tight truncate">
                    {customer.name}{' '}
                    {customer.nickname && (
                      <span className="text-indigo-600 font-bold">({customer.nickname})</span>
                    )}
                  </h3>
                  <p className="text-[11px] text-ink-muted truncate tabular-nums">
                    {customer.village} • {customer.phone || t.noPhone}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleFavorite?.(customer.id)}
                  className="w-8 h-8 rounded-full lg-pill flex items-center justify-center active:scale-90 transition-transform"
                  aria-label="Star"
                >
                  <Star
                    className={`w-4 h-4 ${
                      customer.favorite ? 'text-amber-400 fill-amber-400' : 'text-ink-muted'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    setShowMoreMenu(true);
                  }}
                  className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink-secondary active:scale-90 transition-transform"
                  aria-label="More options"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    onClose();
                  }}
                  className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink-secondary active:scale-90 transition-transform"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Balance Hero Card — Translucent Jewel Liquid Glass */}
            <div
              className={`mx-4 mt-3 p-4 rounded-[24px] text-white glass-sheen shrink-0 ${
                customer.balance <= 0
                  ? 'lg-pill-emerald'
                  : isSupplier
                  ? 'lg-pill-violet'
                  : 'lg-pill-brand'
              }`}
            >
              <div className="flex items-start justify-between gap-2 relative z-10">
                <div>
                  <span className="text-[10px] font-bold text-white/80 uppercase tracking-[0.05em]">
                    {customer.balance <= 0 ? t.paidInFull : isSupplier ? t.totalPayables : t.totalBalance}
                  </span>
                  <div className={`text-[1.75rem] leading-tight font-extrabold tracking-[-0.03em] tabular-nums mt-0.5 ${blurClass}`}>
                    {formatCurrency(customer.balance)}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {customer.balance > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('medium');
                        setShowSettleConfirm(true);
                      }}
                      className="px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/28 text-white font-bold text-[11px] flex items-center gap-1 border border-white/22 press-btn"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isHi ? 'सब क्लियर' : 'Clear All'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-3 text-[11px]">
                <div className="rounded-xl bg-white/14 px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-white/80 font-semibold">{t.giveCredit}</span>
                  <span className={`font-black tabular-nums ${blurClass}`}>
                    {formatCurrency(customer.totalDiya || 0)}
                  </span>
                </div>
                <div className="rounded-xl bg-white/14 px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-white/80 font-semibold">{t.receivePayment}</span>
                  <span className={`font-black tabular-nums ${blurClass}`}>
                    {formatCurrency(customer.totalLiya || 0)}
                  </span>
                </div>
              </div>

              {customer.balance > 0 && limit > 0 && (
                <div className="mt-2.5">
                  <div className="flex justify-between text-[9px] font-bold text-white/85 mb-1 tabular-nums">
                    <span>{t.limitLabel}: {formatCurrency(limit)}</span>
                    <span>{usagePct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        usagePct >= 100 ? 'bg-rose-300' : usagePct >= 75 ? 'bg-amber-300' : 'bg-emerald-300'
                      }`}
                      style={{ width: `${usagePct}%` }}
                    />
                  </div>
                </div>
              )}

              {customer.promiseDate && (
                <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-white/90">
                  <Calendar className="w-3 h-3" />
                  <span>{t.promiseDate}: {formatDate(customer.promiseDate)}</span>
                </div>
              )}
            </div>

            {/* 3-Tone WhatsApp Reminder Bar */}
            {customer.balance > 0 && (
              <div className="mx-4 mt-2.5 px-3 py-2 rounded-2xl lg-input flex items-center justify-between gap-2 shrink-0">
                <span className="text-[10px] font-bold text-ink-muted flex items-center gap-1">
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                  {t.reminderLabel}:
                </span>
                <div className="flex gap-1.5">
                  {[
                    { id: 'polite', label: isHi ? 'प्यार से' : 'Polite' },
                    { id: 'festive', label: isHi ? 'महीना' : 'Monthly' },
                    { id: 'firm', label: isHi ? 'सख़्त' : 'Firm' }
                  ].map((tone) => (
                    <button
                      key={tone.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setWaMode(tone.id);
                        onMarkReminded?.(customer.id);
                        sendWhatsAppReminder({ customer, shop, mode: tone.id, lang });
                      }}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold active:scale-95 transition-all ${
                        waMode === tone.id
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'lg-pill text-ink-secondary'
                      }`}
                    >
                      {tone.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Filter & Search */}
            <div className="px-4 pt-2.5 pb-1.5 space-y-2 shrink-0">
              <GlassSegmentedControl
                layoutId="passbook-filter-seg"
                size="sm"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: 'all', label: t.filterAll },
                  {
                    value: 'diya',
                    label: t.giveCredit,
                    activeBgClass: 'lg-tint-rose'
                  },
                  {
                    value: 'liya',
                    label: t.receivePayment,
                    activeBgClass: 'lg-tint-emerald'
                  }
                ]}
              />

              {enrichedTxs.length > 3 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={isHi ? 'एंट्री ढूँढें...' : 'Search entries...'}
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl lg-input text-[11px] font-semibold"
                  />
                </div>
              )}
            </div>

            {/* Scrollable Ledger Entries with Running Balance */}
            <div className="px-4 pb-3 overflow-y-auto no-scrollbar space-y-2 flex-1 min-h-0">
              {Number(customer.openingBalance) !== 0 && filter === 'all' && !search && (
                <div className="p-2.5 rounded-2xl lg-input flex items-center justify-between text-xs opacity-85">
                  <div>
                    <span className="font-bold text-ink">{t.openingBalance}</span>
                    <span className="block text-[9px] text-ink-muted">
                      {isHi ? 'शुरुआती बैलेंस' : 'Starting balance'}
                    </span>
                  </div>
                  <span className={`font-black tabular-nums text-ink ${blurClass}`}>
                    {formatCurrency(customer.openingBalance)}
                  </span>
                </div>
              )}

              {filteredTxs.length === 0 ? (
                <p className="text-center text-xs font-semibold text-ink-muted py-10">
                  {t.noTransactions}
                </p>
              ) : (
                filteredTxs.map((tx) => {
                  const isDiya = tx.type === 'diya';
                  return (
                    <div
                      key={tx.id}
                      onClick={() => {
                        triggerHaptic('light');
                        onEditTransaction?.(tx);
                      }}
                      className="p-3 rounded-2xl lg-surface flex items-start justify-between gap-2 cursor-pointer active:scale-[0.99] transition-transform"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-extrabold text-xs text-ink">{tx.tag}</span>
                          <span className="text-[10px] text-ink-muted tabular-nums">
                            {formatDate(tx.date)}
                          </span>
                          {!isDiya && tx.paymentMode && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/12 text-emerald-600 text-[9px] font-extrabold uppercase">
                              {tx.paymentMode}
                            </span>
                          )}
                        </div>
                        {tx.note && (
                          <p className="text-[11px] text-ink-muted mt-0.5 leading-snug">{tx.note}</p>
                        )}
                        {Array.isArray(tx.items) && tx.items.length > 0 && (
                          <div className="mt-1 space-y-0.5">
                            {tx.items.map((it, i) => (
                              <div key={i} className="text-[10px] text-ink-secondary tabular-nums">
                                • {it.name}: {it.netQty ?? it.qty}{it.unit ? ` ${it.unit}` : ''} × ₹{it.rate}{it.priceUnit || it.unit ? `/${it.priceUnit || it.unit}` : ''} = ₹{it.total}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-start gap-2 shrink-0">
                        <div className="text-right">
                          <span
                            className={`font-black text-sm tabular-nums ${
                              isDiya ? 'text-rose-600' : 'text-emerald-600'
                            } ${blurClass}`}
                          >
                            {isDiya ? '-' : '+'} {formatCurrency(tx.amount)}
                          </span>
                          <span className={`block text-[9px] font-bold text-ink-muted tabular-nums ${blurClass}`}>
                            {isHi ? 'बैल:' : 'Bal:'} {formatCurrency(tx.runningBalance)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            triggerHaptic('medium');
                            setPendingDeleteTx(tx);
                          }}
                          className="text-ink-subtle hover:text-rose-500 p-1 -mr-1"
                          aria-label={t.delete}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Pinned Translucent Glass Action Bar */}
            <div className="px-4 py-3 lg-footer-glass grid grid-cols-2 gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('medium');
                  onQuickEntry?.('diya', customer.id);
                }}
                className="py-3 rounded-[18px] lg-pill-rose text-white font-bold text-xs flex items-center justify-center gap-1.5 glass-sheen press-btn"
              >
                <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                <span>{t.giveCredit}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('success');
                  onQuickEntry?.('liya', customer.id);
                }}
                className="py-3 rounded-[18px] lg-pill-emerald text-white font-bold text-xs flex items-center justify-center gap-1.5 glass-sheen press-btn"
              >
                <ArrowDownLeft className="w-4 h-4 stroke-[2.5]" />
                <span>{t.receivePayment}</span>
              </button>
            </div>
          </div>
        )}
      </GlassSheet>

      {/* Custom Glass Action Menu (replaces clutter in header) */}
      <GlassActionMenu
        isOpen={showMoreMenu && Boolean(customer)}
        onClose={() => setShowMoreMenu(false)}
        title={customer?.name}
        subtitle={customer?.village}
        actions={[
          {
            id: 'edit',
            label: isHi ? 'खाता एडिट करें' : 'Edit Account',
            description: isHi ? 'नाम, नंबर, लिमिट या तारीख बदलें' : 'Update details & credit limit',
            icon: Edit3,
            onClick: () => customer && onEditCustomer?.(customer)
          },
          {
            id: 'bill',
            label: t.billTitle,
            description: isHi ? 'WhatsApp, फोटो या PDF बिल भेजें' : 'Share WhatsApp, image or PDF bill',
            icon: FileText,
            variant: 'success',
            onClick: () => customer && onOpenReceipt?.(customer)
          },
          {
            id: 'call',
            label: t.callNow,
            description: customer?.phone || t.noPhone,
            icon: Phone,
            disabled: !customer?.phone,
            onClick: () => customer?.phone && dialPhone(customer.phone)
          },
          {
            id: 'archive',
            label: isHi ? 'आर्काइव करो (लिस्ट से छुपाओ)' : 'Archive Account',
            description: isHi ? 'बाद में सेटिंग्स से रिस्टोर कर सकते हो' : 'Restore anytime from Settings',
            icon: Archive,
            onClick: () => {
              if (customer) setShowArchiveConfirm(true);
            }
          },
          {
            id: 'delete',
            label: t.deleteCustomer,
            description: isHi ? 'खाता और सारी एंट्री हटाएं' : 'Delete account & history',
            icon: Trash2,
            variant: 'danger',
            onClick: () => setShowDeleteConfirm(true)
          }
        ]}
      />

      <GlassDialog
        isOpen={showSettleConfirm && Boolean(customer)}
        onClose={() => setShowSettleConfirm(false)}
        onConfirm={() => {
          setShowSettleConfirm(false);
          if (!customer) return;
          fireConfetti({ particleCount: 55, spread: 72, origin: { y: 0.62 } });
          onSettleAll?.(customer.id, 'cash', lang);
        }}
        title={isHi ? 'पूरा हिसाब क्लियर करें?' : 'Clear full balance?'}
        message={
          customer
            ? isHi
              ? `${customer.name} का पूरा बाकी ${formatCurrency(customer.balance)} "मिला" मार्क हो जाएगा। (जरूरत पड़े तो History से Undo कर सकते हो)`
              : `This will mark ${customer.name}'s full balance of ${formatCurrency(customer.balance)} as paid. You can Undo anytime from History.`
            : ''
        }
        confirmText={isHi ? 'हाँ, क्लियर करो' : 'Yes, Clear All'}
        cancelText={t.cancel}
        type="success"
      />

      <GlassDialog
        isOpen={Boolean(pendingDeleteTx)}
        onClose={() => setPendingDeleteTx(null)}
        onConfirm={() => {
          const tx = pendingDeleteTx;
          setPendingDeleteTx(null);
          if (tx) onDeleteTransaction?.(tx.id);
        }}
        title={isHi ? 'ये एंट्री डिलीट करें?' : 'Delete this entry?'}
        message={
          pendingDeleteTx
            ? isHi
              ? `${pendingDeleteTx.tag} • ${formatCurrency(pendingDeleteTx.amount)} (${formatDate(pendingDeleteTx.date)}) डिलीट हो जाएगी।`
              : `Delete ${pendingDeleteTx.tag} • ${formatCurrency(pendingDeleteTx.amount)} (${formatDate(pendingDeleteTx.date)})?`
            : ''
        }
        confirmText={t.yesDelete}
        cancelText={t.cancel}
        type="danger"
      />

      <GlassDialog
        isOpen={showArchiveConfirm && Boolean(customer)}
        onClose={() => setShowArchiveConfirm(false)}
        onConfirm={() => {
          setShowArchiveConfirm(false);
          if (customer) {
            onArchiveCustomer?.(customer.id);
            onClose();
          }
        }}
        title={isHi ? 'अकाउंट आर्काइव करें?' : 'Archive this account?'}
        message={
          customer
            ? isHi
              ? `${customer.name} मेन लिस्ट से छुप जाएगा। सेटिंग्स या हिस्ट्री से कभी भी वापस ला सकते हो।`
              : `${customer.name} will be hidden from the main list. Restore anytime from Settings or History.`
            : ''
        }
        confirmText={isHi ? 'हाँ, आर्काइव करो' : 'Yes, Archive'}
        cancelText={t.cancel}
        type="info"
      />

      <GlassDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleConfirmDelete}
        title={`${t.deleteCustomer}?`}
        message={
          customer?.balance > 0
            ? `${t.confirmDeleteCust} ${t.dueDeleteWarning} (${formatCurrency(customer.balance)})`
            : t.confirmDeleteCust
        }
        confirmText={t.yesDelete}
        cancelText={t.cancel}
        type="danger"
      />
    </>
  );
};
