import React from 'react';
import { formatCurrency } from '../utils/whatsapp';

export const RECEIPT_STYLES = [
  {
    id: 'glass',
    labelHi: 'लिक्विड ग्लास',
    labelEn: 'Liquid Glass',
    descHi: 'कलरफुल पिल्स + आसान नंबर लुक',
    descEn: 'Colorful pills & simple numbers'
  },
  {
    id: 'classic',
    labelHi: 'क्लासिक बिल',
    labelEn: 'Classic Invoice',
    descHi: 'साफ़ ब्लू बिज़नेस टेबल',
    descEn: 'Crisp blue business table'
  },
  {
    id: 'thermal',
    labelHi: 'थर्मल पर्ची',
    labelEn: 'Thermal Slip',
    descHi: 'दुकान की प्रिंट पर्ची जैसा',
    descEn: 'Compact shop receipt tape'
  },
  {
    id: 'royal',
    labelHi: 'रॉयल इंडिगो',
    labelEn: 'Royal Indigo',
    descHi: 'डार्क हेडर और बोल्ड टोटल',
    descEn: 'Bold deep-indigo header'
  }
];

/**
 * Colorful, number-first mini receipt preview.
 * Watermark "AltumKhata • Made by Karan with love 💕" is ALWAYS permanently shown.
 */
