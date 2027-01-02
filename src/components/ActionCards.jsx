import React from 'react';
import { ArrowUpRight, ArrowDownLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { triggerHaptic } from '../utils/haptics';

/**
 * Translucent Jewel-Tinted Liquid Glass Primary Action Tiles:
 * - Gave Credit -> Translucent Rose Quartz Glass
 * - Got Paid    -> Translucent Jade Emerald Glass
 */
export const ActionCards = ({ onOpenTransaction }) => {
  const { t, lang } = useLanguage();

  return (
    <div className="grid grid-cols-2 gap-3 anim-rise anim-delay-1">
      {/* Rose Quartz Liquid Glass: Gave Credit */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic('medium');
          onOpenTransaction('diya');
        }}
        className="press-hero relative overflow-hidden rounded-[24px] p-4 lg-tint-rose text-white text-left glass-sheen flex flex-col justify-between min-h-[8.25rem]"
      >
        <div className="flex items-center justify-between w-full relative z-10">
          <span className="text-[10px] font-bold tracking-[0.06em] uppercase text-white/85">
            {lang === 'hi' ? 'नामे' : 'DEBIT'}
          </span>
          <div className="w-9 h-9 rounded-full bg-white/18 border border-white/20 flex items-center justify-center">
            <ArrowUpRight className="w-4.5 h-4.5 text-white stroke-[2.4]" />
          </div>
        </div>

        <div className="flex items-end justify-between gap-2 relative z-10 mt-4">
          <div className="min-w-0">
            <h3 className="text-[15.5px] font-extrabold leading-tight tracking-[-0.015em] truncate">
              {t.giveCredit}
            </h3>
            <p className="text-[11px] text-white/80 mt-0.5 font-medium truncate">
              {t.giveCreditSub}
            </p>
          </div>
          <span className="w-6 h-6 rounded-full bg-white/16 border border-white/24 flex items-center justify-center shrink-0">
            <ChevronRight className="w-3.5 h-3.5 text-white" />
          </span>
        </div>
      </button>

      {/* Jade Emerald Liquid Glass: Got Paid */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic('success');
          onOpenTransaction('liya');
        }}
        className="press-hero relative overflow-hidden rounded-[24px] p-4 lg-tint-emerald text-white text-left glass-sheen flex flex-col justify-between min-h-[8.25rem]"
      >
        <div className="flex items-center justify-between w-full relative z-10">
          <span className="text-[10px] font-bold tracking-[0.06em] uppercase text-white/85">
            {lang === 'hi' ? 'जमा' : 'CASH IN'}
          </span>
          <div className="w-9 h-9 rounded-full bg-white/18 border border-white/20 flex items-center justify-center">
            <ArrowDownLeft className="w-4.5 h-4.5 text-white stroke-[2.4]" />
          </div>
        </div>

        <div className="flex items-end justify-between gap-2 relative z-10 mt-4">
          <div className="min-w-0">
            <h3 className="text-[15.5px] font-extrabold leading-tight tracking-[-0.015em] truncate">
              {t.receivePayment}
            </h3>
            <p className="text-[11px] text-white/80 mt-0.5 font-medium truncate">
              {t.receivePaymentSub}
            </p>
          </div>
          <span className="w-6 h-6 rounded-full bg-white/16 border border-white/24 flex items-center justify-center shrink-0">
            <ChevronRight className="w-3.5 h-3.5 text-white" />
          </span>
        </div>
      </button>
    </div>
  );
};
