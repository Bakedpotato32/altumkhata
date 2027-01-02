import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  MessageCircle,
  Image as ImageIcon,
  FileText,
  CheckCircle2,
  Plus,
  Trash2,
  Banknote,
  Smartphone,
  Landmark,
  Copy,
  Eye,
  SlidersHorizontal,
  QrCode,
  Sparkles,
  Check,
  RotateCcw
} from 'lucide-react';
import QRCode from 'qrcode';
import { GlassSheet } from './GlassSheet';
import { GlassDialog } from './GlassDialog';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { GlassToggle } from './GlassToggle';
import { QrScanCorners, ReceiptStamp } from './ReceiptPreviewCard';
import { useToast } from './GlassToast';
import { useLanguage } from '../context/LanguageContext';
import { getUpiUri } from '../utils/whatsapp';
import { formatQtyNumber, formatWeightSummary, getUnitLabel } from '../utils/units';
import {
  shareSaleWhatsAppText,
  shareSaleReceiptPng,
  exportSaleReceiptPdf
} from '../utils/saleReceipt';
import {
  PERMANENT_WATERMARK,
  RECEIPT_STYLES,
  RECEIPT_ACCENTS,
  BADGE_PRESETS,
  STAMP_OPTIONS,
  QR_SIZES,
  QR_FRAMES,
  FONT_VIBES,
  FOOTER_PRESETS,
  QR_CAPTION_PRESETS,
  DEFAULT_RECEIPT_PREFS,
  mergeReceiptPrefs,
  resolveReceiptTheme,
  formatReceiptMoney,
  getQrSizeSpec,
  resolveStampText
} from '../utils/receiptModel';
import { triggerHaptic } from '../utils/haptics';

/**
 * Sale Receipt Studio v3 — Full Preview + Customize experience
 * with 8 minimal types, 6 accents, XL QR Studio, Stamp Seal, Badges & Save Defaults.
 */