export const ReceiptStylePreview = ({ styleId = 'glass', shop, lang = 'hi' }) => {
  const isHi = lang === 'hi';
  const shopName = shop?.shopName || (isHi ? 'श्री राम किराना स्टोर' : 'Sharma General Store');
  const custName = isHi ? 'रमेश पटेल' : 'Ramesh Patel';
  const footer = shop?.billFooter || (isHi ? 'थैंक यू, फिर आना!' : 'Thanks for shopping!');

  const sampleItems = [
    { name: isHi ? 'राशन / आटा' : 'Groceries', amt: 650, type: 'diya', bal: 1550 },
    { name: isHi ? 'UPI पेमेंट' : 'UPI Paid', amt: 300, type: 'liya', bal: 1250 }
  ];

  if (styleId === 'thermal') {
    return (
      <div className="rounded-2xl bg-amber-50/95 text-slate-900 p-3.5 font-mono text-[10px] border border-dashed border-slate-400 shadow-inner">
        <div className="text-center border-b border-dashed border-slate-400 pb-2 mb-2">
          <div className="font-black text-xs tracking-wide uppercase">{shopName}</div>
          <div className="text-[9px] text-slate-600">{shop?.phone || '9876543210'}</div>
        </div>
        <div className="flex justify-between mb-1.5 text-[9px] font-bold">
          <span>↑ {formatCurrency(1550)}</span>
          <span>↓ {formatCurrency(300)}</span>
        </div>
        <div className="border-y border-dashed border-slate-400 py-1.5 space-y-1">
          {sampleItems.map((it, i) => (
            <div key={i} className="flex justify-between tabular-nums">
              <span>{it.type === 'diya' ? '↑ ' : '↓ '}{it.name}</span>
              <span className="font-bold">
                {it.type === 'diya' ? '+' : '−'}{formatCurrency(it.amt)} → {formatCurrency(it.bal)}
              </span>
            </div>
          ))}
        </div>
        <div className="flex justify-between font-black text-xs pt-2 tabular-nums">
          <span>{isHi ? '= बाकी' : '= DUE'}</span>
          <span>{formatCurrency(1250)}</span>
        </div>
        <div className="text-center text-[8px] text-slate-600 border-t border-dashed border-slate-400 mt-2 pt-1.5">
          <div>{footer}</div>
          <div className="font-bold mt-0.5 text-slate-800">AltumKhata • Made by Karan with love 💕</div>
        </div>
      </div>
    );
  }

  if (styleId === 'royal') {
    return (
      <div className="rounded-2xl overflow-hidden bg-white text-slate-900 border border-indigo-200/70 shadow-md">
        <div className="bg-gradient-to-r from-slate-900 via-indigo-900 to-violet-900 text-white p-3 flex items-center justify-between">
          <div className="min-w-0">
            <div className="font-black text-xs truncate">{shopName}</div>
            <div className="text-[9px] text-indigo-200">{custName}</div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[8px] uppercase text-indigo-300 font-bold">{isHi ? 'बाकी' : 'DUE'}</div>
            <div className="font-black text-sm text-amber-300 tabular-nums">{formatCurrency(1250)}</div>
          </div>
        </div>
        <div className="p-2.5 space-y-1.5 text-[10px]">
          <div className="flex items-center justify-center gap-1 text-[9px] font-black tabular-nums bg-indigo-50 rounded-full py-1 px-2">
            <span className="text-rose-600">₹1,550</span>
            <span className="text-slate-500">−</span>
            <span className="text-emerald-600">₹300</span>
            <span className="text-slate-500">=</span>
            <span className="text-indigo-700">₹1,250</span>
          </div>
          {sampleItems.map((it, i) => (
            <div key={i} className="flex justify-between py-1 px-2 rounded-full bg-slate-50 tabular-nums">
              <span className="font-bold text-slate-700">{it.type === 'diya' ? '↑ ' : '↓ '}{it.name}</span>
              <span className={`font-black ${it.type === 'diya' ? 'text-rose-600' : 'text-emerald-600'}`}>
                {it.type === 'diya' ? '+' : '−'}{formatCurrency(it.amt)}
              </span>
            </div>
          ))}
          <div className="pt-1.5 text-center border-t border-slate-100">
            <div className="text-[9px] text-slate-500">{footer}</div>
            <div className="text-[8px] font-bold text-indigo-600 mt-0.5">AltumKhata • Made by Karan with love 💕</div>
          </div>
        </div>
      </div>
    );
  }

  if (styleId === 'classic') {
    return (
      <div className="rounded-2xl bg-white text-slate-900 p-3 border-2 border-blue-600/80 shadow-sm">
        <div className="flex items-center justify-between border-b-2 border-blue-600 pb-2 mb-2">
          <div>
            <div className="font-black text-xs text-blue-900">{shopName}</div>
            <div className="text-[9px] text-slate-500">{custName}</div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-[10px] font-black tabular-nums">
            {formatCurrency(1250)}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1 mb-2 text-center text-[8.5px] font-black tabular-nums">
          <div className="rounded-full bg-rose-50 text-rose-600 py-1">↑ ₹1,550</div>
          <div className="rounded-full bg-emerald-50 text-emerald-600 py-1">↓ ₹300</div>
          <div className="rounded-full bg-blue-50 text-blue-700 py-1">= ₹1,250</div>
        </div>
        <div className="space-y-1 text-[10px]">
          {sampleItems.map((it, i) => (
            <div key={i} className="flex justify-between px-2 py-1 bg-slate-50 rounded-full tabular-nums">
              <span className="font-bold">{it.name}</span>
              <span className={`font-extrabold ${it.type === 'diya' ? 'text-rose-600' : 'text-emerald-600'}`}>
                {it.type === 'diya' ? '↑ +' : '↓ −'}{formatCurrency(it.amt)}
              </span>
            </div>
          ))}
        </div>
        <div className="text-center border-t border-dashed border-slate-300 mt-2 pt-1.5">
          <div className="text-[9px] text-slate-500">{footer}</div>
          <div className="text-[8px] font-bold text-slate-700 mt-0.5">AltumKhata • Made by Karan with love 💕</div>
        </div>
      </div>
    );
  }

  // Default: Colorful Liquid Glass Pill Receipt Preview
  return (
    <div
      className="rounded-[22px] overflow-hidden p-3 space-y-2 border border-white/40 shadow-lg"
      style={{
        background:
          'linear-gradient(145deg, rgba(14,165,233,0.18) 0%, rgba(99,102,241,0.18) 52%, rgba(244,63,94,0.16) 100%)'
      }}
    >
      {/* Header */}
      <div className="lg-pill-brand rounded-[16px] text-white p-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-extrabold text-xs truncate">{shopName}</div>
          <div className="text-[9px] text-white/85 truncate">{custName}</div>
        </div>
        <div className="px-2.5 py-1 rounded-full bg-white/22 text-xs font-black tabular-nums shrink-0">
          {formatCurrency(1250)}
        </div>
      </div>

      {/* 3 Colorful Dumb-Proof Number Pills */}
      <div className="grid grid-cols-3 gap-1.5 text-center tabular-nums">
        <div className="rounded-full py-1 px-1.5 bg-rose-500/18 border border-rose-500/28 text-rose-700 dark:text-rose-200">
          <div className="text-[7.5px] font-bold">↑ {isHi ? 'दिया' : 'GAVE'}</div>
          <div className="text-[10px] font-black">₹1,550</div>
        </div>
        <div className="rounded-full py-1 px-1.5 bg-emerald-500/18 border border-emerald-500/28 text-emerald-700 dark:text-emerald-200">
          <div className="text-[7.5px] font-bold">↓ {isHi ? 'मिला' : 'PAID'}</div>
          <div className="text-[10px] font-black">₹300</div>
        </div>
        <div className="rounded-full py-1 px-1.5 bg-blue-600/20 border border-blue-500/30 text-blue-800 dark:text-sky-200">
          <div className="text-[7.5px] font-bold">= {isHi ? 'बाकी' : 'DUE'}</div>
          <div className="text-[10px] font-black">₹1,250</div>
        </div>
      </div>

      {/* Colorful Pill Rows */}
      <div className="space-y-1">
        {sampleItems.map((it, i) => (
          <div
            key={i}
            className={`flex items-center justify-between px-2 py-1 rounded-full tabular-nums border text-[9.5px] ${
              it.type === 'diya'
                ? 'bg-rose-500/12 border-rose-500/22'
                : 'bg-emerald-500/12 border-emerald-500/22'
            }`}
          >
            <span className="font-bold text-ink truncate">
              {it.type === 'diya' ? '↑ ' : '↓ '}{it.name}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <span className={`font-black ${it.type === 'diya' ? 'text-rose-600 dark:text-rose-300' : 'text-emerald-600 dark:text-emerald-300'}`}>
                {it.type === 'diya' ? '+' : '−'}{formatCurrency(it.amt)}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-white/55 dark:bg-white/14 text-ink font-black text-[8.5px]">
                → {formatCurrency(it.bal)}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="text-center pt-1">
        <div className="text-[8.5px] text-ink-muted">{footer}</div>
        <div className="text-[8px] font-extrabold text-blue-700 dark:text-sky-300 mt-0.5">
          AltumKhata • Made by Karan with love 💕
        </div>
      </div>
    </div>
  );
};
