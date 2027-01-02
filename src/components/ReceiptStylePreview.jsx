import React from 'react';
import { QrCode, Heart } from 'lucide-react';
import {
  RECEIPT_STYLES,
  RECEIPT_ACCENTS,
  PERMANENT_WATERMARK,
  resolveReceiptTheme
} from '../utils/receiptModel';

export { RECEIPT_STYLES, RECEIPT_ACCENTS };

/**
 * Clean minimal mini receipt preview for Settings & Onboarding across all 8 styles.
 */
export const ReceiptStylePreview = ({ styleId = 'minimal', accentId = 'ocean', shop, lang = 'hi' }) => {
  const isHi = lang === 'hi';
  const theme = resolveReceiptTheme(styleId, accentId);
  const shopName = shop?.shopName || (isHi ? 'श्री राम किराना स्टोर' : 'Sharma General Store');
  const custName = isHi ? 'रमेश पटेल' : 'Ramesh Patel';
  const footer = shop?.billFooter || (isHi ? 'थैंक यू, फिर आना!' : 'Thanks for shopping!');

  return (
    <div className="rounded-[20px] p-2 overflow-hidden" style={{ background: theme.outerBg, fontFamily: theme.fontFamily }}>
      <div
        className="relative overflow-hidden rounded-[16px] p-3 space-y-2.5"
        style={{
          backgroundColor: theme.cardBg,
          border: `${theme.cardBorderWidth}px ${theme.isThermal ? 'dashed' : 'solid'} ${theme.cardBorder}`,
          color: theme.ink
        }}
      >
        {theme.topBar && (
          <div className="absolute top-0 left-0 right-0 h-[4px]" style={{ background: theme.topBar }} />
        )}

        <div className={`flex justify-between items-start gap-2 pb-1.5 ${theme.topBar ? 'pt-1' : ''}`} style={{ borderBottom: `1px solid ${theme.hairline}` }}>
          <div className="text-[10.5px] font-extrabold truncate">{shopName}</div>
          <div className="text-[8.5px]" style={{ color: theme.muted }}>#AK-1024</div>
        </div>

        <div className="text-center">
          <div className="text-[8px] font-extrabold uppercase tracking-wider" style={{ color: theme.accent }}>
            {isHi ? 'बाकी देना है' : 'Balance Due'}
          </div>
          <div className="text-[18px] font-black tabular-nums leading-tight">₹1,250</div>
          <div className="text-[8.5px]" style={{ color: theme.muted }}>{custName}</div>
        </div>

        <div className="text-[9px] tabular-nums" style={{ borderTop: `1px solid ${theme.hairline}`, borderBottom: `1px solid ${theme.hairline}` }}>
          <div className="py-1 flex justify-between" style={{ borderBottom: `1px solid ${theme.hairline}` }}>
            <span>{isHi ? 'गेहूँ (50kg)' : 'Wheat (50kg)'}</span>
            <span className="font-bold" style={{ color: theme.dueColor }}>+₹1,550</span>
          </div>
          <div className="py-1 flex justify-between">
            <span>{isHi ? 'UPI पेमेंट' : 'UPI Paid'}</span>
            <span className="font-bold" style={{ color: theme.paidColor }}>−₹300</span>
          </div>
        </div>

        <div className="flex flex-col items-center gap-0.5 pt-0.5">
          <div className="p-1.5 rounded-xl bg-white border border-slate-200">
            <QrCode className="w-10 h-10 text-slate-900" />
          </div>
          <span className="text-[7.5px] font-bold" style={{ color: theme.muted }}>
            {isHi ? 'बड़ा UPI QR कोड' : 'Big Scannable QR'}
          </span>
        </div>

        <div className="text-center text-[7.5px]" style={{ color: theme.muted }}>
          <div className="font-semibold" style={{ color: theme.ink }}>{footer}</div>
          <div className="inline-flex items-center gap-0.5 mt-0.5">
            <span>{PERMANENT_WATERMARK}</span>
            <Heart className="w-2 h-2 fill-current" style={{ color: theme.isMono ? '#09090b' : '#f43f5e' }} />
          </div>
        </div>
      </div>
    </div>
  );
};
