import React, { useEffect, useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  MessageCircle,
  FileText,
  Image as ImageIcon,
  Copy,
  QrCode,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import QRCode from 'qrcode';
import { GlassSheet } from './GlassSheet';
import { GlassDialog } from './GlassDialog';
import { GlassToggle } from './GlassToggle';
import { useToast } from './GlassToast';
import { RECEIPT_STYLES } from './ReceiptStylePreview';
import {
  formatCurrency,
  getUpiUri,
  sendDirectWhatsAppInvoice,
  buildItemizedWhatsAppBill
} from '../utils/whatsapp';
import {
  exportReceiptImageAttachment,
  exportReceiptPdf,
  isUserCancelError
} from '../utils/receiptGenerator';
import { triggerHaptic } from '../utils/haptics';
import { useLanguage } from '../context/LanguageContext';

const copyTextSafely = async (text) => {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  if (!ok) throw new Error('Copy unsupported');
};

/**
 * Permanent AltumKhata watermark — always included on every receipt style.
 */
const PERMANENT_WATERMARK = 'AltumKhata • Made by Karan with love 💕';

export const ReceiptModal = ({ isOpen, onClose, customer, shop, transactions = [] }) => {
  const { lang, t, formatDate } = useLanguage();
  const { showToast } = useToast();
  const isHi = lang === 'hi';

  const [styleId, setStyleId] = useState(shop?.receiptStyle || 'glass');
  const [periodLimit, setPeriodLimit] = useState(15); // 5 | 15 | 0 (all)
  const [showQr, setShowQr] = useState(true);
  const [showRunningBal, setShowRunningBal] = useState(true);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');
  const [showBigQr, setShowBigQr] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setStyleId(shop?.receiptStyle || 'glass');
      setIsExporting(false);
    } else {
      setShowBigQr(false);
    }
  }, [isOpen, shop?.receiptStyle]);

  const hasUpi = Boolean(shop?.upiId && shop.upiId.trim());

  const upiLink = useMemo(() => {
    if (!customer || !hasUpi) return '';
    return getUpiUri({
      upiId: shop.upiId,
      shopName: shop.shopName,
      amount: Math.max(0, customer.balance || 0)
    });
  }, [customer, shop, hasUpi]);

  useEffect(() => {
    if (!customer || !isOpen || !hasUpi || !showQr) {
      setQrCodeDataUrl('');
      return;
    }
    QRCode.toDataURL(upiLink, { width: 420, margin: 2 })
      .then((url) => setQrCodeDataUrl(url))
      .catch(() => setQrCodeDataUrl(''));
  }, [customer, isOpen, hasUpi, showQr, upiLink]);

  const customerTxs = useMemo(() => {
    if (!customer) return [];
    const chronological = transactions
      .filter((tx) => tx.customerId === customer.id)
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    let running = Number(customer.openingBalance) || 0;
    const withBal = chronological.map((tx) => {
      running += tx.type === 'diya' ? Number(tx.amount) || 0 : -(Number(tx.amount) || 0);
      return { ...tx, runningBalance: running };
    });

    const newestFirst = withBal.reverse();
    return periodLimit > 0 ? newestFirst.slice(0, periodLimit) : newestFirst;
  }, [customer, transactions, periodLimit]);

  // Exact customer totals so the visual equation (Gave − Paid = Due) is ALWAYS mathematically accurate
  const totals = useMemo(() => {
    if (!customer) return { given: 0, paid: 0, due: 0 };
    const opening = Number(customer.openingBalance) || 0;
    const txGiven = transactions
      .filter((tx) => tx.customerId === customer.id && tx.type === 'diya')
      .reduce((s, tx) => s + (Number(tx.amount) || 0), 0);
    const txPaid = transactions
      .filter((tx) => tx.customerId === customer.id && tx.type === 'liya')
      .reduce((s, tx) => s + (Number(tx.amount) || 0), 0);
    const given = txGiven + (opening > 0 ? opening : 0);
    const paid = txPaid + (opening < 0 ? Math.abs(opening) : 0);
    return { given, paid, due: given - paid };
  }, [customer, transactions]);

  const isCleared = totals.due === 0;
  const isAdvance = totals.due < 0;
  const footerNote = shop?.billFooter || (isHi ? 'थैंक यू, फिर आना!' : 'Thank you for shopping with us!');

  const handleCopy = async (text, label) => {
    try {
      await copyTextSafely(text);
      triggerHaptic('success');
      showToast({ message: label, type: 'success' });
    } catch {
      showToast({ message: isHi ? 'कॉपी नहीं हो पाया' : 'Could not copy', type: 'error' });
    }
  };

  const handleDirectInvoice = () => {
    triggerHaptic('success');
    sendDirectWhatsAppInvoice({ customer, shop, transactions, lang });
  };

  const handleSharePhoto = async () => {
    setIsExporting(true);
    triggerHaptic('heavy');
    try {
      await exportReceiptImageAttachment({
        canvasElementId: 'virtual-receipt-canvas',
        filename: `${customer.name}_Khata_Slip.png`,
        customer,
        shop,
        transactions,
        lang
      });
    } catch (err) {
      if (!isUserCancelError(err)) {
        setErrorMessage((isHi ? 'फ़ोटो बिल शेयर में प्रॉब्लम: ' : 'Image share failed: ') + (err?.message || ''));
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPdf = async () => {
    setIsExporting(true);
    triggerHaptic('selection');
    try {
      await exportReceiptPdf({
        canvasElementId: 'virtual-receipt-canvas',
        filename: `${customer.name}_Khata_Bill.pdf`,
        customer,
        shop,
        lang
      });
    } catch (err) {
      if (!isUserCancelError(err)) {
        setErrorMessage((isHi ? 'PDF बनाने में प्रॉब्लम: ' : 'PDF failed: ') + (err?.message || ''));
      }
    } finally {
      setIsExporting(false);
    }
  };

  // Rich colorful palette for the 800px high-res PNG/PDF export canvas
  const exportTheme = {
    glass: {
      pageBg: 'linear-gradient(155deg, #dbeafe 0%, #e0e7ff 38%, #fae8ff 72%, #d1fae5 100%)',
      headerBg: 'linear-gradient(135deg, #1d4ed8 0%, #4f46e5 52%, #9333ea 100%)',
      headerText: '#ffffff',
      headerSub: '#e0e7ff',
      border: 'rgba(255,255,255,0.6)',
      accent: '#2563eb',
      cardBg: 'rgba(255,255,255,0.72)',
      font: 'Plus Jakarta Sans, Noto Sans Devanagari, sans-serif',
      dashed: false
    },
    classic: {
      pageBg: '#f8fafc',
      headerBg: '#ffffff',
      headerText: '#1e3a8a',
      headerSub: '#475569',
      border: '#2563eb',
      accent: '#2563eb',
      cardBg: '#ffffff',
      font: 'Plus Jakarta Sans, Noto Sans Devanagari, sans-serif',
      dashed: false
    },
    thermal: {
      pageBg: '#fffbeb',
      headerBg: '#fef3c7',
      headerText: '#0f172a',
      headerSub: '#475569',
      border: '#94a3b8',
      accent: '#0f172a',
      cardBg: '#fffef7',
      font: 'monospace',
      dashed: true
    },
    royal: {
      pageBg: 'linear-gradient(160deg, #eef2ff 0%, #f5f3ff 60%, #e0f2fe 100%)',
      headerBg: 'linear-gradient(135deg, #0f172a 0%, #312e81 55%, #6d28d9 100%)',
      headerText: '#ffffff',
      headerSub: '#c7d2fe',
      border: '#c7d2fe',
      accent: '#4f46e5',
      cardBg: 'rgba(255,255,255,0.88)',
      font: 'Plus Jakarta Sans, Noto Sans Devanagari, sans-serif',
      dashed: false
    }
  }[styleId] || {};

  return (
    <>
      <GlassSheet
        isOpen={isOpen && Boolean(customer)}
        onClose={onClose}
        maxWidth="max-w-lg"
        zIndex={9994}
        height="h-[92dvh]"
        maxHeight="max-h-[92dvh]"
      >
        {customer && (
          <div className="flex flex-col flex-1 min-h-0">
            {/* Sheet Header */}
            <div className="px-4 py-3 border-b border-glass flex items-center justify-between shrink-0">
              <div className="min-w-0">
                <h3 className="font-extrabold text-ink text-base truncate">{t.billTitle}</h3>
                <p className="text-[11px] text-ink-muted truncate">
                  {customer.name} {customer.nickname ? `(${customer.nickname})` : ''} • {customer.phone || t.noPhone}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink-secondary shrink-0 press-btn"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 space-y-3 overflow-y-auto no-scrollbar flex-1 min-h-0">
              {/* Style Picker Chips */}
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {RECEIPT_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setStyleId(st.id);
                    }}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap press-btn ${
                      styleId === st.id
                        ? 'lg-pill-brand text-white'
                        : 'lg-pill text-ink-secondary'
                    }`}
                  >
                    {isHi ? st.labelHi : st.labelEn}
                  </button>
                ))}
              </div>

              {/* LIVE COLORFUL DUMB-PROOF RECEIPT PREVIEW */}
              <div
                className={`rounded-[26px] overflow-hidden border shadow-lg ${
                  styleId === 'thermal'
                    ? 'bg-amber-50 text-slate-900 font-mono border-dashed border-slate-400 p-3 space-y-2.5'
                    : styleId === 'classic'
                    ? 'bg-white text-slate-900 border-blue-600/80 p-3 space-y-2.5'
                    : styleId === 'royal'
                    ? 'text-slate-900 border-indigo-200 p-3 space-y-2.5'
                    : 'border-white/45 p-3 space-y-2.5'
                }`}
                style={
                  styleId === 'glass'
                    ? {
                        background:
                          'linear-gradient(155deg, rgba(14,165,233,0.22) 0%, rgba(99,102,241,0.20) 38%, rgba(236,72,153,0.18) 72%, rgba(16,185,129,0.20) 100%)'
                      }
                    : styleId === 'royal'
                    ? {
                        background:
                          'linear-gradient(160deg, #eef2ff 0%, #f5f3ff 60%, #e0f2fe 100%)'
                      }
                    : undefined
                }
              >
                {/* Header Pill */}
                <div
                  className={`rounded-[20px] p-3.5 flex items-center justify-between gap-2.5 ${
                    styleId === 'glass'
                      ? 'lg-pill-brand text-white glass-sheen'
                      : styleId === 'royal'
                      ? 'bg-gradient-to-r from-slate-900 via-indigo-900 to-violet-900 text-white'
                      : styleId === 'thermal'
                      ? 'bg-amber-100/80 border border-dashed border-slate-400 text-slate-900'
                      : 'bg-blue-50 border-2 border-blue-600 text-blue-950'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-extrabold text-[15px] leading-tight truncate">
                      {shop?.shopName || (isHi ? 'मेरी दुकान' : 'My Shop')}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap text-[10px] opacity-90">
                      <span className="px-2 py-0.5 rounded-full bg-black/15 font-bold truncate">
                        {customer.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-black/12 font-semibold tabular-nums">
                        {new Date().toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', {
                          day: '2-digit',
                          month: 'short'
                        })}
                      </span>
                    </div>
                  </div>
                  <div
                    className={`px-3 py-1.5 rounded-[16px] text-right shrink-0 tabular-nums ${
                      isCleared || isAdvance
                        ? 'bg-emerald-500/90 text-white'
                        : styleId === 'classic' || styleId === 'thermal'
                        ? 'bg-rose-600 text-white'
                        : 'bg-white/22 text-white border border-white/24'
                    }`}
                  >
                    <div className="text-[8.5px] font-bold uppercase opacity-90">
                      {isAdvance
                        ? (isHi ? '+ एडवांस' : '+ ADVANCE')
                        : isCleared
                        ? (isHi ? '✓ क्लियर' : '✓ CLEAR')
                        : (isHi ? '= बाकी' : '= DUE')}
                    </div>
                    <div className="text-xl font-black leading-tight">
                      {formatCurrency(Math.abs(totals.due))}
                    </div>
                  </div>
                </div>

                {/* 3 JUMBO COLOR-CODED NUMBER SUMMARY PILLS (Readable even without reading words!) */}
                <div className="grid grid-cols-3 gap-2 tabular-nums">
                  <div className="rounded-[18px] py-2 px-1.5 text-center bg-rose-500/16 border border-rose-500/30">
                    <div className="inline-flex items-center justify-center gap-0.5 text-[9.5px] font-extrabold text-rose-700 dark:text-rose-200">
                      <ArrowUp className="w-3 h-3 stroke-[3]" />
                      <span>{isHi ? 'दिया' : 'GAVE'}</span>
                    </div>
                    <div className="text-[14px] font-black text-rose-700 dark:text-rose-200 mt-0.5 leading-tight">
                      {formatCurrency(totals.given)}
                    </div>
                  </div>

                  <div className="rounded-[18px] py-2 px-1.5 text-center bg-emerald-500/16 border border-emerald-500/30">
                    <div className="inline-flex items-center justify-center gap-0.5 text-[9.5px] font-extrabold text-emerald-700 dark:text-emerald-200">
                      <ArrowDown className="w-3 h-3 stroke-[3]" />
                      <span>{isHi ? 'मिला' : 'PAID'}</span>
                    </div>
                    <div className="text-[14px] font-black text-emerald-700 dark:text-emerald-200 mt-0.5 leading-tight">
                      {formatCurrency(totals.paid)}
                    </div>
                  </div>

                  <div
                    className={`rounded-[18px] py-2 px-1.5 text-center border ${
                      isCleared || isAdvance
                        ? 'bg-emerald-600 text-white border-emerald-400/40'
                        : 'bg-blue-600/20 border-blue-500/35 text-blue-900 dark:text-sky-200'
                    }`}
                  >
                    <div className="inline-flex items-center justify-center gap-0.5 text-[9.5px] font-extrabold">
                      {isCleared ? (
                        <CheckCircle2 className="w-3 h-3 stroke-[2.8]" />
                      ) : (
                        <span>{isAdvance ? '+' : '='}</span>
                      )}
                      <span>
                        {isAdvance
                          ? (isHi ? 'एडवांस' : 'ADV')
                          : isCleared
                          ? (isHi ? 'क्लियर' : 'DONE')
                          : (isHi ? 'बाकी' : 'DUE')}
                      </span>
                    </div>
                    <div className="text-[14px] font-black mt-0.5 leading-tight">
                      {formatCurrency(Math.abs(totals.due))}
                    </div>
                  </div>
                </div>

                {/* DUMB-PROOF VISUAL EQUATION BAR: ₹GAVE − ₹PAID = ₹DUE */}
                <div className="flex items-center justify-center gap-1.5 flex-wrap py-2 px-2.5 rounded-full bg-white/55 dark:bg-white/10 border border-white/40 dark:border-white/15 tabular-nums text-[12px] font-black">
                  <span className="px-2 py-0.5 rounded-full bg-rose-500/18 text-rose-700 dark:text-rose-200">
                    {formatCurrency(totals.given)}
                  </span>
                  <span className="w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center text-xs font-black">
                    −
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/18 text-emerald-700 dark:text-emerald-200">
                    {formatCurrency(totals.paid)}
                  </span>
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-black">
                    =
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full ${
                      isCleared || isAdvance
                        ? 'bg-emerald-600 text-white'
                        : 'bg-blue-600 text-white'
                    }`}
                  >
                    {isAdvance ? `+${formatCurrency(Math.abs(totals.due))}` : formatCurrency(Math.max(0, totals.due))}
                  </span>
                </div>

                {/* Color Legend (1-second glance: ↑ + = Udhaar up, ↓ − = Payment down) */}
                <div className="flex items-center justify-center gap-3 text-[9.5px] font-bold opacity-85">
                  <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-300">
                    <span className="w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center text-[9px]">↑</span>
                    <span>{isHi ? '+ बाकी बढ़ा' : '+ Due Up'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                    <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[9px]">↓</span>
                    <span>{isHi ? '− पेमेंट घटा' : '− Paid Down'}</span>
                  </span>
                </div>

                {/* Colorful Pill Entry Rows */}
                <div className="space-y-1.5">
                  {customerTxs.length === 0 ? (
                    <div className="text-center text-[11px] font-semibold opacity-70 py-4 rounded-[18px] bg-white/40 dark:bg-white/6">
                      {t.noTransactions}
                    </div>
                  ) : (
                    customerTxs.map((tx) => {
                      const isDiya = tx.type === 'diya';
                      return (
                        <div
                          key={tx.id}
                          className={`rounded-[18px] px-2.5 py-2 flex items-center justify-between gap-2 border ${
                            styleId === 'thermal'
                              ? 'bg-white/70 border-dashed border-slate-400'
                              : isDiya
                              ? 'bg-rose-500/12 border-rose-500/24 dark:bg-rose-500/16'
                              : 'bg-emerald-500/12 border-emerald-500/24 dark:bg-emerald-500/16'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-full text-white flex items-center justify-center shrink-0 ${
                                isDiya ? 'bg-rose-500' : 'bg-emerald-500'
                              }`}
                            >
                              {isDiya ? (
                                <ArrowUp className="w-4 h-4 stroke-[3]" />
                              ) : (
                                <ArrowDown className="w-4 h-4 stroke-[3]" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <div className="font-bold text-[11.5px] leading-tight truncate text-ink">
                                {tx.tag}
                              </div>
                              <div className="text-[9.5px] font-semibold text-ink-muted tabular-nums">
                                {formatDate(tx.date)}
                                {!isDiya && tx.paymentMode ? ` • ${tx.paymentMode.toUpperCase()}` : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                            <span
                              className={`px-2 py-1 rounded-full text-[11.5px] font-black text-white ${
                                isDiya ? 'bg-rose-500' : 'bg-emerald-600'
                              }`}
                            >
                              {isDiya ? '+' : '−'}{formatCurrency(tx.amount)}
                            </span>
                            {showRunningBal && (
                              <span className="inline-flex items-center gap-0.5 px-2 py-1 rounded-full bg-white/70 dark:bg-white/15 border border-slate-300/60 dark:border-white/15 text-[10.5px] font-black text-slate-900 dark:text-white">
                                <ArrowRight className="w-2.5 h-2.5 opacity-60" />
                                {formatCurrency(tx.runningBalance)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Big Scannable UPI QR Pill Card */}
                {hasUpi && showQr && qrCodeDataUrl && (
                  <div className="rounded-[22px] p-3.5 bg-white/80 dark:bg-white/10 border border-white/55 dark:border-white/16 flex flex-col items-center text-center gap-2">
                    <div className="px-3 py-1 rounded-full lg-pill-brand text-white text-[11px] font-black tabular-nums">
                      {isHi ? 'स्कैन करके Pay करो' : 'Scan & Pay'} • {formatCurrency(Math.max(0, totals.due))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setShowBigQr(true);
                      }}
                      className="p-2.5 rounded-2xl bg-white shadow-md border border-slate-200 press-btn"
                    >
                      <img
                        src={qrCodeDataUrl}
                        alt="UPI QR"
                        className="w-36 h-36 rounded-xl object-contain"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(shop.upiId, isHi ? 'UPI ID कॉपी हो गई!' : 'UPI ID copied!')
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/14 text-blue-700 dark:text-sky-300 text-[10px] font-bold"
                    >
                      <span>{shop.upiId}</span>
                      <Copy className="w-2.5 h-2.5" />
                    </button>
                  </div>
                )}

                {/* Permanent Watermark */}
                <div className="pt-1.5 text-center border-t border-dashed border-slate-400/40">
                  <div className="text-[10px] font-semibold opacity-80">{footerNote}</div>
                  <div className="text-[9px] font-extrabold opacity-85 mt-0.5">
                    {PERMANENT_WATERMARK}
                  </div>
                </div>
              </div>

              {/* Options */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[11px] font-bold text-ink-muted">
                    {isHi ? 'कितनी एंट्री दिखाएं' : 'Entries shown'}
                  </span>
                  <div className="flex gap-1.5">
                    {[
                      { val: 5, label: '5' },
                      { val: 15, label: '15' },
                      { val: 0, label: t.filterAll }
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => setPeriodLimit(opt.val)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          periodLimit === opt.val ? 'lg-pill-brand text-white' : 'lg-pill text-ink-secondary'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <GlassToggle
                  checked={showRunningBal}
                  onChange={setShowRunningBal}
                  label={isHi ? 'हर लाइन में टोटल बैलेंस दिखाओ' : 'Show running balance'}
                />

                {hasUpi ? (
                  <GlassToggle
                    icon={QrCode}
                    checked={showQr}
                    onChange={setShowQr}
                    label={isHi ? 'UPI QR कोड लगाओ' : 'Include UPI QR code'}
                  />
                ) : (
                  <p className="text-[10px] font-semibold text-ink-muted px-2">
                    {t.noUpiConfigured}
                  </p>
                )}
              </div>
            </div>

            {/* Action Hub */}
            <div className="p-3.5 lg-footer-glass space-y-2 shrink-0">
              <button
                type="button"
                onClick={handleDirectInvoice}
                className="w-full py-3 rounded-[18px] lg-pill-emerald text-white font-bold text-xs flex items-center justify-center gap-2 glass-sheen press-btn"
              >
                <MessageCircle className="w-4.5 h-4.5 fill-current" />
                <span>{t.billDirectWa}</span>
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleSharePhoto}
                  disabled={isExporting}
                  className="py-2.5 rounded-[16px] lg-pill text-teal-600 dark:text-teal-300 font-bold text-[11px] flex items-center justify-center gap-1 press-btn"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{isExporting ? '...' : isHi ? 'फ़ोटो' : 'Image'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={isExporting}
                  className="py-2.5 rounded-[16px] lg-pill text-indigo-600 dark:text-indigo-300 font-bold text-[11px] flex items-center justify-center gap-1 press-btn"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      buildItemizedWhatsAppBill({ customer, shop, transactions, lang }),
                      isHi ? 'बिल टेक्स्ट कॉपी हो गया!' : 'Bill copied!'
                    )
                  }
                  className="py-2.5 rounded-[16px] lg-pill text-ink-secondary font-bold text-[11px] flex items-center justify-center gap-1 press-btn"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{isHi ? 'कॉपी' : 'Copy'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </GlassSheet>

      {/* Offscreen 800px Colorful Liquid Glass & Dumb-Proof Number-First Export Canvas */}
      {isOpen && customer && createPortal(
        <div
          aria-hidden="true"
          style={{ position: 'fixed', left: '-10000px', top: 0, width: '800px', pointerEvents: 'none', zIndex: -999 }}
        >
          <div
            id="virtual-receipt-canvas"
            style={{
              width: '800px',
              background: exportTheme.pageBg,
              fontFamily: exportTheme.font,
              color: '#0f172a',
              padding: '28px',
              boxSizing: 'border-box'
            }}
          >
            {/* Header Banner Pill */}
            <div
              style={{
                background: exportTheme.headerBg,
                color: exportTheme.headerText,
                padding: '26px 32px',
                borderRadius: '28px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                border: exportTheme.dashed ? '2px dashed #94a3b8' : `2px solid ${exportTheme.border}`,
                marginBottom: '20px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                {shop?.logo && (
                  <img src={shop.logo} alt="" style={{ width: '64px', height: '64px', borderRadius: '18px', objectFit: 'cover' }} />
                )}
                <div>
                  <h1 style={{ fontSize: '28px', fontWeight: '900', margin: 0 }}>{shop?.shopName || 'AltumKhata Store'}</h1>
                  <p style={{ margin: '6px 0 0', fontSize: '14px', color: exportTheme.headerSub, fontWeight: '600' }}>
                    {customer.name} {customer.nickname ? `(${customer.nickname})` : ''} • {new Date().toLocaleDateString(isHi ? 'hi-IN' : 'en-IN')}
                  </p>
                  {(shop?.phone || shop?.address) && (
                    <p style={{ margin: '3px 0 0', fontSize: '12px', color: exportTheme.headerSub }}>
                      {shop?.phone || ''} {shop?.address ? `| ${shop.address}` : ''}
                    </p>
                  )}
                </div>
              </div>
              <div
                style={{
                  backgroundColor: isCleared || isAdvance ? '#10b981' : (styleId === 'classic' || styleId === 'thermal' ? '#e11d48' : 'rgba(255,255,255,0.22)'),
                  color: '#ffffff',
                  padding: '12px 22px',
                  borderRadius: '22px',
                  textAlign: 'right'
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: '800', opacity: 0.92 }}>
                  {isAdvance ? (isHi ? '+ एडवांस' : '+ ADVANCE') : isCleared ? (isHi ? '✓ क्लियर' : '✓ CLEAR') : (isHi ? '= बाकी' : '= TOTAL DUE')}
                </div>
                <div style={{ fontSize: '36px', fontWeight: '900', lineHeight: 1.1 }}>
                  {formatCurrency(Math.abs(totals.due))}
                </div>
              </div>
            </div>

            {/* 3 Jumbo Number-First Color Pills */}
            <div style={{ display: 'flex', gap: '14px', marginBottom: '16px' }}>
              <div style={{ flex: 1, backgroundColor: '#ffe4e6', border: '2px solid #fb7185', borderRadius: '24px', padding: '14px', textAlign: 'center' }}>
                <div style={{ fontSize: '14px', fontWeight: '800', color: '#be123c' }}>↑ {isHi ? 'दिया' : 'GAVE'}</div>
                <div style={{ fontSize: '26px', fontWeight: '900', color: '#9f1239', marginTop: '4px' }}>{formatCurrency(totals.given)}</div>
              </div>
              <div style={{ flex: 1, backgroundColor: '#d1fae5', border: '2px solid #34d399', borderRadius: '24px', padding: '14px', textAlign: 'center' }}>
                <div style={{ fontSize: '14px', fontWeight: '800', color: '#047857' }}>↓ {isHi ? 'मिला' : 'PAID'}</div>
                <div style={{ fontSize: '26px', fontWeight: '900', color: '#065f46', marginTop: '4px' }}>{formatCurrency(totals.paid)}</div>
              </div>
              <div
                style={{
                  flex: 1,
                  backgroundColor: isCleared || isAdvance ? '#059669' : '#2563eb',
                  border: '2px solid rgba(255,255,255,0.45)',
                  borderRadius: '24px',
                  padding: '14px',
                  textAlign: 'center',
                  color: '#ffffff'
                }}
              >
                <div style={{ fontSize: '14px', fontWeight: '800' }}>
                  {isAdvance ? '+ ' + (isHi ? 'एडवांस' : 'ADVANCE') : isCleared ? '✓ ' + (isHi ? 'क्लियर' : 'DONE') : '= ' + (isHi ? 'बाकी' : 'DUE')}
                </div>
                <div style={{ fontSize: '26px', fontWeight: '900', marginTop: '4px' }}>{formatCurrency(Math.abs(totals.due))}</div>
              </div>
            </div>

            {/* Dumb-Proof Visual Math Bar */}
            <div
              style={{
                backgroundColor: exportTheme.cardBg,
                borderRadius: '999px',
                padding: '12px 20px',
                marginBottom: '18px',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '12px',
                fontSize: '20px',
                fontWeight: '900',
                border: '1px solid rgba(255,255,255,0.75)'
              }}
            >
              <span style={{ backgroundColor: '#ffe4e6', color: '#be123c', padding: '4px 16px', borderRadius: '999px' }}>{formatCurrency(totals.given)}</span>
              <span style={{ backgroundColor: '#f43f5e', color: '#fff', width: '32px', height: '32px', borderRadius: '999px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>−</span>
              <span style={{ backgroundColor: '#d1fae5', color: '#047857', padding: '4px 16px', borderRadius: '999px' }}>{formatCurrency(totals.paid)}</span>
              <span style={{ backgroundColor: '#2563eb', color: '#fff', width: '32px', height: '32px', borderRadius: '999px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>=</span>
              <span style={{ backgroundColor: isCleared || isAdvance ? '#059669' : '#2563eb', color: '#fff', padding: '4px 18px', borderRadius: '999px' }}>
                {isAdvance ? `+${formatCurrency(Math.abs(totals.due))}` : formatCurrency(Math.max(0, totals.due))}
              </span>
            </div>

            {/* Colorful Pill Transaction Rows */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '22px' }}>
              {customerTxs.length === 0 ? (
                <div style={{ padding: '22px', textAlign: 'center', backgroundColor: exportTheme.cardBg, borderRadius: '20px', fontSize: '15px', fontWeight: '700', color: '#64748b' }}>
                  {t.noTransactions}
                </div>
              ) : (
                customerTxs.map((tx) => {
                  const isDiya = tx.type === 'diya';
                  return (
                    <div
                      key={tx.id}
                      style={{
                        backgroundColor: isDiya ? 'rgba(255, 228, 230, 0.85)' : 'rgba(209, 250, 229, 0.85)',
                        border: `1.5px solid ${isDiya ? '#fda4af' : '#6ee7b7'}`,
                        borderRadius: '22px',
                        padding: '12px 18px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '14px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '999px',
                            backgroundColor: isDiya ? '#e11d48' : '#059669',
                            color: '#ffffff',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '20px',
                            fontWeight: '900'
                          }}
                        >
                          {isDiya ? '↑' : '↓'}
                        </span>
                        <div>
                          <div style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a' }}>{tx.tag}</div>
                          <div style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>
                            {formatDate(tx.date)} {tx.note ? `• ${tx.note}` : ''}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span
                          style={{
                            backgroundColor: isDiya ? '#e11d48' : '#059669',
                            color: '#ffffff',
                            fontSize: '18px',
                            fontWeight: '900',
                            padding: '6px 14px',
                            borderRadius: '999px'
                          }}
                        >
                          {isDiya ? '+' : '−'}{formatCurrency(tx.amount)}
                        </span>
                        {showRunningBal && (
                          <span
                            style={{
                              backgroundColor: '#ffffff',
                              color: '#0f172a',
                              fontSize: '16px',
                              fontWeight: '900',
                              padding: '6px 14px',
                              borderRadius: '999px',
                              border: '1px solid #cbd5e1'
                            }}
                          >
                            → {formatCurrency(tx.runningBalance)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer + Big Scannable UPI QR */}
            <div
              style={{
                backgroundColor: exportTheme.cardBg,
                borderRadius: '24px',
                padding: '20px 26px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                border: '1px solid rgba(255,255,255,0.75)'
              }}
            >
              <div>
                <div style={{ fontSize: '16px', fontWeight: '800', color: '#1e293b' }}>{footerNote}</div>
                {hasUpi && (
                  <div style={{ fontSize: '14px', fontWeight: '800', color: exportTheme.accent, marginTop: '6px' }}>
                    UPI: {shop.upiId}
                  </div>
                )}
                <div style={{ fontSize: '12px', fontWeight: '800', color: '#475569', marginTop: '12px' }}>
                  {PERMANENT_WATERMARK}
                </div>
              </div>
              {hasUpi && showQr && qrCodeDataUrl && (
                <div style={{ textAlign: 'center', padding: '12px', backgroundColor: '#ffffff', borderRadius: '22px', border: '2px solid #cbd5e1' }}>
                  <div style={{ backgroundColor: '#2563eb', color: '#fff', borderRadius: '999px', padding: '4px 12px', fontSize: '13px', fontWeight: '900', marginBottom: '8px' }}>
                    {formatCurrency(Math.max(0, totals.due))}
                  </div>
                  <img src={qrCodeDataUrl} alt="QR" style={{ width: '188px', height: '188px', borderRadius: '12px', display: 'block' }} />
                  <div style={{ fontSize: '12px', fontWeight: '900', color: '#1e293b', marginTop: '6px' }}>
                    {isHi ? 'स्कैन करके Pay करो' : 'SCAN TO PAY'}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Full-Screen Scannable QR Sheet */}
      <GlassSheet
        isOpen={showBigQr && Boolean(qrCodeDataUrl)}
        onClose={() => setShowBigQr(false)}
        maxWidth="max-w-xs"
        zIndex={99996}
      >
        <div className="p-5 pt-2 text-center space-y-3">
          <div>
            <h3 className="text-base font-extrabold text-ink">
              {shop?.shopName || (isHi ? 'UPI पेमेंट QR' : 'UPI Payment QR')}
            </h3>
            <p className="text-lg font-black text-rose-600 tabular-nums mt-0.5">
              {formatCurrency(Math.max(0, totals.due))}
            </p>
          </div>
          <div className="p-3 bg-white rounded-3xl inline-block shadow-lg border border-slate-200">
            <img src={qrCodeDataUrl} alt="UPI QR" className="w-60 h-60 object-contain" />
          </div>
          <div className="text-xs font-extrabold text-blue-600">{shop?.upiId}</div>
          <button
            type="button"
            onClick={() => setShowBigQr(false)}
            className="w-full py-2.5 rounded-full lg-pill text-ink font-bold text-xs press-btn"
          >
            {t.close}
          </button>
        </div>
      </GlassSheet>

      <GlassDialog
        isOpen={Boolean(errorMessage)}
        onClose={() => setErrorMessage(null)}
        title={t.error}
        message={errorMessage}
        type="danger"
      />
    </>
  );
};
