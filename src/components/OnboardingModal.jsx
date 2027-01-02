import React, { useEffect, useRef, useState } from 'react';
import {
  ShoppingBasket,
  Pill,
  Wrench,
  Milk,
  Shirt,
  Store,
  Camera,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Sun,
  Moon,
  QrCode,
  User,
  MapPin,
  Check,
  X,
  AlertCircle,
  ShieldCheck,
  Wallet
} from 'lucide-react';
import { fireConfetti } from '../utils/confetti';
import { RECEIPT_STYLES, ReceiptStylePreview } from './ReceiptStylePreview';
import { SHOP_TYPE_PRESETS } from '../context/KhataContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useBackHandler } from '../utils/backHandler';
import { compressImage } from '../utils/imageCompressor';
import { formatCurrency } from '../utils/whatsapp';
import { triggerHaptic } from '../utils/haptics';
import { MOTION_TIMING } from '../utils/motion';

const SHOP_TYPE_META = [
  { key: 'kirana', icon: ShoppingBasket, accent: 'from-blue-600 to-indigo-600', shortHi: 'किराना', shortEn: 'Kirana' },
  { key: 'medical', icon: Pill, accent: 'from-emerald-500 to-teal-600', shortHi: 'मेडिकल', shortEn: 'Medical' },
  { key: 'hardware', icon: Wrench, accent: 'from-amber-500 to-orange-600', shortHi: 'हार्डवेयर', shortEn: 'Hardware' },
  { key: 'dairy', icon: Milk, accent: 'from-sky-500 to-cyan-600', shortHi: 'डेयरी', shortEn: 'Dairy' },
  { key: 'clothing', icon: Shirt, accent: 'from-rose-500 to-pink-600', shortHi: 'कपड़े', shortEn: 'Clothing' },
  { key: 'general', icon: Store, accent: 'from-violet-600 to-purple-600', shortHi: 'जनरल', shortEn: 'General' }
];

const LIMIT_CHIPS = [1000, 3000, 5000, 10000, 20000];
const TOTAL_STEPS = 3;

const cleanIndianPhone = (raw) => {
  let digits = String(raw || '').replace(/[^\d]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, 10);
};

/**
 * Completely redesigned 3-step Liquid Glass first-time setup wizard.
 * - ZERO AnimatePresence mode="wait" or layoutId — Step 2 & Step 3 are
 *   guaranteed to mount and animate smoothly on every Android WebView.
 * - Pinned progress header & CTA footer keep buttons accessible even when
 *   the Android keyboard is open.
 */
