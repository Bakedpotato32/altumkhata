import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Phone,
  MessageCircle,
  FileText,
  MapPin,
  AlertCircle,
  Calendar,
  Star,
  Plus,
  ArrowDownLeft,
  ArrowUpRight
} from 'lucide-react';
import { useLanguage, parseLocalDate, formatLocalYMD } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency, sendWhatsAppReminder, dialPhone } from '../utils/whatsapp';
import { triggerHaptic } from '../utils/haptics';

/**
 * Swipeable Liquid Glass Customer / Supplier Card:
 * - Swipe RIGHT -> quick "Got Paid" (Emerald)
 * - Swipe LEFT  -> quick "Gave Credit" (Coral-Rose)
 */
export const CustomerCard = React.memo(({
  customer,
  shop,
  onSelectCustomer,
  onOpenReceipt,
  onQuickEntry,
  onToggleFavorite,
  onMarkReminded
}) => {
  const { t, lang, formatRelativeDate } = useLanguage();
  const { hideBalances } = useTheme();
  const isHi = lang === 'hi';
  const [dragDir, setDragDir] = useState(null);

  const isSupplier = customer.accountType === 'supplier';
  const isSettled = customer.balance <= 0;
  const limit = Number(customer.creditLimit) || 0;
  const isOverLimit = !isSettled && limit > 0 && customer.balance > limit;
  const usagePct = limit > 0 ? Math.min(100, Math.round((Math.max(0, customer.balance) / limit) * 100)) : 0;

  const todayYmd = formatLocalYMD(new Date());
  const isOverdue = !isSettled && customer.promiseDate && customer.promiseDate <= todayYmd;
  const dueDateObj = customer.promiseDate ? parseLocalDate(customer.promiseDate) : null;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const daysPast = dueDateObj ? Math.floor((todayStart - dueDateObj) / 86400000) : null;

  const blurClass = hideBalances ? 'balance-hidden' : 'balance-visible';

  return (
    <div className="list-item-contain mb-3 relative rounded-3xl overflow-hidden">
      {/* Swipe Reveal Background Layer */}
      <div className="absolute inset-0 flex items-center justify-between px-5 pointer-events-none">
        <div
          className={`flex items-center gap-1.5 text-emerald-600 font-extrabold text-xs transition-opacity ${
            dragDir === 'right' ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <ArrowDownLeft className="w-5 h-5" />
          <span>{t.receivePayment}</span>
        </div>
        <div
          className={`flex items-center gap-1.5 text-rose-600 font-extrabold text-xs transition-opacity ${
            dragDir === 'left' ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span>{t.giveCredit}</span>
          <ArrowUpRight className="w-5 h-5" />
        </div>
      </div>

      {/* Main Draggable Glass Card */}
      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0.32, right: 0.32 }}
        onDrag={(_, info) => {
          const next = info.offset.x > 30 ? 'right' : info.offset.x < -30 ? 'left' : null;
          setDragDir((prev) => (prev === next ? prev : next));
        }}
        onDragEnd={(_, info) => {
          setDragDir(null);
          if (info.offset.x > 95) {
            triggerHaptic('success');
            onQuickEntry?.('liya', customer.id);
          } else if (info.offset.x < -95) {
            triggerHaptic('medium');
            onQuickEntry?.('diya', customer.id);
          }
        }}
        style={{ touchAction: 'pan-y' }}
        whileTap={{ scale: 0.988 }}
        className={`lg-surface rounded-3xl p-4 relative ${
          isOverLimit ? 'border-rose-500/35' : isOverdue ? 'border-amber-500/35' : ''
        }`}
      >
        <div
          onClick={() => {
            triggerHaptic('light');
            onSelectCustomer(customer);
          }}
          className="flex items-start justify-between gap-2 cursor-pointer"
        >
          <div className="flex items-start gap-3 min-w-0">
            {/* Avatar */}
            <div className="relative shrink-0">
              {customer.photo ? (
                <img
                  src={customer.photo}
                  alt={customer.name}
                  loading="lazy"
                  className="w-12 h-12 rounded-2xl object-cover border border-white/80 shadow-sm"
                />
              ) : (
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg text-white shadow-sm ${
                    isSettled
                      ? 'bg-gradient-to-tr from-emerald-500 to-teal-500'
                      : isSupplier
                      ? 'bg-gradient-to-tr from-violet-600 to-purple-600'
                      : 'bg-gradient-to-tr from-blue-600 to-indigo-600'
                  }`}
                >
                  {customer.name.charAt(0)}
                </div>
              )}
              {isOverLimit && (
                <span className="absolute -top-1 -right-1 w-4.5 h-4.5 rounded-full bg-rose-500 text-white flex items-center justify-center shadow border border-white">
                  <AlertCircle className="w-3 h-3" />
                </span>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h4 className="font-extrabold text-ink text-[15px] leading-tight truncate">
                  {customer.name}
                </h4>
                {customer.nickname && (
                  <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/12 text-indigo-600 text-[10px] font-bold">
                    {customer.nickname}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-ink-muted mt-1 flex-wrap">
                <span className="inline-flex items-center gap-0.5">
                  <MapPin className="w-3 h-3" />
                  {customer.village}
                </span>
                <span>•</span>
                <span className="tabular-nums">{customer.phone || t.noPhone}</span>
              </div>

              {/* Badges Row */}
              <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                {isOverLimit && (
                  <span className="px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-600 text-[9px] font-extrabold">
                    {t.overLimitLabel}
                  </span>
                )}
                {isOverdue && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-600 text-[9px] font-extrabold">
                    <Calendar className="w-2.5 h-2.5" />
                    {daysPast === 0
                      ? isHi ? 'आज देय' : 'Due today'
                      : isHi ? `${daysPast} दिन लेट` : `${daysPast}d late`}
                  </span>
                )}
                {!isOverdue && customer.promiseDate && !isSettled && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md lg-pill text-ink-muted text-[9px] font-bold tabular-nums">
                    <Calendar className="w-2.5 h-2.5" />
                    {customer.promiseDate}
                  </span>
                )}
                {customer.lastRemindedAt && !isSettled && (
                  <span className="text-[9px] font-semibold text-emerald-600">
                    ✓ {isHi ? 'याद दिलाया:' : 'Reminded'} {formatRelativeDate(customer.lastRemindedAt)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Star + Balance */}
          <div className="flex flex-col items-end shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite?.(customer.id);
              }}
              className="p-0.5 -mr-0.5 -mt-0.5 mb-1 active:scale-90 transition-transform"
              aria-label="Star"
            >
              <Star
                className={`w-4 h-4 ${
                  customer.favorite ? 'text-amber-400 fill-amber-400' : 'text-ink-subtle'
                }`}
              />
            </button>
            <span
              className={`text-[15px] font-black tabular-nums ${
                isSettled
                  ? 'text-emerald-600'
                  : isSupplier
                  ? 'text-violet-600'
                  : 'text-rose-600'
              } ${blurClass}`}
            >
              {formatCurrency(customer.balance)}
            </span>
            <p className="text-[9px] font-bold text-ink-muted uppercase mt-0.5">
              {isSettled ? t.paidInFull : isSupplier ? (isHi ? 'देना है' : 'To pay') : t.totalBalance}
            </p>
          </div>
        </div>

        {/* Credit Limit Progress Bar */}
        {!isSettled && limit > 0 && (
          <div className="mt-2.5">
            <div className="h-1.5 rounded-full bg-slate-500/15 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  usagePct >= 100
                    ? 'bg-gradient-to-r from-rose-500 to-red-600'
                    : usagePct >= 75
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                    : isSupplier
                    ? 'bg-gradient-to-r from-violet-500 to-purple-500'
                    : 'bg-gradient-to-r from-blue-500 to-indigo-500'
                }`}
                style={{ width: `${usagePct}%` }}
              />
            </div>
          </div>
        )}

        {/* Quick Actions Row */}
        <div className="grid grid-cols-4 gap-1.5 mt-3 pt-2.5 border-t border-glass">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerHaptic('medium');
              onMarkReminded?.(customer.id);
              sendWhatsAppReminder({ customer, shop, mode: 'polite', lang });
            }}
            disabled={isSettled}
            className="flex items-center justify-center gap-1 py-2 rounded-xl bg-emerald-500/12 text-emerald-600 text-[10px] font-extrabold border border-emerald-500/20 active:scale-95 transition-transform disabled:opacity-35"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WA</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerHaptic('light');
              dialPhone(customer.phone);
            }}
            disabled={!customer.phone}
            className="flex items-center justify-center gap-1 py-2 rounded-xl bg-sky-500/12 text-sky-600 text-[10px] font-extrabold border border-sky-500/20 active:scale-95 transition-transform disabled:opacity-35"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>{t.callNow}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerHaptic('selection');
              onOpenReceipt(customer);
            }}
            className="flex items-center justify-center gap-1 py-2 rounded-xl bg-indigo-500/12 text-indigo-600 text-[10px] font-extrabold border border-indigo-500/20 active:scale-95 transition-transform"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{isHi ? 'बिल' : 'Bill'}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerHaptic('medium');
              onQuickEntry?.('liya', customer.id);
            }}
            className="flex items-center justify-center gap-1 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[10px] font-extrabold shadow-sm active:scale-95 transition-transform"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{isHi ? 'एंट्री' : 'Entry'}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
});
