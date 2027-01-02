import React from 'react';
import {
  ShoppingBag,
  Truck,
  ArrowUpRight,
  ArrowDownLeft
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { triggerHaptic } from '../utils/haptics';

/**
 * Poppy 2x2 Liquid Glass Quick Action Tiles:
 * - Sell Item  -> Electric Cyan Glass
 * - Bulk Sell  -> Mango Sunset Glass (500kg / 1000kg+)
 * - Gave Credit -> Coral Rose Glass
 * - Got Paid    -> Jade Emerald Glass
 */
export const ActionCards = ({ onOpenTransaction, onOpenSell }) => {
  const { t, lang } = useLanguage();
  const isHi = lang === 'hi';

  const tiles = [
    {
      id: 'sell',
      eyebrow: isHi ? 'बिलिंग' : 'POS',
      title: t.sellItem,
      sub: t.sellItemSub,
      icon: ShoppingBag,
      cls: 'lg-tint-cyan',
      onClick: () => {
        triggerHaptic('medium');
        onOpenSell?.({ subTab: 'pos', bulkMode: false });
      }
    },
    {
      id: 'bulk',
      eyebrow: isHi ? 'थोक' : 'BULK',
      title: t.bulkSell,
      sub: t.bulkSellSub,
      icon: Truck,
      cls: 'lg-tint-sunset',
      onClick: () => {
        triggerHaptic('medium');
        onOpenSell?.({ subTab: 'pos', bulkMode: true });
      }
    },
    {
      id: 'diya',
      eyebrow: isHi ? 'नामे' : 'DEBIT',
      title: t.giveCredit,
      sub: t.giveCreditSub,
      icon: ArrowUpRight,
      cls: 'lg-tint-rose',
      onClick: () => {
        triggerHaptic('medium');
        onOpenTransaction?.('diya');
      }
    },
    {
      id: 'liya',
      eyebrow: isHi ? 'जमा' : 'CASH IN',
      title: t.receivePayment,
      sub: t.receivePaymentSub,
      icon: ArrowDownLeft,
      cls: 'lg-tint-emerald',
      onClick: () => {
        triggerHaptic('success');
        onOpenTransaction?.('liya');
      }
    }
  ];

  return (
    <div className="grid grid-cols-2 gap-2.5 anim-rise anim-delay-1">
      {tiles.map((tile) => {
        const Icon = tile.icon;
        return (
          <button
            key={tile.id}
            type="button"
            onClick={tile.onClick}
            className={`press-hero relative overflow-hidden rounded-[24px] p-3.5 ${tile.cls} text-white text-left glass-sheen flex flex-col justify-between min-h-[6.9rem]`}
          >
            <div className="flex items-center justify-between w-full relative z-10">
              <span className="text-[9.5px] font-extrabold tracking-[0.07em] uppercase text-white/88 px-2 py-0.5 rounded-full bg-white/16 border border-white/18">
                {tile.eyebrow}
              </span>
              <div className="w-8.5 h-8.5 rounded-full bg-white/20 border border-white/24 flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4 text-white stroke-[2.4]" />
              </div>
            </div>

            <div className="relative z-10 mt-3 min-w-0">
              <h3 className="text-[14.5px] font-extrabold leading-tight tracking-[-0.015em] truncate">
                {tile.title}
              </h3>
              <p className="text-[10.5px] text-white/85 mt-0.5 font-medium truncate">
                {tile.sub}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
};
