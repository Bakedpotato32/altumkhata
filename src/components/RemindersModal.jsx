import React, { useState, useMemo } from 'react';
import { X, BellRing, MessageCircle, Phone, Calendar, CheckCircle2 } from 'lucide-react';
import { GlassSheet } from './GlassSheet';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { useLanguage, parseLocalDate, formatLocalYMD } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency, sendWhatsAppReminder, dialPhone } from '../utils/whatsapp';
import { triggerHaptic } from '../utils/haptics';

export const RemindersModal = ({ isOpen, onClose, customers, shop, onMarkReminded }) => {
  const { lang, t, formatRelativeDate } = useLanguage();
  const { hideBalances } = useTheme();
  const isHi = lang === 'hi';
  const [tone, setTone] = useState('polite');

  const dueCustomers = useMemo(() => {
    const todayYmd = formatLocalYMD(new Date());
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    return customers
      .filter((c) => c.balance > 0)
      .map((c) => {
        const isOverdue = Boolean(c.promiseDate && c.promiseDate <= todayYmd);
        const isOverLimit = Boolean(c.creditLimit > 0 && c.balance > c.creditLimit);
        const dueObj = c.promiseDate ? parseLocalDate(c.promiseDate) : null;
        const daysPast = dueObj ? Math.floor((todayStart - dueObj) / 86400000) : null;
        const remindedToday = c.lastRemindedAt
          ? new Date(c.lastRemindedAt).toDateString() === new Date().toDateString()
          : false;
        return { ...c, isOverdue, isOverLimit, daysPast, remindedToday };
      })
      .sort((a, b) => {
        if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
        if (a.isOverLimit !== b.isOverLimit) return a.isOverLimit ? -1 : 1;
        return b.balance - a.balance;
      });
  }, [customers]);

  const blurClass = hideBalances ? 'balance-hidden' : 'balance-visible';

  return (
    <GlassSheet isOpen={isOpen} onClose={onClose} maxWidth="max-w-lg" zIndex={9993} height="h-[82dvh]" maxHeight="max-h-[82dvh]">
      <div className="p-4 pt-1 flex flex-col flex-1 min-h-0">
        <div className="flex items-center justify-between pb-3 border-b border-glass shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 flex items-center justify-center">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-ink">
                {isHi ? 'रिमाइंडर हब' : 'Reminders Hub'}
              </h3>
              <p className="text-[11px] text-ink-muted tabular-nums">
                {isHi ? `${dueCustomers.length} लोगों का बाकी है` : `${dueCustomers.length} people due`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink-secondary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Message Tone Selector */}
        <div className="py-3 shrink-0">
          <p className="text-[10px] font-bold text-ink-muted mb-1.5 px-1">
            {isHi ? 'मैसेज का अंदाज़ चुनें' : 'Pick message tone'}
          </p>
          <GlassSegmentedControl
            layoutId="reminder-tone-seg"
            size="sm"
            value={tone}
            onChange={setTone}
            options={[
              {
                value: 'polite',
                label: isHi ? 'प्यार से' : 'Polite',
                activeBgClass: 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/25'
              },
              {
                value: 'festive',
                label: isHi ? 'महीने वाला' : 'Monthly',
                activeBgClass: 'bg-gradient-to-r from-blue-600 to-indigo-600 shadow-blue-500/25'
              },
              {
                value: 'firm',
                label: isHi ? 'सख़्त' : 'Firm',
                activeBgClass: 'bg-gradient-to-r from-rose-500 to-orange-500 shadow-rose-500/25'
              }
            ]}
          />
        </div>

        {/* List */}
        <div className="space-y-2 overflow-y-auto no-scrollbar pb-2 flex-1">
          {dueCustomers.length === 0 ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
              <p className="text-xs font-bold text-ink-muted">{t.allSettledNotice}</p>
            </div>
          ) : (
            dueCustomers.map((c) => (
              <div
                key={c.id}
                className="p-3 rounded-2xl lg-input flex items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-ink truncate">{c.name}</span>
                    {c.isOverLimit && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 text-[9px] font-extrabold shrink-0">
                        {t.overLimitLabel}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 text-[10px] font-semibold">
                    <span className={`text-rose-600 font-black tabular-nums ${blurClass}`}>
                      {formatCurrency(c.balance)}
                    </span>
                    {c.isOverdue && (
                      <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                        <Calendar className="w-2.5 h-2.5" />
                        {c.daysPast === 0
                          ? isHi ? 'आज' : 'Today'
                          : `${c.daysPast}${isHi ? ' दिन लेट' : 'd late'}`}
                      </span>
                    )}
                    {c.remindedToday ? (
                      <span className="text-emerald-600 font-bold">
                        ✓ {isHi ? 'आज भेजा' : 'Sent today'}
                      </span>
                    ) : c.lastRemindedAt ? (
                      <span className="text-ink-muted">
                        {formatRelativeDate(c.lastRemindedAt)}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={!c.phone}
                    onClick={() => {
                      triggerHaptic('light');
                      dialPhone(c.phone);
                    }}
                    className="w-8 h-8 rounded-xl bg-sky-500/12 text-sky-600 flex items-center justify-center disabled:opacity-30 active:scale-90 transition-transform"
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      onMarkReminded?.(c.id);
                      sendWhatsAppReminder({ customer: c, shop, mode: tone, lang });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-[11px] font-extrabold flex items-center gap-1 shadow-sm active:scale-95 transition-transform"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{isHi ? 'भेजें' : 'Send'}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </GlassSheet>
  );
};
