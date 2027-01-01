import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { triggerHaptic } from '../utils/haptics';
import { springs } from '../utils/motion';

/**
 * Unified Color Semantics:
 * - Gave Credit (उधार दिया / You'll Get) -> Liquid Coral-Rose
 * - Got Paid    (पैसे मिले / Cash In)   -> Liquid Emerald-Teal
 */
export const ActionCards = ({ onOpenTransaction }) => {
  const { t, lang } = useLanguage();

  return (
    <div className="grid grid-cols-2 gap-3 my-4">
      {/* Coral-Rose: Gave Credit */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.94 }}
        transition={springs.snappy}
        onClick={() => {
          triggerHaptic('medium');
          onOpenTransaction('diya');
        }}
        className="relative overflow-hidden rounded-[1.75rem] p-4 bg-gradient-to-br from-rose-500 via-rose-500 to-pink-600 text-white text-left shadow-[0_14px_30px_-8px_rgba(225,29,72,0.42)] border border-white/35 glass-sheen flex flex-col justify-between h-[9.6rem]"
      >
        <div className="flex items-center justify-between w-full">
          <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[10px] font-extrabold tracking-wide border border-white/25">
            {lang === 'hi' ? 'नामे' : 'DEBIT'}
          </span>
          <div className="w-9 h-9 rounded-2xl bg-white/22 backdrop-blur-md flex items-center justify-center border border-white/30">
            <ArrowUpRight className="w-5 h-5 text-white stroke-[2.5]" />
          </div>
        </div>

        <div>
          <h3 className="text-base font-black leading-tight">{t.giveCredit}</h3>
          <p className="text-[11px] text-rose-50/90 mt-0.5 font-medium">{t.giveCreditSub}</p>
        </div>

        <div className="w-full py-1.5 rounded-xl bg-white/20 backdrop-blur-md text-center text-[11px] font-extrabold border border-white/25">
          {lang === 'hi' ? 'उधार लिखें' : 'Add Credit'}
        </div>
      </motion.button>

      {/* Emerald-Teal: Got Paid */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.94 }}
        transition={springs.snappy}
        onClick={() => {
          triggerHaptic('success');
          onOpenTransaction('liya');
        }}
        className="relative overflow-hidden rounded-[1.75rem] p-4 bg-gradient-to-br from-emerald-500 via-emerald-500 to-teal-600 text-white text-left shadow-[0_14px_30px_-8px_rgba(5,150,105,0.42)] border border-white/35 glass-sheen flex flex-col justify-between h-[9.6rem]"
      >
        <div className="flex items-center justify-between w-full">
          <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[10px] font-extrabold tracking-wide border border-white/25">
            {lang === 'hi' ? 'जमा' : 'CASH IN'}
          </span>
          <div className="w-9 h-9 rounded-2xl bg-white/22 backdrop-blur-md flex items-center justify-center border border-white/30">
            <ArrowDownLeft className="w-5 h-5 text-white stroke-[2.5]" />
          </div>
        </div>

        <div>
          <h3 className="text-base font-black leading-tight">{t.receivePayment}</h3>
          <p className="text-[11px] text-emerald-50/90 mt-0.5 font-medium">{t.receivePaymentSub}</p>
        </div>

        <div className="w-full py-1.5 rounded-xl bg-white/20 backdrop-blur-md text-center text-[11px] font-extrabold border border-white/25">
          {lang === 'hi' ? 'जमा लिखें' : 'Add Payment'}
        </div>
      </motion.button>
    </div>
  );
};
