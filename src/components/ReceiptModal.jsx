import React, { useEffect, useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X, MessageCircle, FileText, Image as ImageIcon, Copy, QrCode } from 'lucide-react';
import QRCode from 'qrcode';
import { GlassSheet } from './GlassSheet';
import { GlassDialog } from './GlassDialog';
import { GlassToggle } from './GlassToggle';
import { useToast } from './GlassToast';
import { RECEIPT_STYLES } from './ReceiptStylePreview';
import { formatCurrency, getUpiUri, sendDirectWhatsAppInvoice, buildItemizedWhatsAppBill } from '../utils/whatsapp';
import { exportReceiptImageAttachment, exportReceiptPdf, isUserCancelError } from '../utils/receiptGenerator';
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

  const footerNote = shop?.billFooter || (isHi ? 'धन्यवाद, फिर पधारें!' : 'Thank you for shopping with us!');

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
        setErrorMessage((isHi ? 'फोटो पर्ची शेयर में समस्या: ' : 'Image share failed: ') + (err?.message || ''));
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
        setErrorMessage((isHi ? 'PDF बनाने में समस्या: ' : 'PDF failed: ') + (err?.message || ''));
      }
    } finally {
      setIsExporting(false);
    }
  };

  // Style palette for offscreen 800px high-res export canvas
  const exportTheme = {
    glass: {
      headerBg: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 55%, #7c3aed 100%)',
      headerText: '#ffffff',
      headerSub: '#dbeafe',
      border: '#e2e8f0',
      pageBg: '#f8fafc',
      accent: '#2563eb',
      font: 'Plus Jakarta Sans, Noto Sans Devanagari, sans-serif',
      dashed: false
    },
    classic: {
      headerBg: '#ffffff',
      headerText: '#1e3a8a',
      headerSub: '#64748b',
      border: '#2563eb',
      pageBg: '#ffffff',
      accent: '#2563eb',
      font: 'Plus Jakarta Sans, Noto Sans Devanagari, sans-serif',
      dashed: false
    },
    thermal: {
      headerBg: '#fffbeb',
      headerText: '#0f172a',
      headerSub: '#475569',
      border: '#94a3b8',
      pageBg: '#fffbeb',
      accent: '#0f172a',
      font: 'monospace',
      dashed: true
    },
    royal: {
      headerBg: 'linear-gradient(135deg, #0f172a 0%, #312e81 55%, #5b21b6 100%)',
      headerText: '#ffffff',
      headerSub: '#c7d2fe',
      border: '#cbd5e1',
      pageBg: '#ffffff',
      accent: '#4f46e5',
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
        height="h-[90dvh]"
        maxHeight="max-h-[90dvh]"
      >
        {customer && (
          <div className="flex flex-col flex-1 min-h-0">
            {/* Header */}
            <div className="px-4 py-3 border-b border-glass flex items-center justify-between shrink-0">
              <div className="min-w-0">
                <h3 className="font-black text-ink text-base truncate">{t.billTitle}</h3>
                <p className="text-[11px] text-ink-muted truncate">
                  {customer.name} {customer.nickname ? `(${customer.nickname})` : ''} • {customer.phone || t.noPhone}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink-secondary shrink-0"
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
                    className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold whitespace-nowrap transition-all active:scale-95 ${
                      styleId === st.id
                        ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md'
                        : 'lg-pill text-ink-secondary'
                    }`}
                  >
                    {isHi ? st.labelHi : st.labelEn}
                  </button>
                ))}
              </div>

              {/* Live Styled Preview */}
              <div
                className={`rounded-3xl overflow-hidden border shadow-md ${
                  styleId === 'thermal'
                    ? 'bg-amber-50 text-slate-900 font-mono border-dashed border-slate-400'
                    : styleId === 'classic'
                    ? 'bg-white text-slate-900 border-blue-600/70'
                    : styleId === 'royal'
                    ? 'bg-white text-slate-900 border-indigo-200'
                    : 'lg-elevated border-white/70'
                }`}
              >
                <div
                  className={`p-4 flex items-center justify-between gap-2 ${
                    styleId === 'glass'
                      ? 'bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white glass-sheen'
                      : styleId === 'royal'
                      ? 'bg-gradient-to-r from-slate-900 via-indigo-900 to-violet-900 text-white'
                      : styleId === 'thermal'
                      ? 'border-b border-dashed border-slate-400 text-slate-900'
                      : 'border-b-2 border-blue-600 text-blue-900'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-black text-sm truncate">
                      {shop?.shopName || (isHi ? 'मेरी दुकान' : 'My Shop')}
                    </div>
                    <div className="text-[10px] opacity-85 truncate">
                      {customer.name} {customer.nickname ? `(${customer.nickname})` : ''}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[9px] font-bold uppercase opacity-80">
                      {isHi ? 'कुल बाकी' : 'TOTAL DUE'}
                    </div>
                    <div
                      className={`text-lg font-black tabular-nums ${
                        styleId === 'royal' ? 'text-amber-300' : ''
                      }`}
                    >
                      {formatCurrency(customer.balance)}
                    </div>
                  </div>
                </div>

                <div className="p-3.5 space-y-1.5 text-xs">
                  {customerTxs.length === 0 ? (
                    <p className="text-center text-[11px] opacity-60 py-3">{t.noTransactions}</p>
                  ) : (
                    customerTxs.map((tx) => (
                      <div
                        key={tx.id}
                        className={`flex items-center justify-between gap-2 py-1.5 ${
                          styleId === 'thermal'
                            ? 'border-b border-dashed border-slate-300 last:border-0'
                            : 'border-b border-slate-200/50 last:border-0'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[11px] truncate">{tx.tag}</div>
                          <div className="text-[9px] opacity-65 tabular-nums">{formatDate(tx.date)}</div>
                        </div>
                        <div className="text-right shrink-0 tabular-nums">
                          <span
                            className={`font-black text-xs ${
                              tx.type === 'diya' ? 'text-rose-600' : 'text-emerald-600'
                            }`}
                          >
                            {tx.type === 'diya' ? '-' : '+'} {formatCurrency(tx.amount)}
                          </span>
                          {showRunningBal && (
                            <span className="block text-[9px] opacity-65">
                              {isHi ? 'बैल:' : 'Bal:'} {formatCurrency(tx.runningBalance)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}

                  {/* Big Scannable UPI QR Code */}
                  {hasUpi && showQr && qrCodeDataUrl && (
                    <div className="pt-3 mt-2 border-t border-dashed border-slate-300/80 flex flex-col items-center text-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setShowBigQr(true);
                        }}
                        className="p-2.5 rounded-2xl bg-white shadow-md border border-slate-200 active:scale-95 transition-transform"
                      >
                        <img
                          src={qrCodeDataUrl}
                          alt="UPI QR"
                          className="w-36 h-36 rounded-xl object-contain"
                        />
                      </button>
                      <div>
                        <div className="text-[11px] font-black uppercase tracking-wide opacity-85">
                          {isHi ? 'स्कैन करके तुरंत पे करें' : 'Scan to Pay via UPI'}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(shop.upiId, isHi ? 'UPI ID कॉपी हो गई!' : 'UPI ID copied!')
                          }
                          className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/12 text-blue-600 text-[10px] font-extrabold"
                        >
                          <span>{shop.upiId}</span>
                          <Copy className="w-2.5 h-2.5" />
                        </button>
                        <div className="text-[9px] opacity-60 mt-0.5">
                          {isHi ? 'बड़ा देखने के लिए QR पर टैप करें' : 'Tap QR for full-screen scan'}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Permanent Watermark */}
                  <div className="pt-2 mt-1 border-t border-dashed border-slate-300/70 text-center">
                    <div className="text-[10px] opacity-75">{footerNote}</div>
                    <div className="text-[9px] font-extrabold opacity-80 mt-0.5">
                      {PERMANENT_WATERMARK}
                    </div>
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
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                          periodLimit === opt.val ? 'bg-blue-600 text-white' : 'lg-pill text-ink-secondary'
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
                  label={isHi ? 'हर लाइन में बैलेंस दिखाएं' : 'Show running balance'}
                />

                {hasUpi ? (
                  <GlassToggle
                    icon={QrCode}
                    checked={showQr}
                    onChange={setShowQr}
                    label={isHi ? 'UPI QR कोड दिखाएं' : 'Include UPI QR code'}
                  />
                ) : (
                  <p className="text-[10px] font-semibold text-ink-muted px-2">
                    {t.noUpiConfigured}
                  </p>
                )}
              </div>
            </div>

            {/* Action Hub */}
            <div className="p-3.5 border-t border-glass space-y-2 shrink-0">
              <button
                type="button"
                onClick={handleDirectInvoice}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black text-xs shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 glass-sheen active:scale-95 transition-transform"
              >
                <MessageCircle className="w-4.5 h-4.5 fill-current" />
                <span>{t.billDirectWa}</span>
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleSharePhoto}
                  disabled={isExporting}
                  className="py-2.5 rounded-2xl lg-pill text-teal-600 font-extrabold text-[11px] flex items-center justify-center gap-1 active:scale-95"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{isExporting ? '...' : isHi ? 'फोटो' : 'Image'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={isExporting}
                  className="py-2.5 rounded-2xl lg-pill text-indigo-600 font-extrabold text-[11px] flex items-center justify-center gap-1 active:scale-95"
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
                  className="py-2.5 rounded-2xl lg-pill text-ink-secondary font-extrabold text-[11px] flex items-center justify-center gap-1 active:scale-95"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{isHi ? 'कॉपी' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {/* Offscreen 800px High-Res Export Canvas — portaled to body outside transformed/clipped GlassSheet */}
          </div>
        )}
      </GlassSheet>

      {isOpen && customer && createPortal(
        <div
          aria-hidden="true"
          style={{ position: 'fixed', left: '-10000px', top: 0, width: '800px', pointerEvents: 'none', zIndex: -999 }}
        >
          <div
            id="virtual-receipt-canvas"
            style={{
              width: '800px',
              backgroundColor: exportTheme.pageBg,
              fontFamily: exportTheme.font,
              color: '#0f172a',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                background: exportTheme.headerBg,
                color: exportTheme.headerText,
                padding: '32px 40px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: exportTheme.dashed ? '2px dashed #94a3b8' : `3px solid ${exportTheme.border}`
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
                {shop?.logo && (
                  <img src={shop.logo} alt="" style={{ width: '68px', height: '68px', borderRadius: '16px', objectFit: 'cover' }} />
                )}
                <div>
                  <h1 style={{ fontSize: '28px', fontWeight: '900', margin: 0 }}>{shop?.shopName || 'AltumKhata Store'}</h1>
                  <p style={{ margin: '4px 0 0', fontSize: '14px', color: exportTheme.headerSub }}>
                    {shop?.ownerName || ''} {shop?.phone ? `| ${shop.phone}` : ''}
                  </p>
                  {shop?.address && (
                    <p style={{ margin: '2px 0 0', fontSize: '12px', color: exportTheme.headerSub }}>{shop.address}</p>
                  )}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '12px', fontWeight: '800', opacity: 0.85 }}>{isHi ? 'कुल बाकी' : 'TOTAL DUE'}</div>
                <div style={{ fontSize: '34px', fontWeight: '900', marginTop: '2px' }}>{formatCurrency(customer.balance)}</div>
              </div>
            </div>

            <div style={{ padding: '28px 40px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', fontSize: '14px' }}>
                <div>
                  <strong>{customer.name}</strong> {customer.nickname ? `(${customer.nickname})` : ''}
                  <div style={{ color: '#64748b', fontSize: '13px', marginTop: '2px' }}>
                    {customer.village} {customer.phone ? `• ${customer.phone}` : ''}
                  </div>
                </div>
                <div style={{ textAlign: 'right', color: '#64748b', fontSize: '13px' }}>
                  {new Date().toLocaleDateString(isHi ? 'hi-IN' : 'en-IN')}
                </div>
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '24px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#e2e8f066', borderBottom: '2px solid #cbd5e1' }}>
                    <th style={{ padding: '10px', textAlign: 'left', fontSize: '13px' }}>{t.date}</th>
                    <th style={{ padding: '10px', textAlign: 'left', fontSize: '13px' }}>{t.itemTag}</th>
                    <th style={{ padding: '10px', textAlign: 'right', fontSize: '13px' }}>{t.amount}</th>
                    {showRunningBal && (
                      <th style={{ padding: '10px', textAlign: 'right', fontSize: '13px' }}>{isHi ? 'बैलेंस' : 'Balance'}</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {customerTxs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={showRunningBal ? 4 : 3}
                        style={{ padding: '18px 10px', textAlign: 'center', fontSize: '13px', color: '#64748b' }}
                      >
                        {t.noTransactions}
                      </td>
                    </tr>
                  ) : (
                    customerTxs.map((tx) => (
                      <tr key={tx.id} style={{ borderBottom: exportTheme.dashed ? '1px dashed #cbd5e1' : '1px solid #e2e8f0' }}>
                        <td style={{ padding: '10px', fontSize: '13px' }}>{formatDate(tx.date)}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>
                          <strong>{tx.tag}</strong>
                          {tx.note ? <div style={{ fontSize: '11px', color: '#64748b' }}>{tx.note}</div> : null}
                        </td>
                        <td style={{ padding: '10px', textAlign: 'right', fontSize: '14px', fontWeight: '800', color: tx.type === 'diya' ? '#dc2626' : '#059669' }}>
                          {tx.type === 'diya' ? '-' : '+'} {formatCurrency(tx.amount)}
                        </td>
                        {showRunningBal && (
                          <td style={{ padding: '10px', textAlign: 'right', fontSize: '13px', color: '#334155', fontWeight: '700' }}>
                            {formatCurrency(tx.runningBalance)}
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '2px dashed #cbd5e1', paddingTop: '18px' }}>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: '700', color: '#334155' }}>{footerNote}</div>
                  {hasUpi && (
                    <div style={{ fontSize: '12px', fontWeight: '700', color: exportTheme.accent, marginTop: '6px' }}>
                      UPI: {shop.upiId}
                    </div>
                  )}
                  <div style={{ fontSize: '11px', fontWeight: '800', color: '#475569', marginTop: '10px' }}>
                    {PERMANENT_WATERMARK}
                  </div>
                </div>
                {hasUpi && showQr && qrCodeDataUrl && (
                  <div style={{ textAlign: 'center', padding: '10px', backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #cbd5e1' }}>
                    <img src={qrCodeDataUrl} alt="QR" style={{ width: '196px', height: '196px', borderRadius: '10px', display: 'block' }} />
                    <div style={{ fontSize: '11px', fontWeight: '800', color: '#1e293b', marginTop: '6px' }}>
                      {isHi ? 'स्कैन करके पे करें' : 'SCAN TO PAY'}
                    </div>
                  </div>
                )}
              </div>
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
            <h3 className="text-base font-black text-ink">
              {shop?.shopName || (isHi ? 'UPI पेमेंट QR' : 'UPI Payment QR')}
            </h3>
            <p className="text-xs font-bold text-rose-600 tabular-nums mt-0.5">
              {formatCurrency(Math.max(0, customer?.balance || 0))}
            </p>
          </div>
          <div className="p-3 bg-white rounded-3xl inline-block shadow-lg border border-slate-200">
            <img src={qrCodeDataUrl} alt="UPI QR" className="w-60 h-60 object-contain" />
          </div>
          <div className="text-xs font-extrabold text-blue-600">{shop?.upiId}</div>
          <button
            type="button"
            onClick={() => setShowBigQr(false)}
            className="w-full py-2.5 rounded-2xl lg-pill text-ink font-bold text-xs"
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
