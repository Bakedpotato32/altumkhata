import React, { useEffect, useState, useMemo, useRef } from 'react';
import {
  X,
  MessageCircle,
  FileText,
  Image as ImageIcon,
  Copy,
  QrCode,
  Camera,
  Trash2,
  SlidersHorizontal,
  Eye,
  Download,
  RotateCcw,
  Check,
  Sparkles,
  Share2,
  PenLine,
  UserCheck,
  Store,
  Calculator,
  ListChecks,
  Calendar,
  Hash,
  Receipt
} from 'lucide-react';
import QRCode from 'qrcode';
import { GlassSheet } from './GlassSheet';
import { GlassDialog } from './GlassDialog';
import { GlassToggle } from './GlassToggle';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { useToast } from './GlassToast';
import { ReceiptPreviewCard } from './ReceiptPreviewCard';
import {
  RECEIPT_STYLES,
  RECEIPT_ACCENTS,
  BADGE_PRESETS,
  STAMP_OPTIONS,
  QR_SIZES,
  QR_FRAMES,
  FONT_VIBES,
  QR_CAPTION_PRESETS,
  FOOTER_PRESETS,
  DEFAULT_RECEIPT_PREFS,
  mergeReceiptPrefs,
  resolveReceiptTheme,
  buildReceiptModel
} from '../utils/receiptModel';
import {
  formatCurrency,
  getUpiUri,
  sendDirectWhatsAppInvoice,
  buildItemizedWhatsAppBill
} from '../utils/whatsapp';
import {
  generateReceiptImage,
  exportReceiptImageAttachment,
  exportReceiptPdf,
  downloadReceiptPng,
  shareReceiptAnyApp,
  isUserCancelError
} from '../utils/receiptGenerator';
import { compressImage } from '../utils/imageCompressor';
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

