import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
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
  AlertCircle
} from 'lucide-react';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { GlassSelect } from './GlassSelect';
import { SHOP_TYPE_PRESETS } from '../context/KhataContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { compressImage } from '../utils/imageCompressor';
import { triggerHaptic } from '../utils/haptics';
import { springs } from '../utils/motion';

export const OnboardingModal = ({ isOpen, onComplete }) => {
  const { lang, setLang } = useLanguage();
  const { themeMode, setThemeMode, isDark } = useTheme();
  const isHi = lang === 'hi';

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1); // 1 = forward, -1 = backward
  const [shopType, setShopType] = useState('kirana');
  const [shopName, setShopName] = useState('');
  const [phone, setPhone] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [address, setAddress] = useState('');
  const [logo, setLogo] = useState(null);
  const [errors, setErrors] = useState({});

  const shopTypeOptions = Object.entries(SHOP_TYPE_PRESETS).map(([key, preset]) => ({
    value: key,
    label: isHi ? preset.labelHi : preset.labelEn,
    icon: Store
  }));

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      triggerHaptic('light');
      const base64 = await compressImage(file, 200, 0.72);
      setLogo(base64);
    } catch {
      // ignore invalid image errors
    }
    e.target.value = '';
  };

  const handlePhoneChange = (e) => {
    const raw = e.target.value.replace(/[^\d]/g, '');
    const digits = raw.length > 10 ? raw.slice(-10) : raw;
    setPhone(digits);
    if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
  };

  const validateStep1 = () => {
    const nextErrors = {};
    if (!shopName.trim()) {
      nextErrors.shopName = isHi
        ? 'कृपया दुकान का नाम लिखें'
        : 'Please enter your shop name';
    }
    if (phone.length !== 10) {
      nextErrors.phone = isHi
        ? 'कृपया सही 10 अंकों का मोबाइल नंबर लिखें'
        : 'Please enter a valid 10-digit mobile number';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (!validateStep1()) {
      triggerHaptic('heavy');
      return;
    }
    triggerHaptic('medium');
    setDirection(1);
    setStep(2);
  };

  const handleBack = () => {
    triggerHaptic('selection');
    setDirection(-1);
    setStep(1);
  };

  const completeSetup = (skipOptional = false) => {
    const preset = SHOP_TYPE_PRESETS[shopType] || SHOP_TYPE_PRESETS.kirana;
    triggerHaptic('success');
    onComplete({
      shopName: shopName.trim(),
      ownerName: skipOptional ? (isHi ? 'दुकानदार' : 'Owner') : ownerName.trim() || (isHi ? 'दुकानदार' : 'Owner'),
      phone: phone.replace(/[^\d]/g, '').slice(-10),
      upiId: skipOptional ? '' : upiId.trim(),
      address: skipOptional ? '' : address.trim(),
      logo: skipOptional ? null : logo,
      shopType,
      customTags: isHi ? preset.tagsHi : preset.tagsEn,
      receiptStyle: 'glass'
    });
  };

  const handleFinish = (e) => {
    e.preventDefault();
    completeSetup(false);
  };

  const slideVariants = {
    enter: (dir) => ({ opacity: 0, x: dir > 0 ? 22 : -22 }),
    center: { opacity: 1, x: 0 },
    exit: (dir) => ({ opacity: 0, x: dir > 0 ? -22 : 22 })
  };

  const activeThemeValue = themeMode === 'system' ? (isDark ? 'dark' : 'light') : themeMode;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="onboarding-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[9980] overflow-y-auto no-scrollbar pt-safe pb-safe"
        >
          <div className="liquid-mesh-bg" />
          <div className="fixed inset-0 bg-slate-950/35 backdrop-blur-md pointer-events-none" />

          {/* Safe centering container that stays top-scrollable when keyboard opens */}
          <div className="relative min-h-full flex flex-col items-center justify-center p-4 py-6">
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 18 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              transition={springs.pop}
              className="relative w-full max-w-md min-h-[580px] lg-sheet rounded-[2.1rem] p-5 sm:p-6 flex flex-col border border-white/60 dark:border-white/15 shadow-2xl overflow-hidden"
            >
              {/* Top Step Progress Header */}
              <div className="shrink-0 mb-4">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-[11px] font-extrabold text-blue-600 uppercase tracking-wider">
                    {isHi ? `स्टेप ${step} / 2` : `Step ${step} of 2`}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2].map((s) => (
                      <div
                        key={s}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          step === s
                            ? 'w-8 bg-gradient-to-r from-blue-600 to-indigo-600'
                            : s < step
                            ? 'w-4 bg-emerald-500'
                            : 'w-2 bg-slate-400/35'
                        }`}
                      />
                    ))}
                  </div>
                  {step === 2 ? (
                    <button
                      type="button"
                      onClick={() => completeSetup(true)}
                      className="text-[11px] font-extrabold text-ink-muted hover:text-ink transition-colors px-2 py-0.5 rounded-full lg-pill active:scale-95"
                    >
                      {isHi ? 'स्किप करें' : 'Skip'}
                    </button>
                  ) : (
                    <span className="text-[11px] font-bold text-ink-subtle w-14 text-right">
                      {isHi ? '1 मिनट' : '1 min'}
                    </span>
                  )}
                </div>
              </div>

              {/* Step Content — fixed-min container prevents height jumping */}
              <div className="flex-1 flex flex-col min-h-0">
                <AnimatePresence mode="wait" custom={direction}>
                  {step === 1 ? (
                    <motion.form
                      key="step-1"
                      custom={direction}
                      variants={slideVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      onSubmit={handleNext}
                      noValidate
                      className="flex-1 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3.5">
                        {/* Branded Hero */}
                        <div className="text-center pb-1">
                          <div className="relative w-16 h-16 mx-auto mb-3">
                            <div className="absolute -inset-2 rounded-[22px] bg-blue-500/20 blur-md pointer-events-none" />
                            <img
                              src="/icon.svg"
                              alt="AltumKhata"
                              className="relative w-16 h-16 rounded-[18px] object-cover shadow-lg shadow-indigo-500/25 border border-white/60"
                            />
                          </div>
                          <h2 className="text-xl font-black text-ink tracking-tight">
                            {isHi ? 'AltumKhata में स्वागत है!' : 'Welcome to AltumKhata!'}
                          </h2>
                          <p className="text-xs text-ink-muted mt-1 font-medium">
                            {isHi
                              ? 'बस 2 छोटे स्टेप में अपनी दुकान का डिजिटल खाता शुरू करें'
                              : 'Set up your digital ledger in 2 quick steps'}
                          </p>
                        </div>

                        {/* Language Selector */}
                        <GlassSegmentedControl
                          layoutId="onboard-lang-seg"
                          size="sm"
                          value={lang}
                          onChange={setLang}
                          options={[
                            { value: 'hi', label: 'हिन्दी (बोलचाल)' },
                            { value: 'en', label: 'English (Casual)' }
                          ]}
                        />

                        {/* Shop Type */}
                        <div>
                          <label className="block text-[11px] font-bold text-ink-muted mb-1">
                            {isHi ? 'दुकान किस चीज़ की है?' : 'Shop type'}
                          </label>
                          <GlassSelect
                            value={shopType}
                            onChange={setShopType}
                            title={isHi ? 'दुकान का टाइप चुनें' : 'Pick shop type'}
                            options={shopTypeOptions}
                            triggerClassName="w-full"
                          />
                        </div>

                        {/* Shop Name */}
                        <div>
                          <label className="block text-[11px] font-bold text-ink-muted mb-1">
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
                            className={`w-full px-4 py-3 rounded-2xl lg-input text-sm font-semibold ${
                              errors.shopName ? 'ring-2 ring-rose-500/60' : ''
                            }`}
                          />
                          {errors.shopName && (
                            <p className="mt-1 text-[11px] font-bold text-rose-500 flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{errors.shopName}</span>
                            </p>
                          )}
                        </div>

                        {/* Phone Number with +91 prefix */}
                        <div>
                          <label className="block text-[11px] font-bold text-ink-muted mb-1">
                            {isHi ? 'मोबाइल नंबर *' : 'Mobile Number *'}
                          </label>
                          <div
                            className={`flex items-center rounded-2xl lg-input overflow-hidden ${
                              errors.phone ? 'ring-2 ring-rose-500/60' : ''
                            }`}
                          >
                            <span className="pl-3.5 pr-2.5 text-sm font-extrabold text-ink-muted border-r border-glass select-none tabular-nums">
                              +91
                            </span>
                            <input
                              type="tel"
                              inputMode="numeric"
                              maxLength={10}
                              placeholder={isHi ? '10 अंकों का नंबर' : '10-digit number'}
                              value={phone}
                              onChange={handlePhoneChange}
                              className="flex-1 px-3 py-3 bg-transparent text-sm font-semibold tabular-nums outline-none"
                            />
                            {phone.length === 10 && (
                              <span className="pr-3 text-emerald-500">
                                <Check className="w-4 h-4 stroke-[2.8]" />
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

                      {/* Pinned Step 1 Footer */}
                      <button
                        type="submit"
                        className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white font-black text-sm shadow-xl shadow-indigo-500/30 active:scale-95 transition-transform flex items-center justify-center gap-2 glass-sheen"
                      >
                        <span>{isHi ? 'आगे बढ़ें' : 'Continue'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </motion.form>
                  ) : (
                    <motion.form
                      key="step-2"
                      custom={direction}
                      variants={slideVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      onSubmit={handleFinish}
                      className="flex-1 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="text-center pb-0.5">
                          <h2 className="text-xl font-black text-ink tracking-tight">
                            {isHi ? 'थोड़ा पर्सनलाइज़ करें' : 'Customize your shop'}
                          </h2>
                          <p className="text-xs text-ink-muted mt-1 font-medium">
                            {isHi
                              ? 'ये सभी वैकल्पिक हैं — बाद में सेटिंग्स में बदल सकते हैं'
                              : 'All optional — edit anytime in Settings'}
                          </p>
                        </div>

                        {/* Shop Logo Picker */}
                        <div className="flex flex-col items-center">
                          <div className="relative">
                            <label className="block cursor-pointer">
                              <div className="w-20 h-20 rounded-3xl border-2 border-dashed border-blue-400/70 lg-pill flex flex-col items-center justify-center overflow-hidden hover:border-blue-500 transition-colors">
                                {logo ? (
                                  <img src={logo} alt="Logo" className="w-full h-full object-cover" />
                                ) : (
                                  <>
                                    <Camera className="w-5 h-5 text-blue-600" />
                                    <span className="text-[10px] font-bold text-blue-600 mt-1">
                                      {isHi ? 'दुकान लोगो' : 'Shop logo'}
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
                                className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-md active:scale-90 transition-transform"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Theme Switch */}
                        <div>
                          <label className="block text-[11px] font-bold text-ink-muted mb-1">
                            {isHi ? 'ऐप का लुक चुनें' : 'Appearance'}
                          </label>
                          <GlassSegmentedControl
                            layoutId="onboard-theme-seg"
                            size="sm"
                            value={activeThemeValue}
                            onChange={setThemeMode}
                            options={[
                              { value: 'light', label: isHi ? 'लाइट ग्लास' : 'Light Glass', icon: Sun },
                              { value: 'dark', label: isHi ? 'डार्क ग्लास' : 'Dark Glass', icon: Moon }
                            ]}
                          />
                        </div>

                        {/* Owner Name */}
                        <div>
                          <label className="block text-[11px] font-bold text-ink-muted mb-1">
                            {isHi ? 'आपका नाम' : 'Owner Name'}
                          </label>
                          <div className="relative">
                            <User className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              placeholder={isHi ? 'जैसे: राजेश शर्मा' : 'e.g. Rajesh Sharma'}
                              value={ownerName}
                              onChange={(e) => setOwnerName(e.target.value)}
                              className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl lg-input text-sm font-semibold"
                            />
                          </div>
                        </div>

                        {/* UPI ID */}
                        <div>
                          <label className="block text-[11px] font-bold text-ink-muted mb-1">
                            {isHi ? 'UPI ID (QR बिल के लिए)' : 'UPI ID (for QR bills)'}
                          </label>
                          <div className="relative">
                            <QrCode className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              placeholder={isHi ? 'जैसे: 9876543210@upi' : 'e.g. name@upi'}
                              value={upiId}
                              onChange={(e) => setUpiId(e.target.value)}
                              className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl lg-input text-sm font-semibold"
                            />
                          </div>
                        </div>

                        {/* Address */}
                        <div>
                          <label className="block text-[11px] font-bold text-ink-muted mb-1">
                            {isHi ? 'दुकान का पता' : 'Shop Address'}
                          </label>
                          <div className="relative">
                            <MapPin className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              placeholder={isHi ? 'जैसे: मुख्य बाजार, जयपुर' : 'e.g. Main Market, Jaipur'}
                              value={address}
                              onChange={(e) => setAddress(e.target.value)}
                              className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl lg-input text-sm font-semibold"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Pinned Step 2 Footer */}
                      <div className="grid grid-cols-[auto_1fr] gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={handleBack}
                          aria-label={isHi ? 'पीछे जाएं' : 'Go back'}
                          className="px-4 py-3.5 rounded-2xl lg-pill text-ink-secondary font-bold text-xs flex items-center justify-center active:scale-95 transition-transform"
                        >
                          <ArrowLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="submit"
                          className="py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white font-black text-sm shadow-xl shadow-indigo-500/30 active:scale-95 transition-transform flex items-center justify-center gap-2 glass-sheen"
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>{isHi ? 'खाता शुरू करें!' : 'Start Using Khata!'}</span>
                        </button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
