import React, { useState, useEffect, useRef } from 'react';
import {
  Store,
  Camera,
  X,
  Check,
  Sun,
  Moon,
  Smartphone,
  Zap,
  EyeOff,
  Globe,
  Tag,
  Plus,
  Receipt,
  Download,
  Upload,
  FileSpreadsheet,
  HardDrive,
  Archive,
  RotateCcw,
  Trash2,
  MessageCircle,
  Heart,
  Sparkles,
  Wallet,
  FlaskConical,
  Lock
} from 'lucide-react';
import { useKhata, SHOP_TYPE_PRESETS } from '../context/KhataContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from './GlassToast';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { GlassSelect } from './GlassSelect';
import { GlassToggle } from './GlassToggle';
import { GlassDialog } from './GlassDialog';
import { GlassSheet } from './GlassSheet';
import { PinLockScreen } from './PinLockScreen';
import { RECEIPT_STYLES, RECEIPT_ACCENTS, ReceiptStylePreview } from './ReceiptStylePreview';
import { mergeReceiptPrefs } from '../utils/receiptModel';
import { compressImage } from '../utils/imageCompressor';
import {
  parseAndValidateBackup,
  exportCustomersCsv,
  exportTransactionsCsv,
  estimateStorageUsage,
  readFileAsText
} from '../utils/export';
import { openKaranSupportChat, formatCurrency } from '../utils/whatsapp';
import { buildMockTestData } from '../utils/mockData';
import { triggerHaptic } from '../utils/haptics';

