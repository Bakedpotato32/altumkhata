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
  QrCode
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
  const { themeMode, setThemeMode } = useTheme();
  const isHi = lang === 'hi';

  const [step, setStep] = useState(1);
  const [shopType, setShopType] = useState('kirana');
  const [shopName, setShopName] = useState('');
  const [phone, setPhone] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [address, setAddress] = useState('');
  const [logo, setLogo] = useState(null);

  if (!isOpen) return null;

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
      const base64 = await compressImage(file, 200, 0.68);
      setLogo(base64);
    } catch {
      // ignore
    }
    e.target.value = '';
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (!shopName.trim() || !phone.trim()) return;
    triggerHaptic('medium');
    setStep(2);
  };

  const handleFinish = (e) => {
    e.preventDefault();
    const preset = SHOP_TYPE_PRESETS[shopType] || SHOP_TYPE_PRESETS.kirana;
    triggerHaptic('success');
    onComplete({
      shopName: shopName.trim(),
      ownerName: ownerName.trim() || (isHi ? 'दुकानदार' : 'Owner'),
      phone: phone.replace(/[^\d]/g, '').slice(-10),
      upiId: upiId.trim(),
      address: address.trim(),
      logo,
      shopType,
      customTags: isHi ? preset.tagsHi : preset.tagsEn,
      receiptStyle: 'glass'
    });
  };

  return (
    <div className="fixed inset-0 z-[99998] flex items-center justify-center p-4 overflow-y-auto">
      <div className="liquid-mesh-bg" />
      <div className="absolute inset-0 bg-slate-950/35 backdrop-blur-md pointer-events-none" />

      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={springs.pop}
        className="relative w-full max-w-md lg-sheet rounded-[2rem] p-6 my-auto"
      >
        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2 mb-4">
          {[1, 2].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                step === s
                  ? 'w-8 bg-gradient-to-r from-blue-600 to-indigo-600'
                  : 'w-2 bg-slate-400/35'
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.form
              key="step-1"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.22 }}
              onSubmit={handleNext}
              className="space-y-3.5"
            >
              <div className="text-center mb-2">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30 mb-2.5 glass-sheen">
                  <Store className="w-7 h-7" />
                </div>
                <h2 className="text-xl font-black text-ink">
                  {isHi ? 'दुकान सेटअप करें' : 'Set up your shop'}
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  {isHi ? 'बस 1 मिनट में आपका डिजिटल खाता तैयार' : 'Your digital khata ready in 1 minute'}
                </p>
              </div>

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

              <div>
                <label className="block text-[11px] font-bold text-ink-muted mb-1">
                  {isHi ? 'दुकान का नाम *' : 'Shop Name *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={isHi ? 'जैसे: श्री राम किराना स्टोर' : 'e.g. Sharma General Store'}
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl lg-input text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-ink-muted mb-1">
                  {isHi ? 'मोबाइल नंबर *' : 'Phone Number *'}
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  placeholder={isHi ? '10 अंकों का नंबर' : '10-digit mobile number'}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl lg-input text-sm font-semibold tabular-nums"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white font-black text-sm shadow-xl shadow-indigo-500/30 active:scale-95 transition-transform flex items-center justify-center gap-2 glass-sheen mt-2"
              >
                <span>{isHi ? 'आगे बढ़ें' : 'Continue'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.form>
          ) : (
            <motion.form
              key="step-2"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.22 }}
              onSubmit={handleFinish}
              className="space-y-3.5"
            >
              <div className="text-center mb-1">
                <h2 className="text-xl font-black text-ink">
                  {isHi ? 'बस थोड़ा और (वैकल्पिक)' : 'Almost done (optional)'}
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  {isHi ? 'ये बाद में सेटिंग्स में भी बदल सकते हैं' : 'You can change all of this later in Settings'}
                </p>
              </div>

              {/* Logo Picker */}
              <div className="flex justify-center">
                <label className="relative cursor-pointer">
                  <div className="w-18 h-18 rounded-2xl border-2 border-dashed border-blue-400/70 lg-pill flex flex-col items-center justify-center overflow-hidden">
                    {logo ? (
                      <img src={logo} alt="Logo" className="w-full h-full object-cover" />
                    ) : (
                      <>
                        <Camera className="w-5 h-5 text-blue-600" />
                        <span className="text-[9px] font-bold text-blue-600 mt-0.5">
                          {isHi ? 'लोगो' : 'Logo'}
                        </span>
                      </>
                    )}
                  </div>
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
              </div>

              <GlassSegmentedControl
                layoutId="onboard-theme-seg"
                size="sm"
                value={themeMode === 'dark' ? 'dark' : 'light'}
                onChange={setThemeMode}
                options={[
                  { value: 'light', label: isHi ? 'लाइट ग्लास' : 'Light Glass', icon: Sun },
                  { value: 'dark', label: isHi ? 'डार्क ग्लास' : 'Dark Glass', icon: Moon }
                ]}
              />

              <input
                type="text"
                placeholder={isHi ? 'आपका नाम (जैसे: राजेश जी)' : 'Your name'}
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl lg-input text-xs font-semibold"
              />

              <div className="relative">
                <QrCode className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder={isHi ? 'UPI ID (QR बिल के लिए)' : 'UPI ID (for QR bills)'}
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl lg-input text-xs font-semibold"
                />
              </div>

              <input
                type="text"
                placeholder={isHi ? 'दुकान का पता' : 'Shop address'}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl lg-input text-xs font-semibold"
              />

              <div className="grid grid-cols-[auto_1fr] gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-3 rounded-2xl lg-pill text-ink-secondary font-bold text-xs flex items-center justify-center active:scale-95"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="submit"
                  className="py-3 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white font-black text-sm shadow-xl shadow-indigo-500/30 active:scale-95 transition-transform flex items-center justify-center gap-2 glass-sheen"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isHi ? 'खाता शुरू करें!' : 'Start Using Khata!'}</span>
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
