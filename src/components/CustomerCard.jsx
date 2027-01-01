import React, { useEffect, useRef } from 'react';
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
 * - Pure GPU translate3d() inside requestAnimationFrame (zero Framer Motion lag,
 *   zero React re-renders while swiping, crisp direction lock so vertical scroll
 *   never stutters on Android WebView).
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
  const { t, lang, formatDate, formatRelativeDate } = useLanguage();
  const { hideBalances } = useTheme();
  const isHi = lang === 'hi';

  const cardRef = useRef(null);
  const rightHintRef = useRef(null);
  const leftHintRef = useRef(null);
  const rafRef = useRef(null);
  const wasDraggedRef = useRef(false);
  const dragRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    locked: null, // 'x' | 'y' | null
    dx: 0
  });

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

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

  const applySwipeFrame = () => {
    rafRef.current = null;
    const dx = dragRef.current.dx;
    if (cardRef.current) {
      cardRef.current.style.transform = `translate3d(${dx.toFixed(1)}px, 0, 0)`;
    }
    if (rightHintRef.current) {
      rightHintRef.current.style.opacity = dx > 18 ? String(Math.min(1, (dx - 18) / 60)) : '0';
    }
    if (leftHintRef.current) {
      leftHintRef.current.style.opacity = dx < -18 ? String(Math.min(1, (-dx - 18) / 60)) : '0';
    }
  };

  const resetCard = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (cardRef.current) {
      cardRef.current.style.transition = 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)';
      cardRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
    if (rightHintRef.current) rightHintRef.current.style.opacity = '0';
    if (leftHintRef.current) leftHintRef.current.style.opacity = '0';
  };

  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      locked: null,
      dx: 0
    };
    wasDraggedRef.current = false;
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d.active || e.pointerId !== d.pointerId) return;

    const rawDx = e.clientX - d.startX;
    const rawDy = e.clientY - d.startY;

    if (!d.locked) {
      if (Math.abs(rawDy) > 10 && Math.abs(rawDy) > Math.abs(rawDx)) {
        d.locked = 'y';
        d.active = false;
        return;
      }
      if (Math.abs(rawDx) > 10 && Math.abs(rawDx) >= Math.abs(rawDy)) {
        d.locked = 'x';
        wasDraggedRef.current = true;
        if (cardRef.current) cardRef.current.style.transition = 'none';
      } else {
        return;
      }
    }

    if (d.locked === 'x') {
      // Soft damped resistance past 105px
      const sign = rawDx >= 0 ? 1 : -1;
      const abs = Math.abs(rawDx);
      d.dx = sign * (abs <= 105 ? abs : 105 + (abs - 105) * 0.25);
      if (!rafRef.current) rafRef.current = requestAnimationFrame(applySwipeFrame);
    }
  };

  const handlePointerEnd = (e, cancelled = false) => {
    const d = dragRef.current;
    if (!d.active || e.pointerId !== d.pointerId) return;
    const finalDx = d.dx;
    const wasXSwipe = d.locked === 'x';
    d.active = false;
    d.locked = null;
    d.dx = 0;

    if (wasXSwipe) {
      resetCard();
      if (!cancelled) {
        if (finalDx > 88) {
          triggerHaptic('success');
          onQuickEntry?.('liya', customer.id);
        } else if (finalDx < -88) {
          triggerHaptic('medium');
          onQuickEntry?.('diya', customer.id);
        }
      }
      setTimeout(() => {
        wasDraggedRef.current = false;
      }, 90);
    }
  };

  return (
    <div className="list-item-contain mb-3 relative rounded-3xl overflow-hidden">
      {/* Swipe Reveal Background Layer */}
      <div className="absolute inset-0 flex items-center justify-between px-5 pointer-events-none">
        <div
          ref={rightHintRef}
          style={{ opacity: 0 }}
          className="flex items-center gap-1.5 text-emerald-600 font-extrabold text-xs transition-opacity duration-100"
        >
          <ArrowDownLeft className="w-5 h-5" />
          <span>{t.receivePayment}</span>
        </div>
        <div
          ref={leftHintRef}
          style={{ opacity: 0 }}
          className="flex items-center gap-1.5 text-rose-600 font-extrabold text-xs transition-opacity duration-100"
        >
          <span>{t.giveCredit}</span>
          <ArrowUpRight className="w-5 h-5" />
        </div>
      </div>

      {/* Main Swipeable Glass Card */}
      <div
        ref={cardRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => handlePointerEnd(e, false)}
        onPointerCancel={(e) => handlePointerEnd(e, true)}
        style={{ touchAction: 'pan-y', willChange: 'transform' }}
        className={`lg-surface rounded-3xl p-4 relative press-card ${
          isOverLimit ? 'border-rose-500/35' : isOverdue ? 'border-amber-500/35' : ''
        }`}
      >
        <div
          onClick={() => {
            if (wasDraggedRef.current) return;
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
                    {formatDate(customer.promiseDate)}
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
              className="p-0.5 -mr-0.5 -mt-0.5 mb-1 press-btn"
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
            className="flex items-center justify-center gap-1 py-2 rounded-xl bg-emerald-500/12 text-emerald-600 text-[10px] font-extrabold border border-emerald-500/20 press-btn disabled:opacity-35"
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
            className="flex items-center justify-center gap-1 py-2 rounded-xl bg-sky-500/12 text-sky-600 text-[10px] font-extrabold border border-sky-500/20 press-btn disabled:opacity-35"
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
            className="flex items-center justify-center gap-1 py-2 rounded-xl bg-indigo-500/12 text-indigo-600 text-[10px] font-extrabold border border-indigo-500/20 press-btn"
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
            className="flex items-center justify-center gap-1 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[10px] font-extrabold shadow-sm press-btn"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{isHi ? 'एंट्री' : 'Entry'}</span>
          </button>
        </div>
      </div>
    </div>
  );
});