export const SettingsView = ({ onPinCreated }) => {
  const {
    shop,
    allAccounts,
    transactions,
    cashbook,
    catalog,
    sales,
    archivedCustomers,
    setupShop,
    updateCustomTags,
    restoreCustomer,
    backupData,
    restoreFromBackup,
    purgeAllData
  } = useKhata();

  const { lang, setLang, t, formatRelativeDate } = useLanguage();
  const { themeMode, setThemeMode, reduceBlur, setReduceBlur, hideBalances, setHideBalances } = useTheme();
  const { showToast } = useToast();

  const isHi = lang === 'hi';

  // Local profile state kept in sync with live shop
  const [shopName, setShopName] = useState(shop.shopName || '');
  const [ownerName, setOwnerName] = useState(shop.ownerName || '');
  const [phone, setPhone] = useState(shop.phone || '');
  const [upiId, setUpiId] = useState(shop.upiId || '');
  const [address, setAddress] = useState(shop.address || '');
  const [logo, setLogo] = useState(shop.logo || null);
  const [shopType, setShopType] = useState(shop.shopType || 'kirana');
  const [billFooter, setBillFooter] = useState(shop.billFooter || '');
  const [defaultLimit, setDefaultLimit] = useState(String(shop.defaultCreditLimit || 3000));
  const [receiptStyle, setReceiptStyle] = useState(shop.receiptStyle || 'glass');
  const [receiptAccent, setReceiptAccent] = useState(shop.receiptPrefs?.accent || 'ocean');

  const [newTag, setNewTag] = useState('');
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [showArchiveSheet, setShowArchiveSheet] = useState(false);
  const [showPurgeConfirm, setShowPurgeConfirm] = useState(false);
  const [pendingRestore, setPendingRestore] = useState(null);
  const [showMockSheet, setShowMockSheet] = useState(false);
  const [mockCode, setMockCode] = useState('');
  const [mockError, setMockError] = useState('');
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [showPinOffConfirm, setShowPinOffConfirm] = useState(false);
  const [showReplaceConfirm, setShowReplaceConfirm] = useState(false);
  const [pendingShopType, setPendingShopType] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => { setShopName(shop.shopName || ''); }, [shop.shopName]);
  useEffect(() => { setOwnerName(shop.ownerName || ''); }, [shop.ownerName]);
  useEffect(() => { setPhone(shop.phone || ''); }, [shop.phone]);
  useEffect(() => { setUpiId(shop.upiId || ''); }, [shop.upiId]);
  useEffect(() => { setAddress(shop.address || ''); }, [shop.address]);
  useEffect(() => { setLogo(shop.logo || null); }, [shop.logo]);
  useEffect(() => { setShopType(shop.shopType || 'kirana'); }, [shop.shopType]);
  useEffect(() => { setBillFooter(shop.billFooter || ''); }, [shop.billFooter]);
  useEffect(() => { setDefaultLimit(String(shop.defaultCreditLimit || 3000)); }, [shop.defaultCreditLimit]);
  useEffect(() => { setReceiptStyle(shop.receiptStyle || 'glass'); }, [shop.receiptStyle]);
  useEffect(() => { setReceiptAccent(shop.receiptPrefs?.accent || 'ocean'); }, [shop.receiptPrefs?.accent]);

  const storage = estimateStorageUsage();

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      triggerHaptic('light');
      const base64 = await compressImage(file, 200, 0.68);
      setLogo(base64);
      setupShop({ logo: base64 });
      showToast({ message: isHi ? 'फ़ोटो अपडेट हो गई!' : 'Logo updated!', type: 'success' });
    } catch {
      showToast({ message: isHi ? 'फ़ोटो लोड नहीं हुई।' : 'Could not load image.', type: 'error' });
    }
    e.target.value = '';
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    setupShop({
      shopName: shopName.trim(),
      ownerName: ownerName.trim(),
      phone: phone.trim(),
      upiId: upiId.trim(),
      address: address.trim(),
      logo,
      shopType,
      billFooter: billFooter.trim(),
      defaultCreditLimit: Number(defaultLimit) || 3000,
      receiptStyle
    });
    showToast({ message: t.saved, type: 'success' });
  };

  const handleShopTypeChange = (nextType) => {
    if (nextType === shopType) return;
    triggerHaptic('medium');
    setPendingShopType(nextType);
  };

  const applyShopTypeChange = () => {
    if (!pendingShopType) return;
    const preset = SHOP_TYPE_PRESETS[pendingShopType];
    setShopType(pendingShopType);
    if (preset) {
      const nextTags = isHi ? preset.tagsHi : preset.tagsEn;
      setupShop({ shopType: pendingShopType, customTags: nextTags });
      showToast({
        message: isHi ? 'शॉप टाइप के हिसाब से टैग सेट हो गए!' : 'Category tags updated for your shop!',
        type: 'success'
      });
    }
    setPendingShopType(null);
  };

  const handleAddTag = () => {
    const cleaned = newTag.trim();
    if (!cleaned) return;
    const current = shop.customTags || [];
    if (current.includes(cleaned)) {
      setNewTag('');
      return;
    }
    updateCustomTags([...current, cleaned]);
    setNewTag('');
  };

  const handleRemoveTag = (tagToRemove) => {
    updateCustomTags((shop.customTags || []).filter((tg) => tg !== tagToRemove));
  };

  const handleBackup = async () => {
    setIsBackingUp(true);
    try {
      const exportedAt = await backupData();
      if (exportedAt) {
        showToast({
          message: isHi ? 'बैकअप तैयार हो गया!' : 'Backup saved!',
          type: 'success'
        });
      }
    } catch (err) {
      showToast({
        message: (isHi ? 'बैकअप नहीं बन पाया: ' : 'Backup failed: ') + (err?.message || ''),
        type: 'error'
      });
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleRestoreFilePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await readFileAsText(file);
      const validated = parseAndValidateBackup(text);
      setPendingRestore(validated);
      triggerHaptic('medium');
    } catch {
      showToast({
        message: isHi ? 'ये सही बैकअप फ़ाइल नहीं है।' : 'That backup file looks invalid.',
        type: 'error'
      });
    }
    e.target.value = '';
  };

  const applyRestore = (mode) => {
    if (!pendingRestore) return;
    restoreFromBackup(pendingRestore, mode);
    setPendingRestore(null);
    showToast({
      message: isHi ? 'डेटा वापस आ गया!' : 'Backup restored!',
      type: 'success'
    });
  };

  const handleLoadMockData = (e) => {
    e.preventDefault();
    if (mockCode.trim() !== 'karanisthebest') {
      triggerHaptic('error');
      setMockError(isHi ? 'गलत कोड! सही कोड डालें।' : 'Wrong code! Try again.');
      return;
    }
    const mockPayload = buildMockTestData(lang);
    restoreFromBackup(mockPayload, 'merge');
    setMockCode('');
    setMockError('');
    setShowMockSheet(false);
    showToast({
      message: isHi
        ? 'टेस्ट डेटा लोड हो गया! अब सारे फ़ीचर चेक करो 🎉'
        : 'Mock test data loaded! Test away 🎉',
      type: 'success',
      duration: 4000
    });
  };

  const handleExportCsv = async (kind) => {
    try {
      triggerHaptic('light');
      const res =
        kind === 'accounts'
          ? await exportCustomersCsv(allAccounts, lang)
          : await exportTransactionsCsv(transactions, allAccounts, lang);
      if (!res?.cancelled) {
        showToast({ message: isHi ? 'CSV फाइल तैयार है!' : 'CSV exported!', type: 'success' });
      }
    } catch {
      showToast({ message: isHi ? 'CSV नहीं बन पाई।' : 'Export failed.', type: 'error' });
    }
  };

  const shopTypeOptions = Object.entries(SHOP_TYPE_PRESETS).map(([key, preset]) => ({
    value: key,
    label: isHi ? preset.labelHi : preset.labelEn,
    icon: Store
  }));

  const creditLimitOptions = [1000, 2000, 3000, 5000, 10000, 20000, 50000].map((val) => ({
    value: String(val),
    label: formatCurrency(val),
    icon: Wallet
  }));

  return (
    <div className="space-y-4 pb-4">
      {/* Page Title */}
      <div className="px-0.5">
        <h2 className="text-[22px] font-extrabold text-ink tracking-[-0.025em] leading-tight">
          {isHi ? 'सेटिंग्स' : 'Settings'}
        </h2>
        <p className="text-xs text-ink-muted font-medium mt-0.5">
          {isHi ? 'दुकान, लुक, बैकअप और सब कुछ यहाँ से कंट्रोल करें' : 'Customize your shop, look, tags & backups'}
        </p>
      </div>

      {/* 1. Shop Profile Card */}
      <section className="lg-elevated rounded-[26px] p-4 space-y-3.5">
        <div className="flex items-center gap-3">
          <label className="relative cursor-pointer shrink-0 group">
            <div className="w-15 h-15 rounded-[18px] lg-subtile overflow-hidden flex items-center justify-center">
              {logo ? (
                <img src={logo} alt="Shop" className="w-full h-full object-cover" />
              ) : (
                <Store className="w-7 h-7 text-blue-600 dark:text-sky-400" />
              )}
            </div>
            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full lg-pill-brand text-white flex items-center justify-center">
              <Camera className="w-3 h-3" />
            </div>
            <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
          </label>

          <div className="min-w-0 flex-1">
            <h3 className="text-[15.5px] font-extrabold text-ink truncate">
              {shop.shopName || (isHi ? 'आपकी दुकान' : 'Your Shop')}
            </h3>
            <p className="text-xs text-ink-muted truncate">
              {shop.ownerName || t.ownerName} • {shop.phone || t.noPhone}
            </p>
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
              <span className="px-2 py-0.5 rounded-full lg-subtile text-[9.5px] font-bold text-ink-secondary tabular-nums">
                {allAccounts.length} {isHi ? 'खाते' : 'accounts'}
              </span>
              <span className="px-2 py-0.5 rounded-full lg-subtile text-[9.5px] font-bold text-ink-secondary tabular-nums">
                {transactions.length} {t.entries}
              </span>
              {logo && (
                <button
                  type="button"
                  onClick={() => {
                    setLogo(null);
                    setupShop({ logo: null });
                  }}
                  className="text-[10px] font-bold text-rose-500 hover:underline ml-0.5"
                >
                  {isHi ? 'फ़ोटो हटाएं' : 'Remove photo'}
                </button>
              )}
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-2.5 pt-1 border-t border-glass">
          <div>
            <label className="block text-[11px] font-bold text-ink-muted mb-1">
              {isHi ? 'दुकान का टाइप' : 'Shop Type'}
            </label>
            <GlassSelect
              value={shopType}
              onChange={handleShopTypeChange}
              title={isHi ? 'आपकी दुकान किस चीज़ की है?' : 'Pick your shop type'}
              options={shopTypeOptions}
              triggerClassName="w-full"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-ink-muted mb-1">{t.shopName}</label>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder={isHi ? 'जैसे: श्री राम किराना स्टोर' : 'e.g. Sharma General Store'}
                className="w-full px-3.5 py-2.5 rounded-2xl lg-input text-xs font-semibold"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-ink-muted mb-1">{t.ownerName}</label>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl lg-input text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-ink-muted mb-1">{t.phone}</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl lg-input text-xs font-semibold tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-ink-muted mb-1">{t.upiId}</label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="9876543210@upi"
                className="w-full px-3.5 py-2.5 rounded-2xl lg-input text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-ink-muted mb-1">{t.address}</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={isHi ? 'मेन मार्केट, गाँव/शहर' : 'Main market, city'}
                className="w-full px-3.5 py-2.5 rounded-2xl lg-input text-xs font-semibold"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-[16px] lg-tint-brand text-white font-bold text-xs flex items-center justify-center gap-1.5 glass-sheen press-btn"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>{t.save}</span>
          </button>
        </form>
      </section>

      {/* 2. Look, Theme & Language */}
      <section className="lg-surface rounded-[24px] p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-extrabold text-ink">
          <Sparkles className="w-4 h-4 text-blue-600" />
          <span>{t.appearance}</span>
        </div>

        <GlassSegmentedControl
          layoutId="settings-theme-seg"
          value={themeMode}
          onChange={setThemeMode}
          size="sm"
          options={[
            { value: 'light', label: t.lightGlass, icon: Sun },
            { value: 'dark', label: t.darkGlass, icon: Moon },
            { value: 'system', label: t.systemTheme, icon: Smartphone }
          ]}
        />

        <div className="pt-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-ink-muted mb-1.5">
            <Globe className="w-3.5 h-3.5" />
            <span>{t.languageLabel}</span>
          </div>
          <GlassSegmentedControl
            layoutId="settings-lang-seg"
            value={lang}
            onChange={(val) => setLang(val)}
            size="sm"
            options={[
              { value: 'hi', label: 'हिन्दी (बोलचाल)' },
              { value: 'en', label: 'English (Casual)' }
            ]}
          />
        </div>

        <div className="space-y-2 pt-1">
          <GlassToggle
            icon={Zap}
            checked={reduceBlur}
            onChange={setReduceBlur}
            label={t.reduceBlur}
            description={isHi ? 'पुराने फ़ोन पर और तेज़ चलेगा' : 'Smoother on older phones'}
          />
          <GlassToggle
            icon={EyeOff}
            checked={hideBalances}
            onChange={setHideBalances}
            label={t.hideBalances}
            description={isHi ? 'ग्राहक के सामने रकम ब्लर रहेगी' : 'Blur money when customers look'}
          />
          <GlassToggle
            icon={Lock}
            checked={Boolean(shop.pinEnabled && shop.pinCode)}
            onChange={(val) => {
              if (val) {
                setShowPinSetup(true);
              } else {
                triggerHaptic('medium');
                setShowPinOffConfirm(true);
              }
            }}
            label={isHi ? '4-अंक ऐप लॉक (PIN)' : '4-Digit App Lock (PIN)'}
            description={isHi ? 'ऐप खोलते वक्त पिन पूछेगा' : 'Require PIN when opening app'}
          />
        </div>
      </section>

      {/* 3. Custom Item Tags */}
      <section className="lg-surface rounded-[24px] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-extrabold text-ink">
            <Tag className="w-4 h-4 text-indigo-600" />
            <span>{isHi ? 'अपने हिसाब के टैग' : 'Your Item Tags'}</span>
          </div>
          <span className="text-[10px] font-bold text-ink-muted">
            {(shop.customTags || []).length}
          </span>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTag();
              }
            }}
            placeholder={isHi ? 'नया टैग लिखें (जैसे: चाय)' : 'Add tag (e.g. Recharge)'}
            className="flex-1 px-3 py-2 rounded-2xl lg-input text-xs font-semibold"
          />
          <button
            type="button"
            onClick={handleAddTag}
            className="px-3.5 py-2 rounded-[16px] lg-pill-brand text-white text-xs font-bold flex items-center gap-1 press-btn"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isHi ? 'जोड़ें' : 'Add'}</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(shop.customTags || []).map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full lg-pill text-[11px] font-bold text-ink"
            >
              <span>{tag}</span>
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                className="text-ink-muted hover:text-rose-500 p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      </section>

      {/* 4. Bill & Credit Preferences */}
      <section className="lg-surface rounded-[24px] p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-extrabold text-ink">
          <Receipt className="w-4 h-4 text-emerald-600" />
          <span>{isHi ? 'बिल और लिमिट सेटिंग्स' : 'Bill & Limit Defaults'}</span>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-ink-muted mb-1">
            {isHi ? 'नए ग्राहक की डिफ़ॉल्ट लिमिट' : 'Default Credit Limit'}
          </label>
          <GlassSelect
            value={defaultLimit}
            onChange={(val) => {
              setDefaultLimit(val);
              setupShop({ defaultCreditLimit: Number(val) });
            }}
            title={isHi ? 'डिफ़ॉल्ट उधार लिमिट चुनें' : 'Pick default limit'}
            options={creditLimitOptions}
            triggerClassName="w-full"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-ink-muted mb-1">
            {isHi ? 'बिल के नीचे का मैसेज' : 'Bill Footer Message'}
          </label>
          <input
            type="text"
            value={billFooter}
            onChange={(e) => setBillFooter(e.target.value)}
            onBlur={() => setupShop({ billFooter: billFooter.trim() })}
            placeholder={isHi ? 'जैसे: धन्यवाद, फिर पधारें!' : 'e.g. Thanks for shopping with us!'}
            className="w-full px-3.5 py-2.5 rounded-2xl lg-input text-xs font-semibold"
          />
        </div>

        {/* Live Receipt Design Picker & Preview (Watermark is permanent) */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold text-ink-muted">
              {isHi ? 'रसीद डिज़ाइन चुनें' : 'Pick Receipt Design'}
            </label>
            <span className="text-[10px] font-bold text-blue-600">
              {isHi ? 'लाइव प्रीव्यू' : 'Live Preview'}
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
                    setupShop({ receiptStyle: st.id });
                  }}
                  className={`px-2.5 py-2 rounded-2xl text-left transition-all active:scale-95 border ${
                    isOddLast ? 'col-span-2' : ''
                  } ${
                    active
                      ? st.id === 'mono'
                        ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                        : 'bg-gradient-to-r from-blue-600/15 to-indigo-600/15 border-blue-500/45 shadow-sm'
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

          {(RECEIPT_STYLES.find((s) => s.id === receiptStyle)?.supportsAccent) && (
            <div className="flex items-center justify-between gap-2 px-0.5">
              <span className="text-[10px] font-bold text-ink-muted">
                {isHi ? 'बिल कलर थीम' : 'Bill Accent'}
              </span>
              <div className="flex items-center gap-1.5">
                {RECEIPT_ACCENTS.map((acc) => {
                  const selected = receiptAccent === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setReceiptAccent(acc.id);
                        setupShop({
                          receiptPrefs: {
                            ...mergeReceiptPrefs(shop.receiptPrefs),
                            accent: acc.id
                          }
                        });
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
            </div>
          )}

          <ReceiptStylePreview
            styleId={receiptStyle}
            accentId={receiptAccent}
            shop={{ ...shop, shopName, ownerName, phone, billFooter }}
            lang={lang}
          />
        </div>
      </section>

      {/* 5. Backup, Restore & Storage Vault */}
      <section className="lg-surface rounded-[24px] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-extrabold text-ink">
            <HardDrive className="w-4 h-4 text-sky-600" />
            <span>{isHi ? 'बैकअप और डेटा' : 'Backup & Data'}</span>
          </div>
          <span className="text-[10px] font-bold text-ink-muted tabular-nums">
            {storage.kb} KB / 5 MB
          </span>
        </div>

        {/* Storage bar */}
        <div className="space-y-1">
          <div className="h-2 rounded-full bg-slate-500/15 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                storage.percent > 80
                  ? 'bg-gradient-to-r from-rose-500 to-orange-500'
                  : 'bg-gradient-to-r from-blue-500 to-indigo-500'
              }`}
              style={{ width: `${Math.max(2, storage.percent)}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-semibold text-ink-muted tabular-nums">
            <span>
              {allAccounts.length} {isHi ? 'खाते' : 'accounts'} • {transactions.length} {t.entries} • {sales.length} {isHi ? 'बिल' : 'bills'} • {catalog.length} {isHi ? 'आइटम' : 'items'}
            </span>
            <span>
              {shop.lastBackupAt
                ? `${isHi ? 'आख़िरी:' : 'Last:'} ${formatRelativeDate(shop.lastBackupAt)}`
                : isHi
                ? 'अभी बैकअप नहीं'
                : 'No backup yet'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleBackup}
            disabled={isBackingUp}
            className="py-2.5 px-3 rounded-2xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-600 font-extrabold text-xs flex items-center justify-center gap-1.5 press-btn disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{isHi ? 'बैकअप लें' : 'Backup JSON'}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="py-2.5 px-3 rounded-2xl bg-blue-500/12 border border-blue-500/25 text-blue-600 font-extrabold text-xs flex items-center justify-center gap-1.5 press-btn"
          >
            <Upload className="w-4 h-4" />
            <span>{isHi ? 'रिस्टोर करें' : 'Restore JSON'}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json,text/plain,application/octet-stream"
            onChange={handleRestoreFilePick}
            className="hidden"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleExportCsv('accounts')}
            className="py-2 px-3 rounded-2xl lg-input text-ink-secondary font-bold text-[11px] flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>{isHi ? 'खाता CSV' : 'Accounts CSV'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportCsv('ledger')}
            className="py-2 px-3 rounded-2xl lg-input text-ink-secondary font-bold text-[11px] flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-600" />
            <span>{isHi ? 'लेजर CSV' : 'Ledger CSV'}</span>
          </button>
        </div>

        {/* Archive Bin Trigger */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic('selection');
            setShowArchiveSheet(true);
          }}
          className="w-full py-2.5 px-3 rounded-2xl lg-input flex items-center justify-between text-xs font-bold text-ink active:scale-[0.99] transition-transform"
        >
          <span className="flex items-center gap-2">
            <Archive className="w-4 h-4 text-amber-500" />
            <span>{isHi ? 'छुपाए गए खाते (Archive)' : 'Archived Accounts'}</span>
          </span>
          <span className="px-2 py-0.5 rounded-full lg-pill text-[10px] font-extrabold tabular-nums">
            {archivedCustomers.length}
          </span>
        </button>

        {/* Danger Reset */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic('heavy');
            setShowPurgeConfirm(true);
          }}
          className="w-full py-2.5 px-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-extrabold flex items-center justify-between active:scale-[0.99] transition-transform"
        >
          <span className="flex items-center gap-2">
            <Trash2 className="w-4 h-4" />
            <span>{t.clearSampleData}</span>
          </span>
          <span className="text-[10px] opacity-80">{isHi ? 'साफ़ करें' : 'Reset'}</span>
        </button>

        {/* Protected Mock Test Data Loader */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic('selection');
            setMockError('');
            setShowMockSheet(true);
          }}
          className="w-full py-2.5 px-3 rounded-2xl bg-violet-500/10 border border-violet-500/25 text-violet-600 text-xs font-extrabold flex items-center justify-between active:scale-[0.99] transition-transform"
        >
          <span className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4" />
            <span>{isHi ? 'मॉक टेस्ट डेटा (कोड से)' : 'Load Mock Test Data'}</span>
          </span>
          <Lock className="w-3.5 h-3.5 opacity-80" />
        </button>
      </section>

      {/* 6. Support & About */}
      <section className="lg-surface rounded-[24px] p-4 space-y-2.5">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('success');
            openKaranSupportChat();
          }}
          className="w-full py-3 px-4 rounded-[18px] lg-tint-emerald text-white font-bold text-xs flex items-center justify-between glass-sheen press-btn"
        >
          <div className="flex items-center gap-2.5">
            <MessageCircle className="w-5 h-5 fill-current" />
            <div className="text-left">
              <div>{t.getHelp}</div>
              <div className="text-[10px] text-emerald-50/90 font-medium">WhatsApp: 7054937918 (Karan)</div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white/20 text-[10px] font-bold">
            {isHi ? 'चैट करें' : 'Chat'}
          </span>
        </button>

        <div className="pt-1 text-center">
          <span className="text-[10px] font-semibold text-ink-muted inline-flex items-center gap-1">
            AltumKhata v2.0 • {t.madeWithLove}{' '}
            <Heart className="w-3 h-3 text-rose-400 fill-rose-400" />
          </span>
        </div>
      </section>

      {/* Archived Accounts Sheet */}
      <GlassSheet
        isOpen={showArchiveSheet}
        onClose={() => setShowArchiveSheet(false)}
        maxWidth="max-w-sm"
      >
        <div className="p-4 pt-2">
          <div className="flex items-center justify-between pb-3 mb-2 border-b border-glass">
            <h3 className="font-extrabold text-sm text-ink">
              {isHi ? 'छुपाए गए खाते' : 'Archived Accounts'}
            </h3>
            <button
              type="button"
              onClick={() => setShowArchiveSheet(false)}
              className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink-secondary"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {archivedCustomers.length === 0 ? (
            <p className="text-xs text-ink-muted text-center py-8">
              {isHi ? 'कोई खाता आर्काइव नहीं है।' : 'No archived accounts yet.'}
            </p>
          ) : (
            <div className="space-y-2 max-h-[50dvh] overflow-y-auto no-scrollbar">
              {archivedCustomers.map((c) => (
                <div key={c.id} className="p-3 rounded-2xl lg-input flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-ink truncate">{c.name}</div>
                    <div className="text-[10px] text-ink-muted tabular-nums">
                      {formatCurrency(c.balance)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      restoreCustomer(c.id);
                      showToast({ message: isHi ? 'खाता वापस आ गया!' : 'Account restored!', type: 'success' });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-[11px] font-bold flex items-center gap-1 active:scale-95"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{isHi ? 'वापस लाएं' : 'Restore'}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </GlassSheet>

      {/* Restore Mode Picker Sheet (Merge vs Replace) */}
      <GlassSheet
        isOpen={Boolean(pendingRestore)}
        onClose={() => setPendingRestore(null)}
        maxWidth="max-w-sm"
      >
        <div className="p-5 pt-2 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/15 text-blue-600 flex items-center justify-center mx-auto">
            <Upload className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-black text-ink">
              {isHi ? 'बैकअप मिल गया!' : 'Backup Ready'}
            </h3>
            <p className="text-xs text-ink-muted mt-1 tabular-nums">
              {pendingRestore?.counts.customers || 0} {isHi ? 'खाते' : 'accounts'} •{' '}
              {pendingRestore?.counts.transactions || 0} {t.entries} •{' '}
              {pendingRestore?.counts.cashbook || 0} {t.cashbook}
            </p>
          </div>
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => applyRestore('merge')}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-extrabold shadow-md active:scale-95 transition-transform"
            >
              {isHi ? 'मौजूदा डेटा में जोड़ें (Merge)' : 'Merge with current data'}
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('heavy');
                setShowReplaceConfirm(true);
              }}
              className="w-full py-3 rounded-2xl bg-rose-500/12 border border-rose-500/25 text-rose-600 text-xs font-extrabold active:scale-95 transition-transform"
            >
              {isHi ? 'सब बदलकर यही डालो (Replace)' : 'Replace all current data'}
            </button>
            <button
              type="button"
              onClick={() => setPendingRestore(null)}
              className="w-full py-2.5 rounded-2xl lg-pill text-ink-secondary text-xs font-bold"
            >
              {t.cancel}
            </button>
          </div>
        </div>
      </GlassSheet>

      {/* Mock Test Data Unlock Sheet */}
      <GlassSheet
        isOpen={showMockSheet}
        onClose={() => {
          setShowMockSheet(false);
          setMockError('');
        }}
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleLoadMockData} className="p-5 pt-2 space-y-3 text-center">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/15 text-violet-600 flex items-center justify-center mx-auto">
            <FlaskConical className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-black text-ink">
              {isHi ? 'मॉक टेस्ट डेटा डालें' : 'Unlock Mock Test Data'}
            </h3>
            <p className="text-xs text-ink-muted mt-1 leading-relaxed">
              {isHi
                ? 'टेस्ट ग्राहक, सप्लायर, 7 दिन का हिसाब, ओवरड्यू और कैशबुक जोड़ने के लिए सीक्रेट कोड डालें।'
                : 'Enter the secret code to load sample customers, suppliers, 7-day entries, overdue alerts & cashbook.'}
            </p>
          </div>

          <input
            type="password"
            value={mockCode}
            onChange={(e) => {
              setMockCode(e.target.value);
              if (mockError) setMockError('');
            }}
            placeholder={isHi ? 'कोड लिखें...' : 'Enter code...'}
            className="w-full px-4 py-3 rounded-2xl lg-input text-sm font-bold text-center"
            autoComplete="off"
          />

          {mockError && (
            <p className="text-xs font-bold text-rose-500">{mockError}</p>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowMockSheet(false)}
              className="flex-1 py-2.5 rounded-2xl lg-pill text-ink-secondary text-xs font-bold"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-xs font-extrabold shadow-md active:scale-95 transition-transform"
            >
              {isHi ? 'अनलॉक और लोड' : 'Unlock & Load'}
            </button>
          </div>
        </form>
      </GlassSheet>

      {/* Shop Type Change Confirmation */}
      <GlassDialog
        isOpen={Boolean(pendingShopType)}
        onClose={() => setPendingShopType(null)}
        onConfirm={applyShopTypeChange}
        title={isHi ? 'शॉप टाइप बदलें?' : 'Change shop type?'}
        message={
          isHi
            ? 'शॉप टाइप बदलने से आपके पुराने आइटम टैग्स नए प्रीसेट से बदल जाएंगे।'
            : 'Changing shop type will replace your current item tags with the new preset.'
        }
        confirmText={isHi ? 'हाँ, बदलो' : 'Yes, Change'}
        cancelText={t.cancel}
        type="info"
      />

      {/* PIN Off Confirmation */}
      <GlassDialog
        isOpen={showPinOffConfirm}
        onClose={() => setShowPinOffConfirm(false)}
        onConfirm={() => {
          setShowPinOffConfirm(false);
          setupShop({ pinEnabled: false, pinCode: '' });
          showToast({ message: isHi ? 'ऐप लॉक ऑफ़ हो गया' : 'App lock turned off', type: 'info' });
        }}
        title={isHi ? 'ऐप लॉक बंद करें?' : 'Turn off App Lock?'}
        message={
          isHi
            ? 'ऐप लॉक ऑफ़ करने के बाद कोई भी सीधे आपका खाता खोल सकेगा।'
            : 'Anyone with your phone will be able to open your ledger without a PIN.'
        }
        confirmText={isHi ? 'हाँ, बंद करो' : 'Yes, Turn Off'}
        cancelText={t.cancel}
        type="danger"
      />

      {/* Double Confirmation for Full Replace Restore */}
      <GlassDialog
        isOpen={showReplaceConfirm && Boolean(pendingRestore)}
        onClose={() => setShowReplaceConfirm(false)}
        onConfirm={() => {
          setShowReplaceConfirm(false);
          applyRestore('replace');
        }}
        title={isHi ? 'पक्का पूरा डेटा रिप्लेस करें?' : 'Replace ALL current data?'}
        message={
          isHi
            ? `अभी का सारा डेटा हटकर बैकअप (${pendingRestore?.counts.customers || 0} अकाउंट, ${pendingRestore?.counts.transactions || 0} एंट्री) से बदल जाएगा।`
            : `All existing data will be replaced with this backup (${pendingRestore?.counts.customers || 0} accounts, ${pendingRestore?.counts.transactions || 0} entries).`
        }
        confirmText={isHi ? 'हाँ, रिप्लेस करो' : 'Yes, Replace'}
        cancelText={t.cancel}
        type="danger"
      />

      {/* Purge Confirmation Dialog */}
      <GlassDialog
        isOpen={showPurgeConfirm}
        onClose={() => setShowPurgeConfirm(false)}
        onConfirm={() => {
          setShowPurgeConfirm(false);
          purgeAllData();
          showToast({ message: t.clearSampleSuccess, type: 'success' });
        }}
        title={t.clearSampleTitle}
        message={t.clearSampleMsg}
        confirmText={t.yesDelete}
        cancelText={t.cancel}
        type="danger"
      />
      {showPinSetup && (
        <PinLockScreen
          mode="setup"
          onCancel={() => setShowPinSetup(false)}
          onSetPin={(pin) => {
            setupShop({ pinEnabled: true, pinCode: pin });
            onPinCreated?.();
            setShowPinSetup(false);
            showToast({ message: isHi ? 'ऐप लॉक चालू हो गया!' : 'App lock enabled!', type: 'success' });
          }}
        />
      )}
    </div>
  );
};