export const OnboardingModal = ({ isOpen, onComplete }) => {
  const { lang, setLang } = useLanguage();
  const { themeMode, setThemeMode, isDark } = useTheme();
  const isHi = lang === 'hi';

  const [mounted, setMounted] = useState(Boolean(isOpen));
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1); // 1 = forward, -1 = back

  const [shopType, setShopType] = useState('kirana');
  const [shopName, setShopName] = useState('');
  const [phone, setPhone] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [address, setAddress] = useState('');
  const [logo, setLogo] = useState(null);
  const [defaultCreditLimit, setDefaultCreditLimit] = useState(3000);
  const [receiptStyle, setReceiptStyle] = useState('glass');
  const [errors, setErrors] = useState({});
  const [shakeErr, setShakeErr] = useState(false);

  const scrollBodyRef = useRef(null);
  const enterRafRef = useRef(null);
  const exitTimerRef = useRef(null);
  const shakeTimerRef = useRef(null);

  // Deterministic mount/exit lifecycle (never leaves a stuck full-screen blocker)
  useEffect(() => {
    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    if (enterRafRef.current) cancelAnimationFrame(enterRafRef.current);

    if (isOpen) {
      setMounted(true);
      enterRafRef.current = requestAnimationFrame(() => {
        enterRafRef.current = requestAnimationFrame(() => setVisible(true));
      });
    } else {
      setVisible(false);
      exitTimerRef.current = setTimeout(() => setMounted(false), MOTION_TIMING.onboardingExitMs);
    }

    return () => {
      if (enterRafRef.current) cancelAnimationFrame(enterRafRef.current);
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    };
  }, [isOpen]);

  // Reset scroll to top on step change
  useEffect(() => {
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [step]);

  const handleBack = () => {
    if (step <= 1) return;
    triggerHaptic('selection');
    setDirection(-1);
    setStep((prev) => Math.max(1, prev - 1));
  };

  // Android hardware Back steps backwards inside setup wizard
  useBackHandler(isOpen && step > 1, handleBack);

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      triggerHaptic('light');
      const base64 = await compressImage(file, 220, 0.72);
      setLogo(base64);
    } catch {
      // ignore invalid image
    }
    e.target.value = '';
  };

  const triggerFormError = (nextErrors) => {
    setErrors(nextErrors);
    setShakeErr(true);
    triggerHaptic('heavy');
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = setTimeout(() => setShakeErr(false), 380);
  };

  const validateStep1 = () => {
    const nextErrors = {};
    if (!shopName.trim()) {
      nextErrors.shopName = isHi ? 'शॉप का नाम तो लिखो!' : 'Please enter your shop name';
    }
    if (phone.length !== 10) {
      nextErrors.phone = isHi ? 'सही 10 अंकों का मोबाइल नंबर लिखें' : 'Enter a valid 10-digit mobile number';
    }
    if (Object.keys(nextErrors).length > 0) {
      triggerFormError(nextErrors);
      return false;
    }
    setErrors({});
    return true;
  };

  const goForward = (e) => {
    e?.preventDefault();
    if (step === 1) {
      if (!validateStep1()) return;
      triggerHaptic('medium');
      setDirection(1);
      setStep(2);
      return;
    }
    if (step === 2) {
      triggerHaptic('medium');
      setDirection(1);
      setStep(3);
      return;
    }
    finishSetup(false);
  };

  const finishSetup = (skipOptional = false) => {
    const preset = SHOP_TYPE_PRESETS[shopType] || SHOP_TYPE_PRESETS.kirana;
    triggerHaptic('success');
    fireConfetti({ particleCount: 56, spread: 74, origin: { y: 0.62 } });
    onComplete({
      shopName: shopName.trim(),
      ownerName: ownerName.trim() || (isHi ? 'दुकानदार' : 'Owner'),
      phone: cleanIndianPhone(phone),
      upiId: skipOptional ? '' : upiId.trim(),
      address: skipOptional ? '' : address.trim(),
      logo: skipOptional ? null : logo,
      shopType,
      customTags: isHi ? preset.tagsHi : preset.tagsEn,
      defaultCreditLimit: Number(defaultCreditLimit) || 3000,
      receiptStyle: skipOptional ? 'glass' : receiptStyle
    });
  };

  if (!mounted) return null;

  const activeThemeValue = themeMode === 'system' ? (isDark ? 'dark' : 'light') : themeMode;
  const stepAnimClass = direction > 0 ? 'anim-step-fwd' : 'anim-step-back';
  const progressPct = (step / TOTAL_STEPS) * 100;
  const selectedTypeMeta = SHOP_TYPE_META.find((m) => m.key === shopType) || SHOP_TYPE_META[0];
  const SelectedTypeIcon = selectedTypeMeta.icon;

  return (
    <div
      data-state={isOpen && visible ? 'open' : 'closed'}
      style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
      aria-hidden={!isOpen}
      className="lg-onboarding-overlay fixed inset-0 z-[9980] flex flex-col max-w-md mx-auto overflow-hidden"
    >
      {/* Aurora Backdrop */}
      <div className="liquid-mesh-bg" />
      <div
        className="absolute -top-24 -right-24 w-72 h-72 rounded-full animate-blob-1 pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(59, 130, 246, 0.28) 0%, transparent 70%)' }}
      />
      <div
        className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full animate-blob-2 pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(168, 85, 247, 0.22) 0%, transparent 70%)' }}
      />

      {/* Pinned Top Header: Back + Progress + Skip */}
      <header className="relative z-10 pt-safe px-4 pb-3 shrink-0">
        <div className="flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              aria-label={isHi ? 'पीछे जाएं' : 'Go back'}
              className="w-9 h-9 rounded-full lg-pill flex items-center justify-center text-ink press-btn shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
          )}

          {/* Segmented Progress Bar */}
          <div className="flex-1 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-extrabold tracking-wide">
              <span className="text-blue-600 uppercase">
                {isHi ? `स्टेप ${step} / ${TOTAL_STEPS}` : `Step ${step} of ${TOTAL_STEPS}`}
              </span>
              <span className="text-ink-muted">
                {step === 1
                  ? isHi ? 'दुकान की शुरुआत' : 'Shop Basics'
                  : step === 2
                  ? isHi ? 'लुक और UPI' : 'Brand & UPI'
                  : isHi ? 'बिल और तैयार!' : 'Ready to Go'}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-500/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 anim-grow-x"
                style={{ width: '100%', transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
          </div>

          {step > 1 ? (
            <button
              type="button"
              onClick={() => finishSetup(step === 2)}
              className="px-3 h-9 rounded-full lg-pill text-[11px] font-extrabold text-ink-secondary press-btn shrink-0"
            >
              {isHi ? 'स्किप' : 'Skip'}
            </button>
          ) : (
            <span className="w-9 text-right text-[10px] font-bold text-ink-muted shrink-0">
              {isHi ? '1 मि' : '1m'}
            </span>
          )}
        </div>
      </header>

      {/* Scrollable Step Body — Direct conditional mount (no AnimatePresence mode="wait"!) */}
      <div
        ref={scrollBodyRef}
        className="relative z-10 flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-4"
      >
        <form id="onboarding-step-form" onSubmit={goForward} noValidate>
          {step === 1 && (
            <div key="onboard-step-1" className={`${stepAnimClass} space-y-4 ${shakeErr ? 'anim-shake' : ''}`}>
              {/* Hero Welcome */}
              <div className="text-center pt-1 pb-0.5">
                <div className="relative w-16 h-16 mx-auto mb-3">
                  <div
                    className="absolute -inset-3 rounded-full pointer-events-none"
                    style={{ background: 'radial-gradient(circle, rgba(59, 130, 246, 0.34) 0%, transparent 70%)' }}
                  />
                  <img
                    src="/icon.svg"
                    alt="AltumKhata"
                    className="relative w-16 h-16 rounded-[18px] object-cover shadow-xl shadow-indigo-500/25 border border-white/60"
                  />
                </div>
                <h1 className="text-[1.45rem] font-black text-ink tracking-tight leading-tight">
                  {isHi ? 'AltumKhata में स्वागत है' : 'Welcome to AltumKhata'}
                </h1>
                <p className="text-xs text-ink-muted font-medium mt-1">
                  {isHi ? '100% ऑफ़लाइन • तेज़ • आपका डिजिटल बहीखाता' : '100% offline • fast • built for everyday shops'}
                </p>
              </div>

              {/* Visual Language Picker Cards */}
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { id: 'hi', title: 'हिन्दी', sub: 'बोलचाल की भाषा' },
                  { id: 'en', title: 'English', sub: 'Simple & casual' }
                ].map((opt) => {
                  const active = lang === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setLang(opt.id);
                      }}
                      className={`p-3 rounded-[18px] text-left flex items-center justify-between press-card border ${
                        active
                          ? 'lg-tint-brand text-white glass-sheen'
                          : 'lg-surface text-ink'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-black leading-tight">{opt.title}</div>
                        <div className={`text-[10px] font-medium mt-0.5 ${active ? 'text-blue-100' : 'text-ink-muted'}`}>
                          {opt.sub}
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                          active ? 'bg-white text-blue-600' : 'border border-slate-400/40'
                        }`}
                      >
                        {active && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Visual 2x3 Shop Type Grid (no nested dropdown modal!) */}
              <div className="lg-surface rounded-[1.6rem] p-3.5 space-y-2.5">
                <label className="block text-[11px] font-extrabold text-ink-secondary px-0.5">
                  {isHi ? 'आपकी दुकान किस चीज़ की है?' : 'What kind of shop do you run?'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {SHOP_TYPE_META.map((item) => {
                    const Icon = item.icon;
                    const active = shopType === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          triggerHaptic('selection');
                          setShopType(item.key);
                        }}
                        className={`p-2.5 rounded-2xl flex flex-col items-center gap-1.5 text-center press-btn border ${
                          active
                            ? `bg-gradient-to-br ${item.accent} text-white border-white/35 shadow-md`
                            : 'lg-input text-ink-secondary'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        <span className="text-[11px] font-extrabold leading-tight">
                          {isHi ? item.shortHi : item.shortEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Shop Name & Mobile Card */}
              <div className="lg-surface rounded-[1.6rem] p-3.5 space-y-3">
                <div>
                  <label className="block text-[11px] font-extrabold text-ink-secondary mb-1 px-0.5">
                    {isHi ? 'दुकान का नाम *' : 'Shop Name *'}
                  </label>
                  <input
                    type="text"
                    placeholder={isHi ? 'जैसे: श्री राम किराना स्टोर' : 'e.g. Sharma General Store'}
                    value={shopName}
                    onChange={(e) => {
                      setShopName(e.target.value);
                      if (errors.shopName) setErrors((prev) => ({ ...prev, shopName: '' }));
                    }}
                    className={`w-full px-3.5 py-3 rounded-2xl lg-input text-sm font-semibold ${
                      errors.shopName ? 'ring-2 ring-rose-500/70' : ''
                    }`}
                  />
                  {errors.shopName && (
                    <p className="mt-1 text-[11px] font-bold text-rose-500 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.shopName}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-ink-secondary mb-1 px-0.5">
                    {isHi ? 'मोबाइल नंबर *' : 'Mobile Number *'}
                  </label>
                  <div
                    className={`flex items-center rounded-2xl lg-input overflow-hidden ${
                      errors.phone ? 'ring-2 ring-rose-500/70' : ''
                    }`}
                  >
                    <span className="pl-3.5 pr-2.5 text-sm font-extrabold text-ink-muted border-r border-glass select-none tabular-nums">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={16}
                      placeholder={isHi ? '10 अंकों का नंबर' : '10-digit number'}
                      value={phone}
                      onChange={(e) => {
                        setPhone(cleanIndianPhone(e.target.value));
                        if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
                      }}
                      className="flex-1 px-3 py-3 bg-transparent text-sm font-semibold tabular-nums outline-none"
                    />
                    {phone.length === 10 && (
                      <span className="pr-3 text-emerald-500">
                        <Check className="w-4 h-4 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  {errors.phone && (
                    <p className="mt-1 text-[11px] font-bold text-rose-500 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.phone}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div key="onboard-step-2" className={`${stepAnimClass} space-y-3.5`}>
              {/* Live Shop Header Preview Card — Translucent Jewel Liquid Glass */}
              <div
                className="rounded-[24px] p-4 text-white lg-tint-brand glass-sheen"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-white/22 border border-white/35 overflow-hidden flex items-center justify-center shrink-0">
                      {logo ? (
                        <img src={logo} alt="Shop" className="w-full h-full object-cover" />
                      ) : (
                        <SelectedTypeIcon className="w-6 h-6 text-white" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-white/80">
                        {isHi ? 'लाइव दुकान कार्ड' : 'Live Shop Preview'}
                      </div>
                      <h2 className="text-base font-black truncate leading-tight">
                        {shopName.trim() || (isHi ? 'आपकी दुकान' : 'Your Shop')}
                      </h2>
                      <p className="text-[11px] text-white/85 truncate tabular-nums">
                        {ownerName.trim() || (isHi ? 'दुकानदार' : 'Owner')}
                        {phone ? ` • ${phone}` : ''}
                      </p>
                    </div>
                  </div>
                  {upiId.trim() && (
                    <div className="px-2 py-1 rounded-xl bg-white/20 text-[9px] font-extrabold border border-white/25 shrink-0">
                      QR ON
                    </div>
                  )}
                </div>
              </div>

              {/* Logo Upload + Theme Toggle Cards */}
              <div className="lg-surface rounded-[1.6rem] p-3.5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="relative shrink-0">
                    <label className="block cursor-pointer press-btn">
                      <div className="w-16 h-16 rounded-2xl border-2 border-dashed border-blue-400/70 lg-pill flex flex-col items-center justify-center overflow-hidden">
                        {logo ? (
                          <img src={logo} alt="Logo" className="w-full h-full object-cover" />
                        ) : (
                          <>
                            <Camera className="w-5 h-5 text-blue-600" />
                            <span className="text-[9px] font-extrabold text-blue-600 mt-0.5">
                              {isHi ? 'लोगो' : 'Logo'}
                            </span>
                          </>
                        )}
                      </div>
                      <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                    </label>
                    {logo && (
                      <button
                        type="button"
                        onClick={() => setLogo(null)}
                        aria-label="Remove logo"
                        className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-md press-btn"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-black text-ink">
                      {isHi ? 'दुकान की फ़ोटो या लोगो' : 'Shop photo or logo'}
                    </div>
                    <p className="text-[11px] text-ink-muted mt-0.5">
                      {isHi ? 'हेडर और WhatsApp बिल पर्ची पर दिखेगा' : 'Shown in header and bill slips'}
                    </p>
                  </div>
                </div>

                {/* Tactile Light / Dark Glass Cards */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-glass">
                  {[
                    { id: 'light', label: isHi ? 'लाइट ग्लास' : 'Light Glass', icon: Sun, swatch: 'from-sky-100 via-white to-indigo-100' },
                    { id: 'dark', label: isHi ? 'डार्क ग्लास' : 'Dark Glass', icon: Moon, swatch: 'from-slate-900 via-indigo-950 to-slate-800' }
                  ].map((mode) => {
                    const Icon = mode.icon;
                    const active = activeThemeValue === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic('selection');
                          setThemeMode(mode.id);
                        }}
                        className={`p-2.5 rounded-2xl flex items-center gap-2.5 text-left press-card border ${
                          active ? 'border-blue-500 ring-2 ring-blue-500/20 lg-elevated' : 'lg-input'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${mode.swatch} border border-white/50 flex items-center justify-center shrink-0`}>
                          <Icon className={`w-4 h-4 ${mode.id === 'dark' ? 'text-amber-300' : 'text-amber-500'}`} />
                        </div>
                        <span className={`text-xs font-extrabold ${active ? 'text-blue-600' : 'text-ink-secondary'}`}>
                          {mode.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Business Details */}
              <div className="lg-surface rounded-[1.6rem] p-3.5 space-y-2.5">
                <p className="text-[11px] font-extrabold text-ink-secondary px-0.5">
                  {isHi ? 'बिल पर दिखने वाली जानकारी (वैकल्पिक)' : 'Optional bill details'}
                </p>

                <div className="relative">
                  <User className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder={isHi ? 'आपका नाम (जैसे: राजेश शर्मा)' : 'Owner name (e.g. Rajesh Sharma)'}
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl lg-input text-sm font-semibold"
                  />
                </div>

                <div className="relative">
                  <QrCode className="w-4 h-4 text-blue-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder={isHi ? 'UPI ID (जैसे: 9876543210@upi)' : 'UPI ID (for payment QR)'}
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl lg-input text-sm font-semibold"
                  />
                </div>

                <div className="relative">
                  <MapPin className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder={isHi ? 'दुकान का पता (जैसे: मेन मार्केट)' : 'Shop address (optional)'}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl lg-input text-sm font-semibold"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div key="onboard-step-3" className={`${stepAnimClass} space-y-3.5`}>
              {/* Default Credit Limit */}
              <div className="lg-surface rounded-[1.6rem] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-ink inline-flex items-center gap-1.5">
                    <Wallet className="w-4 h-4 text-blue-600" />
                    {isHi ? 'डिफ़ॉल्ट उधार लिमिट' : 'Default credit limit'}
                  </span>
                  <span className="text-xs font-black text-blue-600 tabular-nums">
                    {formatCurrency(defaultCreditLimit)}
                  </span>
                </div>
                <p className="text-[11px] text-ink-muted">
                  {isHi ? 'नए ग्राहक की लिमिट इससे ज़्यादा होते ही अलर्ट मिलेगा' : 'Alerts when a customer crosses this amount'}
                </p>
                <div className="grid grid-cols-5 gap-1.5 pt-0.5">
                  {LIMIT_CHIPS.map((amt) => {
                    const active = defaultCreditLimit === amt;
                    return (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          triggerHaptic('selection');
                          setDefaultCreditLimit(amt);
                        }}
                        className={`py-2 rounded-xl text-[11px] font-bold tabular-nums press-btn border ${
                          active
                            ? 'lg-pill-brand text-white'
                            : 'lg-input text-ink-secondary'
                        }`}
                      >
                        ₹{amt / 1000}k
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Receipt Design Picker + Live Preview */}
              <div className="lg-surface rounded-[1.6rem] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-ink">
                    {isHi ? 'बिल पर्ची डिज़ाइन चुनें' : 'Pick your receipt style'}
                  </span>
                  <span className="text-[10px] font-bold text-blue-600">
                    {isHi ? 'लाइव प्रीव्यू' : 'Live'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {RECEIPT_STYLES.map((st, idx) => {
                    const active = receiptStyle === st.id;
                    const isOddLast = RECEIPT_STYLES.length % 2 === 1 && idx === RECEIPT_STYLES.length - 1;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic('selection');
                          setReceiptStyle(st.id);
                        }}
                        className={`px-2.5 py-2 rounded-2xl text-left press-btn border ${
                          isOddLast ? 'col-span-2' : ''
                        } ${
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

                <ReceiptStylePreview
                  styleId={receiptStyle}
                  shop={{
                    shopName: shopName.trim(),
                    ownerName: ownerName.trim(),
                    phone: cleanIndianPhone(phone)
                  }}
                  lang={lang}
                />
              </div>

              {/* Privacy / Ready Badge */}
              <div className="lg-surface rounded-2xl p-3 flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-ink">
                    {isHi ? 'सब डेटा आपके फ़ोन में सेफ है' : '100% private on your phone'}
                  </div>
                  <div className="text-[10px] text-ink-muted">
                    {isHi ? 'बिना इंटरनेट चलेगा • कभी भी JSON बैकअप लें' : 'Works offline • Export JSON backups anytime'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Pinned Bottom Action Bar */}
      <footer className="relative z-10 px-4 pt-2 pb-safe shrink-0">
        <button
          type="submit"
          form="onboarding-step-form"
          className="w-full py-3.5 rounded-[20px] lg-tint-brand text-white font-bold text-sm flex items-center justify-center gap-2 glass-sheen press-btn"
        >
          {step < TOTAL_STEPS ? (
            <>
              <span>{isHi ? 'आगे बढ़ें' : 'Continue'}</span>
              <ArrowRight className="w-4 h-4" />
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>{isHi ? 'मेरा खाता शुरू करें!' : 'Open My Khata!'}</span>
            </>
          )}
        </button>
      </footer>
    </div>
  );
};
