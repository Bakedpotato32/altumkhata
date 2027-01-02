import React from 'react';
import { Heart } from 'lucide-react';
import { formatCurrency } from '../utils/whatsapp';
import {
  RECEIPT_STYLES,
  RECEIPT_ACCENTS,
  PERMANENT_WATERMARK,
  resolveReceiptTheme
} from '../utils/receiptModel';

export { RECEIPT_STYLES, RECEIPT_ACCENTS };

/**
 * Compact live mini receipt preview for Settings & Onboarding.
 * Supports all 5 styles including the new Monochrome style.
 */
export const ReceiptStylePreview = ({ styleId = 'glass', accentId = 'ocean', shop, lang = 'hi' }) => {
  const isHi = lang === 'hi';
  const theme = resolveReceiptTheme(styleId, accentId);
  const shopName = shop?.shopName || (isHi ? 'श्री राम किराना स्टोर' : 'Sharma General Store');
  const custName = isHi ? 'रमेश पटेल' : 'Ramesh Patel';
  const footer = shop?.billFooter || (isHi ? 'थैंक यू, फिर आना!' : 'Thanks for shopping!');

  const sampleItems = [
    { name: isHi ? 'राशन / आटा' : 'Groceries', amt: 650, type: 'diya', bal: 1550 },
    { name: isHi ? 'UPI पेमेंट' : 'UPI Paid', amt: 300, type: 'liya', bal: 1250 }
  ];

  const outerBg = theme.isMono
    ? '#f4f4f5'
    : theme.isThermal
    ? '#efeadd'
    : `linear-gradient(150deg, ${theme.pageStops.join(', ')})`;

  return (
    <div
      className="rounded-[20px] p-2 shadow-md overflow-hidden"
      style={{ background: outerBg, fontFamily: theme.fontFamily }}
    >
      <div
        className={`${theme.isThermal ? 'rounded-md' : 'rounded-[15px]'} p-2.5 space-y-1.5`}
        style={{
          backgroundColor: theme.sheetBg,
          border: `1.5px ${theme.isThermal ? 'dashed' : 'solid'} ${theme.sheetBorder}`,
          color: theme.ink
        }}
      >
        {/* Header */}
        <div
          className={`${theme.isMono ? 'pb-1.5 px-0.5' : 'p-2 rounded-xl'} flex items-center justify-between gap-2`}
          style={
            theme.isMono
              ? { borderBottom: '1.5px solid #09090b', color: theme.headerInk }
              : {
                  background: `linear-gradient(135deg, ${theme.headerStops.join(', ')})`,
                  color: theme.headerInk,
                  border: theme.isThermal ? `1px dashed ${theme.headerBorder}` : 'none'
                }
          }
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className="w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black text-white shrink-0"
              style={{
                backgroundColor: theme.isMono
                  ? '#09090b'
                  : theme.isThermal
                  ? '#1c1917'
                  : 'rgba(255,255,255,0.22)'
              }}
            >
              {custName.charAt(0)}
            </span>
            <div className="min-w-0">
              <div className="font-black text-[10.5px] leading-tight truncate">{shopName}</div>
              <div className="text-[8.5px] truncate" style={{ color: theme.headerSub }}>
                {custName}
              </div>
            </div>
          </div>
          <span
            className="px-2 py-0.5 rounded-full text-[9.5px] font-black tabular-nums whitespace-nowrap shrink-0"
            style={{
              backgroundColor: theme.isMono
                ? '#09090b'
                : theme.isThermal
                ? '#1c1917'
                : theme.isRoyal
                ? 'rgba(255,255,255,0.12)'
                : 'rgba(255,255,255,0.22)',
              color: theme.isRoyal ? theme.badgeText : '#ffffff'
            }}
          >
            {formatCurrency(1250)}
          </span>
        </div>

        {/* 3 Number Summary Pills */}
        <div className="grid grid-cols-3 gap-1 text-center tabular-nums text-[8.5px] font-black">
          <div
            className="rounded-lg py-1 px-1 whitespace-nowrap"
            style={{
              backgroundColor: theme.gaveBg,
              border: `1px ${theme.isThermal ? 'dashed' : 'solid'} ${theme.gaveBorder}`,
              color: theme.gaveText
            }}
          >
            ↑ ₹1,550
          </div>
          <div
            className="rounded-lg py-1 px-1 whitespace-nowrap"
            style={{
              backgroundColor: theme.paidBg,
              border: `1px ${theme.isThermal ? 'dashed' : 'solid'} ${theme.paidBorder}`,
              color: theme.paidText
            }}
          >
            ↓ ₹300
          </div>
          <div
            className="rounded-lg py-1 px-1 whitespace-nowrap"
            style={{
              backgroundColor: theme.dueBg,
              border: `1px solid ${theme.dueBorder}`,
              color: theme.dueText
            }}
          >
            = ₹1,250
          </div>
        </div>

        {/* Sample Rows */}
        <div className="space-y-1">
          {sampleItems.map((it, i) => {
            const isDiya = it.type === 'diya';
            return (
              <div
                key={i}
                className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-xl text-[9px] tabular-nums"
                style={{
                  backgroundColor: isDiya ? theme.rowGaveBg : theme.rowPaidBg,
                  border: `1px ${theme.isThermal ? 'dashed' : 'solid'} ${
                    isDiya ? theme.rowGaveBorder : theme.rowPaidBorder
                  }`
                }}
              >
                <span className="font-bold truncate">
                  {isDiya ? '↑ ' : '↓ '}
                  {it.name}
                </span>
                <span
                  className="px-1.5 py-0.5 rounded-full font-black whitespace-nowrap shrink-0 text-[8.5px]"
                  style={{
                    backgroundColor: isDiya ? theme.gaveSolid : theme.paidSolid,
                    color: isDiya ? theme.gaveSolidInk : theme.paidSolidInk,
                    border: theme.isMono ? '1px solid #09090b' : 'none'
                  }}
                >
                  {isDiya ? '+' : '−'}
                  {formatCurrency(it.amt)}
                </span>
              </div>
            );
          })}
        </div>

        {/* Footer & Permanent Watermark */}
        <div
          className="text-center pt-1"
          style={{ borderTop: `1px dashed ${theme.divider}` }}
        >
          <div className="text-[8.5px] font-semibold" style={{ color: theme.inkSecondary }}>
            {footer}
          </div>
          <div
            className="inline-flex items-center gap-0.5 text-[7.5px] font-extrabold mt-0.5"
            style={{ color: theme.watermarkColor }}
          >
            <span>{PERMANENT_WATERMARK}</span>
            <Heart
              className="w-2 h-2 fill-current"
              style={{ color: theme.isMono ? '#09090b' : theme.isThermal ? '#57534e' : '#f43f5e' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