export const ReceiptModal = ({
  isOpen,
  onClose,
  customer,
  shop,
  transactions = [],
  onUpdateCustomer,
  onUpdateShop
}) => {
  const { lang, t } = useLanguage();
  const { showToast } = useToast();
  const isHi = lang === 'hi';
  const photoInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('preview'); // 'preview' | 'customize'
  const [styleId, setStyleId] = useState(shop?.receiptStyle || 'glass');
  const [prefs, setPrefs] = useState(() => mergeReceiptPrefs(shop?.receiptPrefs));
  const [customNote, setCustomNote] = useState('');
  const [customFooter, setCustomFooter] = useState(shop?.billFooter || '');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');
  const [showBigQr, setShowBigQr] = useState(false);
  const [hdPreview, setHdPreview] = useState(null); // { dataUrl, pixelWidth, pixelHeight } | null
  const [isExporting, setIsExporting] = useState(null); // 'wa' | 'pdf' | 'png' | 'share' | 'hd' | null
  const [errorMessage, setErrorMessage] = useState(null);

  const wasOpenRef = useRef(false);
  const lastCustomerIdRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      const openingNow = !wasOpenRef.current || lastCustomerIdRef.current !== customer?.id;
      if (openingNow) {
        setStyleId(shop?.receiptStyle || 'glass');
        setPrefs(mergeReceiptPrefs(shop?.receiptPrefs));
        setCustomNote('');
        setCustomFooter(shop?.billFooter || '');
        setActiveTab('preview');
        setIsExporting(null);
        setHdPreview(null);
      }
      wasOpenRef.current = true;
      lastCustomerIdRef.current = customer?.id || null;
    } else {
      wasOpenRef.current = false;
      lastCustomerIdRef.current = null;
      setShowBigQr(false);
      setHdPreview(null);
    }
  }, [isOpen, customer?.id, shop?.receiptStyle, shop?.receiptPrefs, shop?.billFooter]);

  const updatePref = (key, value) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
  };

  const activeStyleMeta = useMemo(
    () => RECEIPT_STYLES.find((s) => s.id === styleId) || RECEIPT_STYLES[0],
    [styleId]
  );

  const theme = useMemo(
    () => resolveReceiptTheme(styleId, prefs.accent, prefs),
    [styleId, prefs]
  );

  const model = useMemo(
    () =>
      buildReceiptModel({
        customer,
        shop,
        transactions,
        prefs,
        customNote,
        customFooter,
        appLang: lang
      }),
    [customer, shop, transactions, prefs, customNote, customFooter, lang]
  );

  const hasUpi = Boolean(shop?.upiId && shop.upiId.trim());
  const duePositive = Math.max(0, model?.totals?.due || 0);

  const upiLink = useMemo(() => {
    if (!customer || !hasUpi) return '';
    return getUpiUri({
      upiId: shop.upiId,
      shopName: shop.shopName,
      amount: duePositive
    });
  }, [customer, shop, hasUpi, duePositive]);

  useEffect(() => {
    if (!customer || !isOpen || !hasUpi || !prefs.showQr || duePositive <= 0) {
      setQrCodeDataUrl('');
      return;
    }
    QRCode.toDataURL(upiLink, {
      width: 480,
      margin: 2,
      color: { dark: '#09090b', light: '#ffffff' }
    })
      .then((url) => setQrCodeDataUrl(url))
      .catch(() => setQrCodeDataUrl(''));
  }, [customer, isOpen, hasUpi, prefs.showQr, upiLink, duePositive]);

  const handleCopy = async (text, label) => {
    try {
      await copyTextSafely(text);
      triggerHaptic('success');
      showToast({ message: label, type: 'success' });
    } catch {
      showToast({ message: isHi ? 'कॉपी नहीं हो पाया' : 'Could not copy', type: 'error' });
    }
  };

  const handlePickCustomerPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !customer || !onUpdateCustomer) return;
    try {
      triggerHaptic('light');
      const base64 = await compressImage(file, 240, 0.72);
      onUpdateCustomer(customer.id, { photo: base64 });
      updatePref('showCustomerPhoto', true);
      showToast({
        message: isHi ? 'कस्टमर फ़ोटो सेव हो गई!' : 'Customer photo saved!',
        type: 'success'
      });
    } catch {
      showToast({
        message: isHi ? 'फ़ोटो लोड नहीं हुई।' : 'Could not load image.',
        type: 'error'
      });
    }
    e.target.value = '';
  };

  const handleRemoveCustomerPhoto = () => {
    if (!customer || !onUpdateCustomer) return;
    triggerHaptic('medium');
    onUpdateCustomer(customer.id, { photo: null });
    showToast({
      message: isHi ? 'फ़ोटो हट गई' : 'Photo removed',
      type: 'info'
    });
  };

  const handleSaveDefaults = () => {
    if (!onUpdateShop) return;
    triggerHaptic('success');
    onUpdateShop({
      receiptStyle: styleId,
      receiptPrefs: prefs,
      billFooter: customFooter.trim()
    });
    showToast({
      message: isHi ? 'ये डिज़ाइन डिफ़ॉल्ट सेव हो गया!' : 'Saved as default receipt style!',
      type: 'success'
    });
  };

  const handleResetDefaults = () => {
    triggerHaptic('selection');
    setStyleId('minimal');
    setPrefs({ ...DEFAULT_RECEIPT_PREFS });
    setCustomNote('');
    setCustomFooter(shop?.billFooter || '');
    showToast({
      message: isHi ? 'डिफ़ॉल्ट सेटिंग्स लग गईं' : 'Reset to defaults',
      type: 'info'
    });
  };

  const handleInspectHdImage = async () => {
    if (!model) return;
    setIsExporting('hd');
    triggerHaptic('light');
    try {
      const rendered = await generateReceiptImage({ model, theme, qrCodeDataUrl });
      setHdPreview(rendered);
    } catch (err) {
      setErrorMessage((isHi ? 'प्रीव्यू बनाने में प्रॉब्लम: ' : 'Preview failed: ') + (err?.message || ''));
    } finally {
      setIsExporting(null);
    }
  };

  const handleSharePhoto = async () => {
    if (!model) return;
    setIsExporting('wa');
    triggerHaptic('heavy');
    try {
      await exportReceiptImageAttachment({
        model,
        theme,
        qrCodeDataUrl,
        filename: `${customer.name}_Khata_Slip.png`,
        customer,
        shop,
        transactions,
        lang: model.rLang
      });
    } catch (err) {
      if (!isUserCancelError(err)) {
        setErrorMessage((isHi ? 'फ़ोटो बिल शेयर में प्रॉब्लम: ' : 'Image share failed: ') + (err?.message || ''));
      }
    } finally {
      setIsExporting(null);
    }
  };

  const handleShareAny = async () => {
    if (!model) return;
    setIsExporting('share');
    triggerHaptic('medium');
    try {
      await shareReceiptAnyApp({ model, theme, qrCodeDataUrl, customer, shop, lang: model.rLang });
    } catch (err) {
      if (!isUserCancelError(err)) {
        setErrorMessage((isHi ? 'शेयर में प्रॉब्लम: ' : 'Share failed: ') + (err?.message || ''));
      }
    } finally {
      setIsExporting(null);
    }
  };

  const handleSavePng = async () => {
    if (!model) return;
    setIsExporting('png');
    triggerHaptic('selection');
    try {
      const res = await downloadReceiptPng({ model, theme, qrCodeDataUrl, customer, shop, lang: model.rLang });
      showToast({
        message:
          res.savedTo === 'Documents'
            ? isHi ? 'PNG Documents में सेव हो गई!' : 'PNG saved to Documents!'
            : isHi ? 'PNG डाउनलोड हो गई!' : 'PNG saved!',
        type: 'success'
      });
    } catch (err) {
      if (!isUserCancelError(err)) {
        setErrorMessage((isHi ? 'PNG सेव में प्रॉब्लम: ' : 'Save PNG failed: ') + (err?.message || ''));
      }
    } finally {
      setIsExporting(null);
    }
  };

  const handleExportPdf = async () => {
    if (!model) return;
    setIsExporting('pdf');
    triggerHaptic('selection');
    try {
      await exportReceiptPdf({
        model,
        theme,
        qrCodeDataUrl,
        filename: `${customer.name}_Khata_Bill.pdf`,
        customer,
        shop,
        lang: model.rLang
      });
    } catch (err) {
      if (!isUserCancelError(err)) {
        setErrorMessage((isHi ? 'PDF बनाने में प्रॉब्लम: ' : 'PDF failed: ') + (err?.message || ''));
      }
    } finally {
      setIsExporting(null);
    }
  };

  const handleDirectTextInvoice = () => {
    triggerHaptic('success');
    sendDirectWhatsAppInvoice({ customer, shop, transactions, lang: model?.rLang || lang });
  };

  const busy = Boolean(isExporting);
  const footerPresetList = FOOTER_PRESETS[model?.rLang || lang] || FOOTER_PRESETS.hi;

  return (
    <>
      {/* Hidden photo picker for attaching/updating customer photo directly from receipt */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        onChange={handlePickCustomerPhoto}
        className="hidden"
      />

      <GlassSheet
        isOpen={isOpen && Boolean(customer)}
        onClose={onClose}
        maxWidth="max-w-lg"
        zIndex={9994}
        height="h-[93dvh]"
        maxHeight="max-h-[93dvh]"
      >
        {customer && model && (
          <div className="flex flex-col flex-1 min-h-0">
            {/* Sheet Header */}
            <div className="px-4 py-2.5 border-b border-glass flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="font-extrabold text-ink text-[15.5px] leading-tight truncate flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                  <span>{isHi ? 'रसीद स्टूडियो' : 'Receipt Studio'}</span>
                </h3>
                <p className="text-[11px] text-ink-muted truncate mt-0.5">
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

            {/* Preview / Customize Switch */}
            <div className="px-4 pt-2.5 pb-1.5 shrink-0">
              <GlassSegmentedControl
                layoutId="receipt-studio-tab"
                size="sm"
                value={activeTab}
                onChange={setActiveTab}
                options={[
                  { value: 'preview', label: isHi ? 'प्रीव्यू देखें' : 'Preview', icon: Eye },
                  { value: 'customize', label: isHi ? 'कस्टमाइज़ करें' : 'Customize', icon: SlidersHorizontal }
                ]}
              />
            </div>

            {/* Scrollable Body */}
            <div className="px-4 py-2 space-y-3 overflow-y-auto no-scrollbar flex-1 min-h-0">
              {activeTab === 'preview' ? (
                <>
                  {/* Quick Style Strip */}
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {RECEIPT_STYLES.map((st) => {
                      const active = styleId === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            triggerHaptic('selection');
                            setStyleId(st.id);
                          }}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap press-btn shrink-0 border ${
                            active
                              ? st.id === 'mono'
                                ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                                : 'lg-pill-brand text-white border-transparent'
                              : 'lg-pill text-ink-secondary'
                          }`}
                        >
                          {isHi ? st.labelHi : st.labelEn}
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick Mode + Accent Row */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    {model.totals.totalCount > 0 ? (
                      <div className="inline-flex rounded-full lg-pill p-0.5 gap-0.5">
                        {[
                          { id: 'full', label: isHi ? 'पूरा हिसाब' : 'Statement' },
                          { id: 'latest', label: isHi ? 'ताज़ा एंट्री' : 'Last Entry' }
                        ].map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              triggerHaptic('selection');
                              updatePref('mode', m.id);
                            }}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold whitespace-nowrap transition-colors ${
                              prefs.mode === m.id
                                ? 'bg-blue-600 text-white shadow-sm'
                                : 'text-ink-secondary'
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    ) : <span />}

                    {activeStyleMeta.supportsAccent && (
                      <div className="flex items-center gap-1.5">
                        {RECEIPT_ACCENTS.map((acc) => {
                          const selected = prefs.accent === acc.id;
                          return (
                            <button
                              key={acc.id}
                              type="button"
                              onClick={() => {
                                triggerHaptic('selection');
                                updatePref('accent', acc.id);
                              }}
                              aria-label={acc.labelEn}
                              className={`w-6 h-6 rounded-full press-btn border-2 transition-transform ${
                                selected ? 'scale-110 border-white shadow-md ring-2 ring-blue-500/40' : 'border-white/60 opacity-80'
                              }`}
                              style={{ background: acc.swatch }}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Full-Fidelity Live Receipt Preview */}
                  <ReceiptPreviewCard
                    model={model}
                    theme={theme}
                    qrCodeDataUrl={qrCodeDataUrl}
                    onTapQr={() => {
                      triggerHaptic('light');
                      setShowBigQr(true);
                    }}
                    onCopyUpi={() =>
                      handleCopy(shop.upiId, isHi ? 'UPI ID कॉपी हो गई!' : 'UPI ID copied!')
                    }
                    onTapAddPhoto={
                      !customer.photo && onUpdateCustomer
                        ? () => photoInputRef.current?.click()
                        : undefined
                    }
                  />

                  {/* Verify Exact Rendered PNG */}
                  <button
                    type="button"
                    onClick={handleInspectHdImage}
                    disabled={busy}
                    className="w-full py-2.5 rounded-2xl lg-input text-ink-secondary font-bold text-[11px] flex items-center justify-center gap-1.5 press-btn"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                    <span>
                      {isExporting === 'hd'
                        ? isHi ? 'HD फ़ोटो बन रही है...' : 'Rendering HD PNG...'
                        : isHi ? 'असली WhatsApp HD फ़ोटो चेक करें' : 'Inspect exact WhatsApp HD image'}
                    </span>
                  </button>
                </>
              ) : (
                /* ══ CUSTOMIZE TAB ══ */
                <div className="space-y-3 pb-2">
                  {/* 1. Style Picker Cards */}
                  <section className="lg-surface rounded-[22px] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-ink flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                        {isHi ? 'बिल डिज़ाइन' : 'Receipt Style'}
                      </span>
                      <span className="text-[10px] font-bold text-ink-muted">
                        {RECEIPT_STYLES.length} {isHi ? 'थीम' : 'themes'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {RECEIPT_STYLES.map((st) => {
                        const active = styleId === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              triggerHaptic('selection');
                              setStyleId(st.id);
                            }}
                            className={`px-2.5 py-2 rounded-2xl text-left press-btn border ${
                              active
                                ? st.id === 'mono'
                                  ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                                  : 'bg-gradient-to-r from-blue-600/15 to-indigo-600/15 border-blue-500/50 shadow-sm'
                                : 'lg-input'
                            }`}
                          >
                            <div
                              className={`text-[11px] font-extrabold truncate ${
                                active ? (st.id === 'mono' ? 'text-white' : 'text-blue-600 dark:text-sky-300') : 'text-ink'
                              }`}
                            >
                              {isHi ? st.labelHi : st.labelEn}
                            </div>
                            <div
                              className={`text-[9px] truncate mt-0.5 ${
                                active && st.id === 'mono' ? 'text-zinc-300' : 'text-ink-muted'
                              }`}
                            >
                              {isHi ? st.descHi : st.descEn}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {activeStyleMeta.supportsAccent ? (
                      <div className="pt-1">
                        <span className="block text-[10px] font-bold text-ink-muted mb-1.5">
                          {isHi ? 'कलर थीम' : 'Accent Color'}
                        </span>
                        <div className="grid grid-cols-4 gap-1.5">
                          {RECEIPT_ACCENTS.map((acc) => {
                            const selected = prefs.accent === acc.id;
                            return (
                              <button
                                key={acc.id}
                                type="button"
                                onClick={() => {
                                  triggerHaptic('selection');
                                  updatePref('accent', acc.id);
                                }}
                                className={`p-1.5 rounded-xl border text-center press-btn ${
                                  selected ? 'border-blue-500 bg-blue-500/10' : 'lg-input'
                                }`}
                              >
                                <div
                                  className="h-5 rounded-lg w-full mb-1"
                                  style={{ background: acc.swatch }}
                                />
                                <div className="text-[9.5px] font-bold text-ink truncate">
                                  {isHi ? acc.labelHi : acc.labelEn}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <p className="text-[10px] font-semibold text-ink-muted px-0.5">
                        {isHi
                          ? 'मोनोक्रोम और थर्मल बिल शुद्ध प्रिंट-फ्रेंडली शेड में रहते हैं।'
                          : 'Monochrome and Thermal stay crisp & ink-friendly.'}
                      </p>
                    )}
                  </section>

                  {/* 2. Customer Profile Photo */}
                  <section className="lg-surface rounded-[22px] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-ink flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5 text-indigo-600" />
                        {isHi ? 'कस्टमर की फ़ोटो' : 'Customer Profile Photo'}
                      </span>
                      {customer.photo && (
                        <span className="text-[9.5px] font-bold text-emerald-600 dark:text-emerald-400">
                          {isHi ? 'सेव है ✓' : 'Saved ✓'}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      {customer.photo ? (
                        <img
                          src={customer.photo}
                          alt={customer.name}
                          className={`w-13 h-13 rounded-2xl object-cover border border-white/70 shrink-0 ${
                            theme.photoGrayscale ? 'grayscale contrast-115' : ''
                          }`}
                        />
                      ) : (
                        <div className="w-13 h-13 rounded-2xl lg-pill-brand text-white font-black text-lg flex items-center justify-center shrink-0">
                          {(Array.from(customer.name.trim())[0] || 'C').toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <p className="text-[10px] text-ink-muted leading-snug">
                          {customer.photo
                            ? isHi
                              ? 'मोनोक्रोम/थर्मल में फ़ोटो ऑटो B&W हो जाएगी।'
                              : 'Auto-converts to crisp B&W on Monochrome & Thermal.'
                            : isHi
                            ? 'फ़ोटो जोड़ने पर कार्ड और हर बिल में दिखेगी।'
                            : 'Saved photos show on the card and every receipt.'}
                        </p>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {onUpdateCustomer && (
                            <button
                              type="button"
                              onClick={() => photoInputRef.current?.click()}
                              className="px-2.5 py-1 rounded-full lg-pill-brand text-white text-[10px] font-bold flex items-center gap-1 press-btn"
                            >
                              <Camera className="w-3 h-3" />
                              <span>
                                {customer.photo
                                  ? isHi ? 'बदलें' : 'Change'
                                  : isHi ? 'फ़ोटो जोड़ें' : 'Add Photo'}
                              </span>
                            </button>
                          )}
                          {customer.photo && onUpdateCustomer && (
                            <button
                              type="button"
                              onClick={handleRemoveCustomerPhoto}
                              className="px-2.5 py-1 rounded-full bg-rose-500/12 text-rose-600 text-[10px] font-bold flex items-center gap-1 press-btn"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>{isHi ? 'हटाएं' : 'Remove'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <GlassToggle
                      icon={UserCheck}
                      checked={prefs.showCustomerPhoto}
                      onChange={(v) => updatePref('showCustomerPhoto', v)}
                      label={isHi ? 'रसीद पर कस्टमर फ़ोटो / अक्षर दिखाएं' : 'Show customer photo / avatar'}
                    />
                  </section>

                  {/* 3. Layout, Language & Entries */}
                  <section className="lg-surface rounded-[22px] p-3.5 space-y-2.5">
                    <div>
                      <span className="block text-[10px] font-bold text-ink-muted mb-1">
                        {isHi ? 'रसीद का टाइप' : 'Receipt Mode'}
                      </span>
                      <GlassSegmentedControl
                        layoutId="receipt-mode-seg"
                        size="sm"
                        value={prefs.mode}
                        onChange={(v) => updatePref('mode', v)}
                        options={[
                          { value: 'full', label: isHi ? 'पूरा हिसाब' : 'Full Statement' },
                          { value: 'latest', label: isHi ? 'सिर्फ़ ताज़ा एंट्री' : 'Last Entry Slip' }
                        ]}
                      />
                    </div>

                    <div>
                      <span className="block text-[10px] font-bold text-ink-muted mb-1">
                        {isHi ? 'रसीद की भाषा' : 'Bill Language'}
                      </span>
                      <GlassSegmentedControl
                        layoutId="receipt-lang-seg"
                        size="sm"
                        value={prefs.langOverride}
                        onChange={(v) => updatePref('langOverride', v)}
                        options={[
                          { value: 'auto', label: isHi ? 'ऑटो' : 'Auto' },
                          { value: 'hi', label: 'हिन्दी' },
                          { value: 'en', label: 'English' }
                        ]}
                      />
                    </div>

                    {prefs.mode === 'full' && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-ink-muted">
                          {isHi ? 'कितनी एंट्री दिखाएं' : 'Entries shown'}
                        </span>
                        <div className="flex gap-1">
                          {[
                            { val: 5, label: '5' },
                            { val: 10, label: '10' },
                            { val: 20, label: '20' },
                            { val: 0, label: t.filterAll }
                          ].map((opt) => (
                            <button
                              key={opt.val}
                              type="button"
                              onClick={() => {
                                triggerHaptic('selection');
                                updatePref('periodLimit', opt.val);
                              }}
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold press-btn ${
                                prefs.periodLimit === opt.val ? 'lg-pill-brand text-white' : 'lg-pill text-ink-secondary'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <span className="block text-[10px] font-bold text-ink-muted mb-1">
                        {isHi ? 'साइज / स्पेसिंग' : 'Density'}
                      </span>
                      <GlassSegmentedControl
                        layoutId="receipt-density-seg"
                        size="sm"
                        value={prefs.density}
                        onChange={(v) => updatePref('density', v)}
                        options={[
                          { value: 'comfortable', label: isHi ? 'बड़ा व खुला' : 'Comfortable' },
                          { value: 'compact', label: isHi ? 'कॉम्पैक्ट' : 'Compact' }
                        ]}
                      />
                    </div>
                  </section>

                  {/* 4. QR Code Studio & Style Details */}
                  <section className="lg-surface rounded-[22px] p-3.5 space-y-3">
                    <span className="block text-xs font-extrabold text-ink flex items-center gap-1.5">
                      <QrCode className="w-3.5 h-3.5 text-indigo-600" />
                      {isHi ? 'QR कोड और टाइपोग्राफी' : 'QR Studio & Look'}
                    </span>

                    <div>
                      <span className="block text-[10px] font-bold text-ink-muted mb-1">
                        {isHi ? 'QR कोड साइज़' : 'QR Code Size'}
                      </span>
                      <GlassSegmentedControl
                        size="sm"
                        value={prefs.qrSize}
                        onChange={(v) => updatePref('qrSize', v)}
                        options={QR_SIZES.map((s) => ({ value: s.id, label: isHi ? s.labelHi : s.labelEn }))}
                      />
                    </div>

                    <div>
                      <span className="block text-[10px] font-bold text-ink-muted mb-1">
                        {isHi ? 'QR फ़्रेम स्टाइल' : 'QR Frame Style'}
                      </span>
                      <GlassSegmentedControl
                        size="sm"
                        value={prefs.qrFrame}
                        onChange={(v) => updatePref('qrFrame', v)}
                        options={QR_FRAMES.map((f) => ({ value: f.id, label: isHi ? f.labelHi : f.labelEn }))}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="block text-[10px] font-bold text-ink-muted mb-1">
                          {isHi ? 'हेडर लेआउट' : 'Header Align'}
                        </span>
                        <GlassSegmentedControl
                          size="sm"
                          value={prefs.headerAlign}
                          onChange={(v) => updatePref('headerAlign', v)}
                          options={[
                            { value: 'split', label: isHi ? 'साइड' : 'Split' },
                            { value: 'centered', label: isHi ? 'सेंटर' : 'Center' }
                          ]}
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold text-ink-muted mb-1">
                          {isHi ? 'कोने / बॉर्डर' : 'Corners'}
                        </span>
                        <GlassSegmentedControl
                          size="sm"
                          value={prefs.corners}
                          onChange={(v) => updatePref('corners', v)}
                          options={[
                            { value: 'rounded', label: isHi ? 'गोल' : 'Soft' },
                            { value: 'sharp', label: isHi ? 'शार्प' : 'Sharp' }
                          ]}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="block text-[10px] font-bold text-ink-muted mb-1">
                          {isHi ? 'फ़ॉन्ट स्टाइल' : 'Font Vibe'}
                        </span>
                        <GlassSegmentedControl
                          size="sm"
                          value={prefs.fontVibe}
                          onChange={(v) => updatePref('fontVibe', v)}
                          options={FONT_VIBES.map((f) => ({ value: f.id, label: isHi ? f.labelHi : f.labelEn }))}
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold text-ink-muted mb-1">
                          {isHi ? 'रुपये चिह्न' : 'Currency'}
                        </span>
                        <GlassSegmentedControl
                          size="sm"
                          value={prefs.currencyStyle}
                          onChange={(v) => updatePref('currencyStyle', v)}
                          options={[
                            { value: 'symbol', label: '₹' },
                            { value: 'rs', label: 'Rs.' }
                          ]}
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block text-[10px] font-bold text-ink-muted mb-1">
                        {isHi ? 'स्टैम्प / मुहर (Stamp)' : 'Status Stamp'}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {STAMP_OPTIONS.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => updatePref('stamp', st.id)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold press-btn ${
                              prefs.stamp === st.id ? 'lg-pill-brand text-white' : 'lg-pill text-ink-secondary'
                            }`}
                          >
                            {isHi ? st.labelHi : st.labelEn}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-ink-muted mb-1">
                        {isHi ? 'बिल बैज / टैग (जैसे: CASH MEMO)' : 'Receipt Badge Label'}
                      </label>
                      <input
                        type="text"
                        value={prefs.badgeText}
                        onChange={(e) => updatePref('badgeText', e.target.value)}
                        placeholder={isHi ? 'वैकल्पिक (जैसे: टैक्स इनवॉइस)' : 'Optional (e.g. TAX INVOICE)'}
                        className="w-full px-3 py-2 rounded-2xl lg-input text-xs font-semibold"
                      />
                      <div className="flex gap-1 flex-wrap mt-1.5">
                        {(BADGE_PRESETS[model?.rLang || lang] || BADGE_PRESETS.en).map((b, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => updatePref('badgeText', b)}
                            className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold press-btn ${
                              prefs.badgeText === b ? 'lg-pill-brand text-white' : 'lg-pill text-ink-secondary'
                            }`}
                          >
                            {b || (isHi ? 'कोई नहीं' : 'None')}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-ink-muted mb-1">
                        {isHi ? 'QR के नीचे का मैसेज' : 'QR Payment Caption'}
                      </label>
                      <input
                        type="text"
                        value={prefs.qrCaption}
                        onChange={(e) => updatePref('qrCaption', e.target.value)}
                        placeholder={model.labels.scanToPay}
                        className="w-full px-3 py-2 rounded-2xl lg-input text-xs font-semibold"
                      />
                      <div className="flex gap-1 flex-wrap mt-1.5">
                        {(QR_CAPTION_PRESETS[model?.rLang || lang] || QR_CAPTION_PRESETS.en).map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => updatePref('qrCaption', c)}
                            className="px-2 py-0.5 rounded-full lg-pill text-[9.5px] font-bold text-ink-secondary press-btn"
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* 5. Show / Hide Details */}
                  <section className="lg-surface rounded-[22px] p-3.5 space-y-2">
                    <span className="block text-xs font-extrabold text-ink pb-0.5">
                      {isHi ? 'रसीद में क्या-क्या दिखे' : 'Sections & Details'}
                    </span>

                    <GlassToggle
                      icon={Store}
                      checked={prefs.showShopLogo}
                      onChange={(v) => updatePref('showShopLogo', v)}
                      label={isHi ? 'दुकान का लोगो / आइकन' : 'Shop logo / icon'}
                    />
                    <GlassToggle
                      checked={prefs.showShopInfo}
                      onChange={(v) => updatePref('showShopInfo', v)}
                      label={isHi ? 'दुकान का फ़ोन व एड्रेस' : 'Shop phone & address'}
                    />
                    <GlassToggle
                      checked={prefs.showTime}
                      onChange={(v) => updatePref('showTime', v)}
                      label={isHi ? 'तारीख के साथ समय दिखाएं' : 'Show timestamp'}
                    />
                    <GlassToggle
                      checked={prefs.showUpiId}
                      onChange={(v) => updatePref('showUpiId', v)}
                      label={isHi ? 'QR के नीचे UPI ID लिखें' : 'Show UPI ID text'}
                    />
                    <GlassToggle
                      checked={prefs.showAppsLine}
                      onChange={(v) => updatePref('showAppsLine', v)}
                      label={isHi ? 'GPay • PhonePe लाइन' : 'Show UPI apps line'}
                    />
                    {prefs.mode === 'full' && (
                      <>
                        <GlassToggle
                          icon={Calculator}
                          checked={prefs.showMathBar}
                          onChange={(v) => updatePref('showMathBar', v)}
                          label={isHi ? 'आसान गणित लाइन (उधार − जमा = बाकी)' : 'Visual math bar (Given − Paid = Due)'}
                        />
                        <GlassToggle
                          checked={prefs.showRunningBal}
                          onChange={(v) => updatePref('showRunningBal', v)}
                          label={isHi ? 'हर लाइन के बाद नया बैलेंस (→ ₹)' : 'Running balance per row'}
                        />
                        <GlassToggle
                          icon={ListChecks}
                          checked={prefs.showItems}
                          onChange={(v) => updatePref('showItems', v)}
                          label={isHi ? 'आइटम लिस्ट (qty × rate)' : 'Itemized breakdown'}
                        />
                        <GlassToggle
                          checked={prefs.showNotes}
                          onChange={(v) => updatePref('showNotes', v)}
                          label={isHi ? 'एंट्री के नोट दिखाएं' : 'Entry notes'}
                        />
                        <GlassToggle
                          checked={prefs.showPaymentMode}
                          onChange={(v) => updatePref('showPaymentMode', v)}
                          label={isHi ? 'पेमेंट मोड (CASH / UPI)' : 'Payment mode badge'}
                        />
                        <GlassToggle
                          checked={prefs.showEarlierSummary}
                          onChange={(v) => updatePref('showEarlierSummary', v)}
                          label={isHi ? 'पुरानी एंट्री का पिछला बैलेंस' : 'Earlier balance summary row'}
                        />
                        <GlassToggle
                          checked={prefs.showLegend}
                          onChange={(v) => updatePref('showLegend', v)}
                          label={isHi ? 'तीर का मतलब (↑ उधार / ↓ जमा)' : 'Icon legend (↑ due / ↓ paid)'}
                        />
                      </>
                    )}
                    <GlassToggle
                      icon={Calendar}
                      checked={prefs.showDueDate}
                      onChange={(v) => updatePref('showDueDate', v)}
                      label={isHi ? 'पेमेंट डेट बैज' : 'Due date badge'}
                    />
                    <GlassToggle
                      checked={prefs.showCreditBar}
                      onChange={(v) => updatePref('showCreditBar', v)}
                      label={isHi ? 'उधार लिमिट बार' : 'Credit limit progress bar'}
                    />
                    <GlassToggle
                      icon={Hash}
                      checked={prefs.showReceiptNo}
                      onChange={(v) => updatePref('showReceiptNo', v)}
                      label={isHi ? 'पर्ची नंबर (#AK-...)' : 'Receipt number'}
                    />
                    <GlassToggle
                      icon={PenLine}
                      checked={prefs.showSignature}
                      onChange={(v) => updatePref('showSignature', v)}
                      label={isHi ? 'दुकानदार हस्ताक्षर लाइन' : 'Signature line'}
                    />
                    {hasUpi ? (
                      <GlassToggle
                        icon={QrCode}
                        checked={prefs.showQr}
                        onChange={(v) => updatePref('showQr', v)}
                        label={isHi ? 'UPI पेमेंट QR कोड' : 'UPI payment QR code'}
                      />
                    ) : (
                      <p className="text-[10px] font-semibold text-ink-muted px-2">
                        {t.noUpiConfigured}
                      </p>
                    )}
                  </section>

                  {/* 5. Custom Note & Footer Message */}
                  <section className="lg-surface rounded-[22px] p-3.5 space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-ink-muted mb-1">
                        {isHi ? 'सिर्फ़ इस बिल के लिए खास नोट (ऑप्शनल)' : 'One-off note for this bill (optional)'}
                      </label>
                      <input
                        type="text"
                        value={customNote}
                        onChange={(e) => setCustomNote(e.target.value)}
                        placeholder={isHi ? 'जैसे: कल सुबह पेमेंट भेज देना जी' : 'e.g. Please clear before Friday'}
                        className="w-full px-3 py-2 rounded-2xl lg-input text-xs font-semibold"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-ink-muted mb-1">
                        {isHi ? 'नीचे का फ़ुटर मैसेज' : 'Footer message'}
                      </label>
                      <input
                        type="text"
                        value={customFooter}
                        onChange={(e) => setCustomFooter(e.target.value)}
                        placeholder={model.labels.defaultFooter}
                        className="w-full px-3 py-2 rounded-2xl lg-input text-xs font-semibold"
                      />
                      <div className="flex gap-1.5 flex-wrap mt-1.5">
                        {footerPresetList.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => {
                              triggerHaptic('selection');
                              setCustomFooter(preset);
                            }}
                            className="px-2 py-0.5 rounded-full lg-pill text-[9.5px] font-bold text-ink-secondary press-btn"
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* 6. Save as Default / Reset */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleResetDefaults}
                      className="py-2.5 rounded-2xl lg-pill text-ink-secondary font-bold text-[11px] flex items-center justify-center gap-1.5 press-btn"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{isHi ? 'रीसेट' : 'Reset'}</span>
                    </button>
                    {onUpdateShop && (
                      <button
                        type="button"
                        onClick={handleSaveDefaults}
                        className="py-2.5 rounded-2xl lg-pill-brand text-white font-bold text-[11px] flex items-center justify-center gap-1.5 press-btn"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                        <span>{isHi ? 'डिफ़ॉल्ट सेव करें' : 'Save as Default'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Pinned Action Hub */}
            <div className="p-3.5 lg-footer-glass space-y-2 shrink-0">
              <button
                type="button"
                onClick={handleSharePhoto}
                disabled={busy}
                className="w-full py-3 rounded-[18px] lg-pill-emerald text-white font-bold text-xs flex items-center justify-center gap-2 glass-sheen press-btn disabled:opacity-60"
              >
                <MessageCircle className="w-4.5 h-4.5 fill-current" />
                <span>
                  {isExporting === 'wa'
                    ? t.billCreating
                    : isHi ? 'WhatsApp पर HD फ़ोटो बिल भेजें' : 'Send HD Photo Bill on WhatsApp'}
                </span>
              </button>

              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={handleDirectTextInvoice}
                  disabled={busy}
                  className="py-2 rounded-[14px] lg-pill text-emerald-600 dark:text-emerald-300 font-bold text-[10.5px] flex items-center justify-center gap-1 press-btn"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{isHi ? 'टेक्स्ट' : 'Text'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={busy}
                  className="py-2 rounded-[14px] lg-pill text-indigo-600 dark:text-indigo-300 font-bold text-[10.5px] flex items-center justify-center gap-1 press-btn"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{isExporting === 'pdf' ? '...' : 'PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSavePng}
                  disabled={busy}
                  className="py-2 rounded-[14px] lg-pill text-teal-600 dark:text-teal-300 font-bold text-[10.5px] flex items-center justify-center gap-1 press-btn"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isExporting === 'png' ? '...' : 'PNG'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      buildItemizedWhatsAppBill({ customer, shop, transactions, lang: model.rLang }),
                      isHi ? 'बिल टेक्स्ट कॉपी हो गया!' : 'Bill text copied!'
                    )
                  }
                  disabled={busy}
                  className="py-2 rounded-[14px] lg-pill text-ink-secondary font-bold text-[10.5px] flex items-center justify-center gap-1 press-btn"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{isHi ? 'कॉपी' : 'Copy'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </GlassSheet>

      {/* Exact Rendered HD PNG Inspection Modal */}
      <GlassSheet
        isOpen={Boolean(hdPreview)}
        onClose={() => setHdPreview(null)}
        maxWidth="max-w-lg"
        zIndex={99995}
        height="h-[90dvh]"
        maxHeight="max-h-[90dvh]"
      >
        {hdPreview && (
          <div className="flex flex-col flex-1 min-h-0">
            <div className="px-4 py-2.5 border-b border-glass flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-sm font-extrabold text-ink">
                  {isHi ? 'असली HD इमेज प्रीव्यू' : 'Exact HD Share Preview'}
                </h3>
                <p className="text-[10px] text-ink-muted tabular-nums">
                  {hdPreview.pixelWidth} × {hdPreview.pixelHeight} px • PNG
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHdPreview(null)}
                className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink-secondary press-btn"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto p-3 bg-slate-900/5 dark:bg-black/30">
              <img
                src={hdPreview.dataUrl}
                alt="Generated Receipt"
                className="w-full h-auto rounded-2xl shadow-lg block"
              />
            </div>
            <div className="p-3 lg-footer-glass grid grid-cols-3 gap-2 shrink-0">
              <button
                type="button"
                onClick={handleSharePhoto}
                disabled={busy}
                className="py-2.5 rounded-2xl lg-pill-emerald text-white font-bold text-[11px] flex items-center justify-center gap-1 press-btn"
              >
                <MessageCircle className="w-3.5 h-3.5 fill-current" />
                <span>WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={handleShareAny}
                disabled={busy}
                className="py-2.5 rounded-2xl lg-pill-brand text-white font-bold text-[11px] flex items-center justify-center gap-1 press-btn"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{isHi ? 'शेयर' : 'Share'}</span>
              </button>
              <button
                type="button"
                onClick={handleSavePng}
                disabled={busy}
                className="py-2.5 rounded-2xl lg-pill text-ink font-bold text-[11px] flex items-center justify-center gap-1 press-btn"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isHi ? 'सेव' : 'Save'}</span>
              </button>
            </div>
          </div>
        )}
      </GlassSheet>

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
              {formatCurrency(duePositive)}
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