export const SaleReceiptSheet = ({
  isOpen,
  onClose,
  sale,
  shop = {},
  onUpdateShop,
  onCollectPayment,
  onDeleteSale,
  onNewSale
}) => {
  const { lang, t } = useLanguage();
  const { showToast } = useToast();
  const isHi = lang === 'hi';

  const [tab, setTab] = useState('preview'); // 'preview' | 'customize'
  const [styleId, setStyleId] = useState(shop?.receiptStyle || 'minimal');
  const [prefs, setPrefs] = useState(() => mergeReceiptPrefs(shop?.receiptPrefs));
  const [customNote, setCustomNote] = useState('');
  const [customFooter, setCustomFooter] = useState(shop?.billFooter || '');
  const [qrScope, setQrScope] = useState('bill'); // 'bill' | 'total' | 'grand'
  const [qrUrl, setQrUrl] = useState('');
  const [busy, setBusy] = useState(null);
  const [showCollect, setShowCollect] = useState(false);
  const [collectAmt, setCollectAmt] = useState('');
  const [collectMode, setCollectMode] = useState('cash');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const updatePref = (k, v) => setPrefs((prev) => ({ ...prev, [k]: v }));

  useEffect(() => {
    if (isOpen && sale) {
      setTab('preview');
      setStyleId(shop?.receiptStyle || 'minimal');
      setPrefs(mergeReceiptPrefs(shop?.receiptPrefs));
      setCustomNote('');
      setCustomFooter(shop?.billFooter || '');
      setCollectAmt(sale.dueAmount > 0 ? String(sale.dueAmount) : '');
      setShowCollect(false);
      setQrScope(sale.dueAmount > 0 ? 'bill' : 'none');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, sale?.id]);

  const theme = useMemo(() => resolveReceiptTheme(styleId, prefs.accent, prefs), [styleId, prefs]);
  const activeStyleMeta = useMemo(() => RECEIPT_STYLES.find((s) => s.id === styleId) || RECEIPT_STYLES[0], [styleId]);
  const qrSpec = useMemo(() => getQrSizeSpec(prefs.qrSize), [prefs.qrSize]);
  const fmt = (v) => formatReceiptMoney(v, prefs.currencyStyle);
  const stampText = resolveStampText(prefs.stamp, (sale?.dueAmount || 0) > 0);
  const dash = theme.isThermal;
  const isSharp = prefs.corners === 'sharp';
  const isCentered = prefs.headerAlign === 'centered';

  const hasOlderBalance = Boolean(
    sale?.customerId && typeof sale?.newBalance === 'number' && sale.newBalance > (sale.dueAmount || 0) && sale.newBalance > 0
  );

  const qrTargetAmount = useMemo(() => {
    if (!sale || !prefs.showQr) return 0;
    if (qrScope === 'total' && hasOlderBalance) return sale.newBalance;
    if (qrScope === 'grand') return sale.grandTotal;
    if (qrScope === 'bill') return Math.max(0, sale.dueAmount || 0);
    return 0;
  }, [sale, prefs.showQr, qrScope, hasOlderBalance]);

  useEffect(() => {
    if (!isOpen || !sale || !shop?.upiId || qrTargetAmount <= 0) {
      setQrUrl('');
      return;
    }
    const uri = getUpiUri({ upiId: shop.upiId, shopName: shop.shopName, amount: qrTargetAmount });
    QRCode.toDataURL(uri, { width: 640, margin: 2, color: { dark: '#09090b', light: '#ffffff' } })
      .then(setQrUrl)
      .catch(() => setQrUrl(''));
  }, [isOpen, sale, shop?.upiId, shop?.shopName, qrTargetAmount]);

  const totalW = sale && prefs.showWeightSummary ? formatWeightSummary(sale.totalWeightKg || 0, lang) : '';
  const qrCaptionText = (prefs.qrCaption || '').trim() || (isHi ? 'स्कैन करके Pay करें' : 'Scan & Pay');
  const displayFooter = (customFooter || '').trim() || shop.billFooter || (isHi ? 'थैंक यू, फिर आना!' : 'Thank you!');
  const displayNote = (customNote || '').trim() || sale?.note || '';

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard?.writeText(shop.upiId);
      triggerHaptic('success');
      showToast({ message: isHi ? 'UPI ID कॉपी हो गई!' : 'UPI ID copied!', type: 'success' });
    } catch { /* ignore */ }
  };

  const handlePng = async () => {
    if (!sale) return;
    setBusy('png');
    try {
      await shareSaleReceiptPng({ sale, shop, qrCodeDataUrl: qrUrl, qrTargetAmount, lang, style: styleId, prefs, customFooter, customNote });
    } catch {
      showToast({ message: isHi ? 'बिल इमेज शेयर नहीं हुई' : 'Could not share bill image', type: 'error' });
    } finally { setBusy(null); }
  };

  const handlePdf = async () => {
    if (!sale) return;
    setBusy('pdf');
    try {
      await exportSaleReceiptPdf({ sale, shop, qrCodeDataUrl: qrUrl, qrTargetAmount, lang, style: styleId, prefs, customFooter, customNote });
    } catch {
      showToast({ message: isHi ? 'PDF नहीं बन पाई' : 'Could not export PDF', type: 'error' });
    } finally { setBusy(null); }
  };

  const handleSaveDefaults = () => {
    if (!onUpdateShop) return;
    triggerHaptic('success');
    onUpdateShop({ receiptStyle: styleId, receiptPrefs: prefs, billFooter: customFooter.trim() });
    showToast({ message: isHi ? 'डिफ़ॉल्ट बिल स्टाइल सेव हो गया!' : 'Saved as default bill style!', type: 'success' });
  };

  const handleCollect = (e) => {
    e.preventDefault();
    const amt = Number(collectAmt) || 0;
    if (!sale || amt <= 0) return;
    onCollectPayment?.(sale.id, amt, collectMode, lang);
    setShowCollect(false);
    showToast({ message: isHi ? 'पेमेंट जमा हो गया!' : 'Payment recorded!', type: 'success' });
  };

  const dateObj = sale ? new Date(sale.date) : new Date();
  const dateLabel = dateObj.toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeLabel = dateObj.toLocaleTimeString(isHi ? 'hi-IN' : 'en-IN', { hour: '2-digit', minute: '2-digit' });

  return (
    <>
      <GlassSheet
        isOpen={isOpen && Boolean(sale)}
        onClose={onClose}
        maxWidth="max-w-lg"
        zIndex={9997}
        height="h-[93dvh]"
        maxHeight="max-h-[93dvh]"
      >
        {sale && (
          <div className="flex flex-col flex-1 min-h-0">
            {/* Top Bar */}
            <div className="px-4 py-2.5 border-b border-glass flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="font-extrabold text-[15px] text-ink truncate">{sale.invoiceNo}</h3>
                <p className="text-[11px] text-ink-muted truncate">{sale.customerName}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {onDeleteSale && (
                  <button
                    type="button"
                    onClick={() => { triggerHaptic('heavy'); setShowDeleteConfirm(true); }}
                    className="w-8 h-8 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center press-btn"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button type="button" onClick={onClose} className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink-secondary press-btn">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Preview / Customize Switch */}
            <div className="px-4 pt-2.5 pb-1 shrink-0">
              <GlassSegmentedControl
                size="sm"
                value={tab}
                onChange={setTab}
                options={[
                  { value: 'preview', label: isHi ? 'प्रीव्यू देखें' : 'Preview', icon: Eye },
                  { value: 'customize', label: isHi ? 'कस्टमाइज़ करें' : 'Customize', icon: SlidersHorizontal }
                ]}
              />
            </div>

            <div className="px-4 py-2.5 space-y-3 overflow-y-auto no-scrollbar flex-1 min-h-0">
              {tab === 'preview' ? (
                <>
                  {/* Quick 8-Style Horizontal Strip */}
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {RECEIPT_STYLES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => { triggerHaptic('selection'); setStyleId(st.id); }}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap press-btn shrink-0 inline-flex items-center gap-1.5 border ${
                          styleId === st.id
                            ? st.id === 'mono' || st.id === 'midnight'
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'lg-pill-brand text-white border-transparent'
                            : 'lg-pill text-ink-secondary'
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full border border-black/15 shrink-0" style={{ background: st.swatch }} />
                        <span>{isHi ? st.labelHi : st.labelEn}</span>
                      </button>
                    ))}
                  </div>

                  {/* Quick Accent Swatches */}
                  {activeStyleMeta.supportsAccent && (
                    <div className="flex items-center justify-center gap-2">
                      {RECEIPT_ACCENTS.map((acc) => (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => { triggerHaptic('selection'); updatePref('accent', acc.id); }}
                          aria-label={acc.labelEn}
                          className={`w-6 h-6 rounded-full border-2 press-btn ${
                            prefs.accent === acc.id ? 'border-white scale-115 ring-2 ring-indigo-500/45 shadow-md' : 'border-white/50 opacity-80'
                          }`}
                          style={{ background: acc.swatch }}
                        />
                      ))}
                    </div>
                  )}

                  {/* Full Live Minimal Receipt Preview */}
                  <div
                    className="p-2.5 shadow-sm overflow-hidden"
                    style={{ background: theme.outerBg, borderRadius: isSharp ? '14px' : '28px', fontFamily: theme.fontFamily }}
                  >
                    <div
                      className={`relative overflow-hidden shadow-sm ${prefs.density === 'compact' ? 'p-4 space-y-3.5' : 'p-5 space-y-4.5'}`}
                      style={{
                        backgroundColor: theme.cardBg,
                        border: `${theme.cardBorderWidth}px ${dash ? 'dashed' : 'solid'} ${theme.cardBorder}`,
                        borderRadius: theme.isThermal ? '8px' : isSharp ? '10px' : '24px',
                        color: theme.ink
                      }}
                    >
                      {theme.topBar && <div className="absolute top-0 left-0 right-0 h-[5px]" style={{ background: theme.topBar }} />}

                      {/* Header */}
                      <div
                        className={`${theme.topBar ? 'pt-1.5' : ''} pb-3 ${isCentered ? 'flex flex-col items-center text-center gap-1.5' : 'flex items-start justify-between gap-2'}`}
                        style={{ borderBottom: `1px ${dash ? 'dashed' : 'solid'} ${theme.hairline}` }}
                      >
                        <div className={isCentered ? 'flex flex-col items-center gap-1.5' : 'flex items-center gap-2.5 min-w-0'}>
                          {prefs.showShopLogo && shop.logo && (
                            <img src={shop.logo} alt={shop.shopName} className="w-10 h-10 object-cover shrink-0 border" style={{ borderRadius: isSharp ? '6px' : '12px', borderColor: theme.hairline }} />
                          )}
                          <div className="min-w-0">
                            {prefs.badgeText && (
                              <span className="inline-block px-2 py-0.5 rounded-full text-[9px] font-extrabold tracking-[0.08em] uppercase mb-1" style={{ backgroundColor: theme.accentSoft, color: theme.accent }}>
                                {prefs.badgeText}
                              </span>
                            )}
                            <div className="font-extrabold text-[15px] leading-tight truncate">{shop.shopName || (isHi ? 'मेरी दुकान' : 'My Store')}</div>
                            {prefs.showShopInfo && (shop.phone || shop.address) && (
                              <div className="text-[10.5px] truncate mt-0.5" style={{ color: theme.muted }}>
                                {[shop.phone, shop.address].filter(Boolean).join(' • ')}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className={isCentered ? 'flex items-center gap-2 text-[10px] tabular-nums' : 'text-right shrink-0 tabular-nums'} style={{ color: theme.muted }}>
                          {prefs.showReceiptNo && <span className="font-bold" style={{ color: theme.ink }}>{sale.invoiceNo}</span>}
                          <span className={isCentered ? '' : 'block mt-0.5 text-[10px]'}>{dateLabel}{prefs.showTime ? ` • ${timeLabel}` : ''}</span>
                        </div>
                      </div>

                      {/* Hero */}
                      <div className="relative text-center py-1 space-y-1">
                        {stampText && <div className="absolute right-0 top-0"><ReceiptStamp text={stampText} isDark={theme.isDark} isMono={theme.isMono} /></div>}
                        <div className="text-[11px] font-extrabold uppercase tracking-[0.09em]" style={{ color: sale.dueAmount > 0 ? theme.dueColor : theme.paidColor }}>
                          {sale.dueAmount > 0 ? (isHi ? 'बाकी देना है' : 'Balance Due') : (isHi ? 'पूरा भुगतान प्राप्त' : 'Paid in Full')}
                        </div>
                        <div className="text-[2.7rem] leading-none font-black tracking-[-0.035em] tabular-nums">
                          {fmt(sale.dueAmount > 0 ? sale.dueAmount : sale.grandTotal)}
                        </div>
                        <div className="text-[12px] font-medium pt-0.5" style={{ color: theme.muted }}>
                          {sale.customerName}{sale.customerPhone ? ` • ${sale.customerPhone}` : ''}
                        </div>
                      </div>

                      {/* Items */}
                      <div style={{ borderTop: `1px ${dash ? 'dashed' : 'solid'} ${theme.hairline}`, borderBottom: `1px ${dash ? 'dashed' : 'solid'} ${theme.hairline}` }}>
                        {(sale.items || []).map((it, idx) => (
                          <div key={it.id || idx} className="py-2.5 flex items-start justify-between gap-3" style={idx > 0 ? { borderTop: `1px ${dash ? 'dashed' : 'solid'} ${theme.hairline}` } : undefined}>
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-[13.5px] leading-snug">{it.name}</div>
                              <div className="text-[11px] tabular-nums mt-0.5" style={{ color: theme.muted }}>
                                {formatQtyNumber(it.netQty != null ? it.netQty : it.qty)} {getUnitLabel(it.unit || 'pcs', lang)}
                                {it.priceMode !== 'total' && ` × ${fmt(it.rate)}/${getUnitLabel(it.priceUnit || it.unit || 'pcs', lang)}`}
                              </div>
                              {((prefs.showDiscountBreakdown && it.discountAmt > 0) || it.tareWeightKg > 0) && (
                                <div className="text-[10.5px] font-semibold tabular-nums mt-0.5" style={{ color: theme.paidColor }}>
                                  {it.tareWeightKg > 0 ? `Tare −${formatQtyNumber(it.tareWeightKg)}kg` : ''}
                                  {it.tareWeightKg > 0 && prefs.showDiscountBreakdown && it.discountAmt > 0 ? ' • ' : ''}
                                  {prefs.showDiscountBreakdown && it.discountAmt > 0 ? `${isHi ? 'छूट' : 'Disc'} −${fmt(it.discountAmt)}` : ''}
                                </div>
                              )}
                            </div>
                            <div className="font-extrabold text-[14px] tabular-nums shrink-0 pt-0.5">{fmt(it.total)}</div>
                          </div>
                        ))}
                      </div>

                      {/* Totals */}
                      <div className="space-y-1.5 text-[12px] tabular-nums">
                        {totalW && <div className="flex justify-between" style={{ color: theme.muted }}><span>{isHi ? 'कुल वज़न' : 'Total Weight'}</span><span className="font-semibold" style={{ color: theme.ink }}>{totalW}</span></div>}
                        {prefs.showDiscountBreakdown && sale.discountAmt > 0 && <div className="flex justify-between font-semibold" style={{ color: theme.paidColor }}><span>{isHi ? 'बिल छूट' : 'Discount'}</span><span>−{fmt(sale.discountAmt)}</span></div>}
                        {sale.taxAmount > 0 && <div className="flex justify-between" style={{ color: theme.muted }}><span>GST ({sale.taxPct}%)</span><span className="font-semibold" style={{ color: theme.ink }}>+{fmt(sale.taxAmount)}</span></div>}
                        {sale.extraCharges > 0 && <div className="flex justify-between" style={{ color: theme.muted }}><span>{isHi ? 'अन्य चार्ज' : 'Extra Charges'}</span><span className="font-semibold" style={{ color: theme.ink }}>+{fmt(sale.extraCharges)}</span></div>}
                        <div className="flex justify-between text-[13.5px] font-extrabold pt-1"><span>{isHi ? 'कुल बिल' : 'Total Bill'}</span><span>{fmt(sale.grandTotal)}</span></div>
                        {sale.paidAmount > 0 && sale.dueAmount > 0 && (
                          <div className="flex justify-between font-bold" style={{ color: theme.paidColor }}>
                            <span>{isHi ? `मिला (${String(sale.paymentMode || 'cash').toUpperCase()})` : `Paid (${String(sale.paymentMode || 'cash').toUpperCase()})`}</span>
                            <span>−{fmt(sale.paidAmount)}</span>
                          </div>
                        )}
                        {sale.customerId && typeof sale.newBalance === 'number' && sale.previousBalance > 0 && (
                          <div className="flex justify-between font-semibold pt-1" style={{ borderTop: `1px dashed ${theme.hairline}`, color: theme.accent }}>
                            <span>{isHi ? 'खाता बैलेंस (पुराना → नया)' : 'Udhari (Old → New)'}</span>
                            <span>{fmt(sale.previousBalance)} → {fmt(sale.newBalance)}</span>
                          </div>
                        )}
                      </div>

                      {displayNote && <div className="text-center text-[11px] font-medium italic" style={{ color: theme.muted }}>“{displayNote}”</div>}

                      {/* BIG Customizable QR */}
                      {prefs.showQr && shop?.upiId && (
                        <div className="pt-4 flex flex-col items-center text-center space-y-2.5" style={{ borderTop: `1px dashed ${theme.hairline}` }}>
                          <div className="inline-flex rounded-full p-0.5 gap-0.5 text-[10px] font-bold" style={{ backgroundColor: theme.accentSoft }}>
                            {sale.dueAmount > 0 && (
                              <button type="button" onClick={() => setQrScope('bill')} className={`px-2.5 py-1 rounded-full ${qrScope === 'bill' ? 'bg-white text-slate-900 shadow-sm' : ''}`} style={{ color: qrScope === 'bill' ? '#0f172a' : theme.muted }}>
                                {isHi ? 'बाकी' : 'Due'} ({fmt(sale.dueAmount)})
                              </button>
                            )}
                            {hasOlderBalance && (
                              <button type="button" onClick={() => setQrScope('total')} className={`px-2.5 py-1 rounded-full ${qrScope === 'total' ? 'bg-white text-slate-900 shadow-sm' : ''}`} style={{ color: qrScope === 'total' ? '#0f172a' : theme.muted }}>
                                {isHi ? 'कुल उधारी' : 'Total Due'} ({fmt(sale.newBalance)})
                              </button>
                            )}
                            <button type="button" onClick={() => setQrScope(qrScope === 'grand' ? 'none' : 'grand')} className={`px-2.5 py-1 rounded-full ${qrScope === 'grand' ? 'bg-white text-slate-900 shadow-sm' : ''}`} style={{ color: qrScope === 'grand' ? '#0f172a' : theme.muted }}>
                              {isHi ? 'कुल बिल' : 'Bill'} ({fmt(sale.grandTotal)})
                            </button>
                          </div>

                          {qrUrl && qrTargetAmount > 0 && (
                            <>
                              <div className="relative p-3.5" style={{ backgroundColor: prefs.qrFrame === 'halo' ? theme.qrHaloBg : 'transparent', borderRadius: isSharp ? '10px' : '26px' }}>
                                {prefs.qrFrame === 'corners' && <QrScanCorners color={theme.isMono ? '#09090b' : theme.accent} size={22} />}
                                <div className="p-2.5 bg-white shadow-sm" style={{ borderRadius: isSharp ? '6px' : '18px', border: prefs.qrFrame === 'clean' ? (theme.isMono ? '2px solid #09090b' : '1px solid rgba(15,23,42,0.14)') : '1px solid rgba(15,23,42,0.06)' }}>
                                  <img src={qrUrl} alt="UPI QR" style={{ width: `${qrSpec.previewPx}px`, height: `${qrSpec.previewPx}px` }} className="object-contain block" />
                                </div>
                              </div>
                              <div className="space-y-0.5">
                                <div className="text-[15px] font-extrabold tabular-nums">{qrCaptionText} {fmt(qrTargetAmount)}</div>
                                {prefs.showUpiId && (
                                  <button type="button" onClick={handleCopyUpi} className="inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: theme.accent }}>
                                    <span>{shop.upiId}</span><Copy className="w-3 h-3" />
                                  </button>
                                )}
                                {prefs.showAppsLine && <div className="text-[10px] font-medium" style={{ color: theme.muted }}>GPay • PhonePe • Paytm • BHIM</div>}
                              </div>
                            </>
                          )}
                        </div>
                      )}

                      {!qrUrl && sale.dueAmount <= 0 && (
                        <div className="pt-3 text-center" style={{ borderTop: `1px dashed ${theme.hairline}` }}>
                          <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold" style={{ color: theme.paidColor, border: `1.5px solid ${theme.paidColor}`, backgroundColor: theme.isMono ? '#f4f4f5' : theme.isDark ? 'rgba(16,185,129,0.16)' : '#ecfdf5' }}>
                            <CheckCircle2 className="w-4 h-4" />{isHi ? 'पूरा भुगतान प्राप्त' : 'Paid in Full'}
                          </span>
                        </div>
                      )}

                      {prefs.showSignature && (
                        <div className="pt-4 flex items-end justify-between">
                          <span className="text-[9.5px] font-semibold" style={{ color: theme.muted }}>{shop.shopName}</span>
                          <div className="w-28 text-center">
                            <div className="border-b mb-1" style={{ borderColor: theme.muted }} />
                            <div className="text-[9px] font-semibold" style={{ color: theme.muted }}>{isHi ? 'हस्ताक्षर' : 'Signature'}</div>
                          </div>
                        </div>
                      )}

                      <div className="pt-1 text-center space-y-0.5">
                        <div className="text-[11px] font-semibold">{displayFooter}</div>
                        <div className="text-[9.5px] font-semibold" style={{ color: theme.watermarkColor }}>{PERMANENT_WATERMARK}</div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                /* ══ CUSTOMIZE TAB ══ */
                <div className="space-y-3 pb-2">
                  {/* 8 Receipt Types */}
                  <section className="lg-surface rounded-[22px] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-ink flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-indigo-500" />{isHi ? 'बिल डिज़ाइन (8 टाइप)' : 'Receipt Style (8 Types)'}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {RECEIPT_STYLES.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => { triggerHaptic('selection'); setStyleId(st.id); }}
                          className={`p-2 rounded-2xl text-left border flex items-center gap-2 press-btn ${styleId === st.id ? 'border-indigo-500 bg-indigo-500/12 shadow-sm' : 'lg-input'}`}
                        >
                          <span className="w-6 h-6 rounded-lg border border-black/15 shrink-0" style={{ background: st.swatch }} />
                          <div className="min-w-0">
                            <div className="text-[11px] font-extrabold text-ink truncate">{isHi ? st.labelHi : st.labelEn}</div>
                            <div className="text-[9px] text-ink-muted truncate">{isHi ? st.descHi : st.descEn}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                    {activeStyleMeta.supportsAccent && (
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10.5px] font-bold text-ink-muted">{isHi ? 'कलर थीम' : 'Accent Color'}</span>
                        <div className="flex gap-1.5">
                          {RECEIPT_ACCENTS.map((acc) => (
                            <button key={acc.id} type="button" onClick={() => updatePref('accent', acc.id)} className={`w-6 h-6 rounded-full border-2 press-btn ${prefs.accent === acc.id ? 'border-white scale-115 ring-2 ring-indigo-500/45' : 'border-white/60 opacity-80'}`} style={{ background: acc.swatch }} />
                          ))}
                        </div>
                      </div>
                    )}
                  </section>

                  {/* QR Code Studio */}
                  <section className="lg-surface rounded-[22px] p-3.5 space-y-2.5">
                    <span className="text-xs font-extrabold text-ink flex items-center gap-1.5"><QrCode className="w-3.5 h-3.5 text-indigo-500" />{isHi ? 'QR कोड और लेआउट' : 'QR Studio & Layout'}</span>
                    <GlassSegmentedControl size="sm" value={prefs.qrSize} onChange={(v) => updatePref('qrSize', v)} options={QR_SIZES.map((s) => ({ value: s.id, label: isHi ? s.labelHi : s.labelEn }))} />
                    <GlassSegmentedControl size="sm" value={prefs.qrFrame} onChange={(v) => updatePref('qrFrame', v)} options={QR_FRAMES.map((f) => ({ value: f.id, label: isHi ? f.labelHi : f.labelEn }))} />
                    <div className="grid grid-cols-2 gap-2">
                      <GlassSegmentedControl size="sm" value={prefs.headerAlign} onChange={(v) => updatePref('headerAlign', v)} options={[{ value: 'split', label: isHi ? 'साइड' : 'Split' }, { value: 'centered', label: isHi ? 'सेंटर' : 'Center' }]} />
                      <GlassSegmentedControl size="sm" value={prefs.corners} onChange={(v) => updatePref('corners', v)} options={[{ value: 'rounded', label: isHi ? 'गोल' : 'Soft' }, { value: 'sharp', label: isHi ? 'शार्प' : 'Sharp' }]} />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <GlassSegmentedControl size="sm" value={prefs.fontVibe} onChange={(v) => updatePref('fontVibe', v)} options={FONT_VIBES.map((f) => ({ value: f.id, label: isHi ? f.labelHi : f.labelEn }))} />
                      <GlassSegmentedControl size="sm" value={prefs.currencyStyle} onChange={(v) => updatePref('currencyStyle', v)} options={[{ value: 'symbol', label: '₹' }, { value: 'rs', label: 'Rs.' }]} />
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {STAMP_OPTIONS.map((st) => (
                        <button key={st.id} type="button" onClick={() => updatePref('stamp', st.id)} className={`px-2.5 py-1 rounded-full text-[10px] font-bold press-btn ${prefs.stamp === st.id ? 'lg-pill-brand text-white' : 'lg-pill text-ink-secondary'}`}>
                          {isHi ? st.labelHi : st.labelEn}
                        </button>
                      ))}
                    </div>
                    <input type="text" value={prefs.badgeText} onChange={(e) => updatePref('badgeText', e.target.value)} placeholder={isHi ? 'बैज (जैसे: TAX INVOICE / CASH MEMO)' : 'Badge (e.g. TAX INVOICE / CASH MEMO)'} className="w-full px-3 py-2 rounded-2xl lg-input text-xs font-semibold" />
                    <div className="flex gap-1 flex-wrap">
                      {(BADGE_PRESETS[lang] || BADGE_PRESETS.en).map((b, i) => (
                        <button key={i} type="button" onClick={() => updatePref('badgeText', b)} className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold press-btn ${prefs.badgeText === b ? 'lg-pill-brand text-white' : 'lg-pill text-ink-secondary'}`}>{b || (isHi ? 'कोई नहीं' : 'None')}</button>
                      ))}
                    </div>
                    <input type="text" value={prefs.qrCaption} onChange={(e) => updatePref('qrCaption', e.target.value)} placeholder={isHi ? 'QR कैप्शन (जैसे: स्कैन करके Pay करें)' : 'QR Caption (e.g. Scan & Pay)'} className="w-full px-3 py-2 rounded-2xl lg-input text-xs font-semibold" />
                    <div className="flex gap-1 flex-wrap">
                      {(QR_CAPTION_PRESETS[lang] || QR_CAPTION_PRESETS.en).map((c) => (
                        <button key={c} type="button" onClick={() => updatePref('qrCaption', c)} className="px-2 py-0.5 rounded-full lg-pill text-[9.5px] font-bold text-ink-secondary press-btn">{c}</button>
                      ))}
                    </div>
                  </section>

                  {/* Toggles */}
                  <section className="lg-surface rounded-[22px] p-3.5 space-y-2">
                    <GlassToggle checked={prefs.showQr} onChange={(v) => updatePref('showQr', v)} label={isHi ? 'बड़ा UPI QR दिखाएं' : 'Show big UPI QR'} />
                    <GlassToggle checked={prefs.showUpiId} onChange={(v) => updatePref('showUpiId', v)} label={isHi ? 'UPI ID टेक्स्ट दिखाएं' : 'Show UPI ID text'} />
                    <GlassToggle checked={prefs.showAppsLine} onChange={(v) => updatePref('showAppsLine', v)} label={isHi ? 'GPay • PhonePe लाइन' : 'Show UPI apps line'} />
                    <GlassToggle checked={prefs.showWeightSummary} onChange={(v) => updatePref('showWeightSummary', v)} label={isHi ? 'कुल वज़न दिखाएं' : 'Show total weight'} />
                    <GlassToggle checked={prefs.showDiscountBreakdown} onChange={(v) => updatePref('showDiscountBreakdown', v)} label={isHi ? 'छूट (Discount) दिखाएं' : 'Show discount lines'} />
                    <GlassToggle checked={prefs.showTime} onChange={(v) => updatePref('showTime', v)} label={isHi ? 'समय भी दिखाएं' : 'Show timestamp'} />
                    <GlassToggle checked={prefs.showSignature} onChange={(v) => updatePref('showSignature', v)} label={isHi ? 'हस्ताक्षर लाइन' : 'Signature line'} />
                  </section>

                  {/* Note & Footer */}
                  <section className="lg-surface rounded-[22px] p-3.5 space-y-2.5">
                    <input type="text" value={customNote} onChange={(e) => setCustomNote(e.target.value)} placeholder={isHi ? 'खास नोट (वैकल्पिक)' : 'One-off bill note (optional)'} className="w-full px-3 py-2 rounded-2xl lg-input text-xs font-semibold" />
                    <input type="text" value={customFooter} onChange={(e) => setCustomFooter(e.target.value)} placeholder={isHi ? 'फ़ुटर मैसेज' : 'Footer message'} className="w-full px-3 py-2 rounded-2xl lg-input text-xs font-semibold" />
                    <div className="flex gap-1.5 flex-wrap">
                      {(FOOTER_PRESETS[lang] || FOOTER_PRESETS.en).map((fp) => (
                        <button key={fp} type="button" onClick={() => setCustomFooter(fp)} className="px-2 py-0.5 rounded-full lg-pill text-[9.5px] font-bold text-ink-secondary press-btn">{fp}</button>
                      ))}
                    </div>
                  </section>

                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => { setStyleId('minimal'); setPrefs({ ...DEFAULT_RECEIPT_PREFS }); }} className="py-2.5 rounded-2xl lg-pill text-ink-secondary font-bold text-xs flex items-center justify-center gap-1 press-btn">
                      <RotateCcw className="w-3.5 h-3.5" /><span>{isHi ? 'रीसेट' : 'Reset'}</span>
                    </button>
                    {onUpdateShop && (
                      <button type="button" onClick={handleSaveDefaults} className="py-2.5 rounded-2xl lg-pill-brand text-white font-bold text-xs flex items-center justify-center gap-1 press-btn">
                        <Check className="w-3.5 h-3.5 stroke-[2.6]" /><span>{isHi ? 'डिफ़ॉल्ट सेव करें' : 'Save Default'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Inline Collect Remaining Due */}
              {tab === 'preview' && sale.dueAmount > 0 && onCollectPayment && (
                <div className="lg-surface rounded-[20px] p-3 space-y-2">
                  {!showCollect ? (
                    <button type="button" onClick={() => setShowCollect(true)} className="w-full py-2.5 rounded-[14px] lg-pill-emerald text-white font-bold text-xs flex items-center justify-center gap-1.5 press-btn">
                      <Banknote className="w-4 h-4" /><span>{isHi ? `बाकी ${fmt(sale.dueAmount)} जमा करें` : `Collect Due (${fmt(sale.dueAmount)})`}</span>
                    </button>
                  ) : (
                    <form onSubmit={handleCollect} className="space-y-2">
                      <div className="flex gap-2">
                        <input type="number" step="any" min="0.01" max={sale.dueAmount} inputMode="decimal" value={collectAmt} onChange={(e) => setCollectAmt(e.target.value)} className="flex-1 px-3 py-2 rounded-xl lg-input text-sm font-extrabold tabular-nums" />
                        <button type="submit" className="px-4 py-2 rounded-xl lg-pill-emerald text-white text-xs font-bold press-btn">{t.save}</button>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[{ id: 'cash', label: isHi ? 'कैश' : 'Cash', icon: Banknote }, { id: 'upi', label: 'UPI', icon: Smartphone }, { id: 'bank', label: isHi ? 'बैंक' : 'Bank', icon: Landmark }].map((m) => {
                          const Icon = m.icon;
                          return (
                            <button key={m.id} type="button" onClick={() => setCollectMode(m.id)} className={`py-1.5 rounded-xl text-[10.5px] font-bold flex items-center justify-center gap-1 border press-btn ${collectMode === m.id ? 'bg-emerald-500/18 border-emerald-500/40 text-emerald-700 dark:text-emerald-300' : 'lg-input text-ink-secondary'}`}>
                              <Icon className="w-3 h-3" />{m.label}
                            </button>
                          );
                        })}
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>

            {/* Pinned Share Footer */}
            <div className="px-4 py-3 lg-footer-glass space-y-2 shrink-0">
              <div className="grid grid-cols-3 gap-2">
                <button type="button" onClick={() => { triggerHaptic('medium'); shareSaleWhatsAppText({ sale, shop, lang, qrAmountOverride: qrTargetAmount, prefs }); }} className="py-2.5 rounded-[16px] lg-pill-emerald text-white text-[11px] font-bold flex items-center justify-center gap-1 press-btn">
                  <MessageCircle className="w-3.5 h-3.5" /><span>WhatsApp</span>
                </button>
                <button type="button" disabled={Boolean(busy)} onClick={handlePng} className="py-2.5 rounded-[16px] lg-pill-cyan text-white text-[11px] font-bold flex items-center justify-center gap-1 press-btn disabled:opacity-50">
                  <ImageIcon className="w-3.5 h-3.5" /><span>{busy === 'png' ? '...' : 'PNG'}</span>
                </button>
                <button type="button" disabled={Boolean(busy)} onClick={handlePdf} className="py-2.5 rounded-[16px] lg-pill-violet text-white text-[11px] font-bold flex items-center justify-center gap-1 press-btn disabled:opacity-50">
                  <FileText className="w-3.5 h-3.5" /><span>{busy === 'pdf' ? '...' : 'PDF'}</span>
                </button>
              </div>
              {onNewSale && (
                <button type="button" onClick={() => { onClose(); onNewSale(); }} className="w-full py-2.5 rounded-[16px] lg-pill text-ink text-xs font-extrabold flex items-center justify-center gap-1.5 press-btn">
                  <Plus className="w-4 h-4" /><span>{isHi ? 'नया बिल बनाएं' : 'Start New Bill'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </GlassSheet>

      <GlassDialog
        isOpen={showDeleteConfirm && Boolean(sale)}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={() => { setShowDeleteConfirm(false); if (sale) { onDeleteSale?.(sale.id); onClose(); } }}
        type="danger"
        title={isHi ? 'बिल डिलीट करें?' : 'Delete this sale bill?'}
        message={sale ? `${sale.invoiceNo} (${fmt(sale.grandTotal)})` : ''}
        confirmText={t.yesDelete}
        cancelText={t.cancel}
      />
    </>
  );
};
