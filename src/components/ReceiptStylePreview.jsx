import React from 'react';
import { formatCurrency } from '../utils/whatsapp';

export const RECEIPT_STYLES = [
  {
    id: 'glass',
    labelHi: 'लिक्विड ग्लास',
    labelEn: 'Liquid Glass',
    descHi: 'साफ़, मॉडर्न और सॉफ्ट ग्रेडिएंट लुक',
    descEn: 'Modern translucent card look'
  },
  {
    id: 'classic',
    labelHi: 'क्लासिक बिल',
    labelEn: 'Classic Invoice',
    descHi: 'प्रोफेशनल ब्लू टेबल बिल',
    descEn: 'Crisp blue business table'
  },
  {
    id: 'thermal',
    labelHi: 'थर्मल पर्ची',
    labelEn: 'Thermal Slip',
    descHi: 'दुकान की 58mm प्रिंट पर्ची जैसा',
    descEn: 'Compact shop receipt tape'
  },
  {
    id: 'royal',
    labelHi: 'रॉयल इंडिगो',
    labelEn: 'Royal Indigo',
    descHi: 'डार्क हेडर और बोल्ड टोटल कार्ड',
    descEn: 'Bold deep-indigo header'
  }
];

/**
 * Interactive mini receipt preview matching our app UI.
 * Watermark "AltumKhata • Made by Karan with love 💕" is ALWAYS permanently shown.
 */
export const ReceiptStylePreview = ({ styleId = 'glass', shop, lang = 'hi' }) => {
  const isHi = lang === 'hi';
  const shopName = shop?.shopName || (isHi ? 'श्री राम किराना स्टोर' : 'Sharma General Store');
  const custName = isHi ? 'रमेश पटेल' : 'Ramesh Patel';
  const footer = shop?.billFooter || (isHi ? 'धन्यवाद, फिर पधारें!' : 'Thank you for shopping!');

  const sampleItems = [
    { name: isHi ? 'राशन / आटा' : 'Groceries', amt: 650, type: 'diya' },
    { name: isHi ? 'UPI जमा' : 'UPI Paid', amt: 300, type: 'liya' }
  ];

  if (styleId === 'thermal') {
    return (
      <div className="rounded-2xl bg-amber-50/95 text-slate-900 p-3.5 font-mono text-[10px] border border-dashed border-slate-400 shadow-inner">
        <div className="text-center border-b border-dashed border-slate-400 pb-2 mb-2">
          <div className="font-black text-xs tracking-wide uppercase">{shopName}</div>
          <div className="text-[9px] text-slate-600">{shop?.phone || '9876543210'}</div>
        </div>
        <div className="flex justify-between mb-1.5 text-[9px]">
          <span>{custName}</span>
          <span>{new Date().toLocaleDateString(isHi ? 'hi-IN' : 'en-IN')}</span>
        </div>
        <div className="border-y border-dashed border-slate-400 py-1.5 space-y-1">
          {sampleItems.map((it, i) => (
            <div key={i} className="flex justify-between tabular-nums">
              <span>{it.name}</span>
              <span className="font-bold">{it.type === 'diya' ? '-' : '+'}{formatCurrency(it.amt)}</span>
            </div>
          ))}
        </div>
        <div className="flex justify-between font-black text-xs pt-2 tabular-nums">
          <span>{isHi ? 'बाकी टोटल' : 'TOTAL DUE'}</span>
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
        <div className="p-3 space-y-1 text-[10px]">
          {sampleItems.map((it, i) => (
            <div key={i} className="flex justify-between py-0.5 border-b border-slate-100 last:border-0 tabular-nums">
              <span className="font-semibold text-slate-700">{it.name}</span>
              <span className={`font-black ${it.type === 'diya' ? 'text-rose-600' : 'text-emerald-600'}`}>
                {it.type === 'diya' ? '-' : '+'} {formatCurrency(it.amt)}
              </span>
            </div>
          ))}
          <div className="pt-2 text-center border-t border-slate-100">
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
          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[9px] font-black">
            {formatCurrency(1250)}
          </span>
        </div>
        <div className="space-y-1 text-[10px]">
          {sampleItems.map((it, i) => (
            <div key={i} className="flex justify-between px-1.5 py-1 bg-slate-50 rounded tabular-nums">
              <span className="font-semibold">{it.name}</span>
              <span className={`font-extrabold ${it.type === 'diya' ? 'text-rose-600' : 'text-emerald-600'}`}>
                {it.type === 'diya' ? '-' : '+'} {formatCurrency(it.amt)}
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

  // Default: Liquid Glass
  return (
    <div className="rounded-2xl overflow-hidden lg-elevated border border-white/70">
      <div className="bg-gradient-to-br from-blue-600/90 via-indigo-600/90 to-violet-600/90 text-white p-3 glass-sheen flex items-center justify-between">
        <div>
          <div className="font-black text-xs">{shopName}</div>
          <div className="text-[9px] text-blue-100">{custName}</div>
        </div>
        <div className="px-2.5 py-1 rounded-xl bg-white/20 backdrop-blur-md text-xs font-black tabular-nums border border-white/25">
          {formatCurrency(1250)}
        </div>
      </div>
      <div className="p-3 space-y-1.5 text-[10px]">
        {sampleItems.map((it, i) => (
          <div key={i} className="flex justify-between px-2 py-1 rounded-xl lg-input tabular-nums">
            <span className="font-bold text-ink">{it.name}</span>
            <span className={`font-black ${it.type === 'diya' ? 'text-rose-600' : 'text-emerald-600'}`}>
              {it.type === 'diya' ? '-' : '+'} {formatCurrency(it.amt)}
            </span>
          </div>
        ))}
        <div className="text-center pt-1.5 border-t border-glass">
          <div className="text-[9px] text-ink-muted">{footer}</div>
          <div className="text-[8px] font-extrabold text-blue-600 mt-0.5">
            AltumKhata • Made by Karan with love 💕
          </div>
        </div>
      </div>
    </div>
  );
};
