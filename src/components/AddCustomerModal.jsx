import React, { useState, useEffect } from 'react';
import { X, UserPlus, Camera, Calendar, Users, Building2, Check } from 'lucide-react';
import { GlassSheet } from './GlassSheet';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { GlassDatePicker } from './GlassDatePicker';
import { useLanguage } from '../context/LanguageContext';
import { compressImage } from '../utils/imageCompressor';
import { triggerHaptic } from '../utils/haptics';

const LIMIT_CHIPS = [1000, 3000, 5000, 10000, 20000];

export const AddCustomerModal = ({
  isOpen,
  onClose,
  onAddCustomer,
  onUpdateCustomer,
  editingCustomer = null,
  defaultAccountType = 'customer',
  defaultCreditLimit = 3000
}) => {
  const { t, lang } = useLanguage();
  const isHi = lang === 'hi';
  const isEdit = Boolean(editingCustomer);

  const [accountType, setAccountType] = useState(defaultAccountType);
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [village, setVillage] = useState('');
  const [creditLimit, setCreditLimit] = useState(String(defaultCreditLimit));
  const [openingBalance, setOpeningBalance] = useState('');
  const [promiseDate, setPromiseDate] = useState('');
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState(null);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingCustomer) {
      setAccountType(editingCustomer.accountType || 'customer');
      setName(editingCustomer.name || '');
      setNickname(editingCustomer.nickname || '');
      setPhone(editingCustomer.phone || '');
      setVillage(editingCustomer.village || '');
      setCreditLimit(String(editingCustomer.creditLimit || defaultCreditLimit));
      setOpeningBalance(editingCustomer.openingBalance ? String(editingCustomer.openingBalance) : '');
      setPromiseDate(editingCustomer.promiseDate || '');
      setNotes(editingCustomer.notes || '');
      setPhoto(editingCustomer.photo || null);
    } else {
      setAccountType(defaultAccountType);
      setName('');
      setNickname('');
      setPhone('');
      setVillage('');
      setCreditLimit(String(defaultCreditLimit));
      setOpeningBalance('');
      setPromiseDate('');
      setNotes('');
      setPhoto(null);
    }
  }, [isOpen, editingCustomer, defaultAccountType, defaultCreditLimit]);

  const handlePhotoCapture = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      triggerHaptic('light');
      const base64 = await compressImage(file, 200, 0.65);
      setPhoto(base64);
    } catch {
      // ignore invalid image
    }
    e.target.value = '';
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    let cleanPhone = phone.replace(/[^\d]/g, '');
    if (cleanPhone.length === 12 && cleanPhone.startsWith('91')) cleanPhone = cleanPhone.slice(2);
    if (cleanPhone.length === 11 && cleanPhone.startsWith('0')) cleanPhone = cleanPhone.slice(1);
    cleanPhone = cleanPhone.slice(0, 10);
    const parsedLimit = creditLimit === '' ? defaultCreditLimit : Number(creditLimit);
    const payload = {
      name: name.trim(),
      nickname: nickname.trim(),
      phone: cleanPhone,
      village: village.trim() || (isHi ? 'गाँव' : 'Local'),
      creditLimit: Number.isFinite(parsedLimit) && parsedLimit >= 0 ? parsedLimit : defaultCreditLimit,
      openingBalance: Number(openingBalance) || 0,
      accountType,
      promiseDate,
      notes: notes.trim(),
      photo
    };

    if (isEdit) {
      onUpdateCustomer?.(editingCustomer.id, payload);
    } else {
      onAddCustomer?.(payload);
    }
    onClose();
  };

  return (
    <>
      <GlassSheet
        isOpen={isOpen}
        onClose={onClose}
        maxWidth="max-w-lg"
        zIndex={9992}
        height="h-[88dvh]"
        maxHeight="max-h-[88dvh]"
      >
        <div className="p-5 pt-2 flex-1 min-h-0 overflow-y-auto no-scrollbar">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-glass">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-600 flex items-center justify-center">
                {accountType === 'supplier' ? <Building2 className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
              </div>
              <h3 className="text-base font-black text-ink">
                {isEdit
                  ? isHi ? 'खाता एडिट करें' : 'Edit Account'
                  : accountType === 'supplier'
                  ? isHi ? 'नया सप्लायर जोड़ें' : 'Add Supplier'
                  : t.addNewCustomer}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                onClose();
              }}
              className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink-secondary active:scale-90 transition-transform"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 mt-3">
            {/* Customer / Supplier Toggle */}
            <GlassSegmentedControl
              layoutId="add-account-type"
              size="sm"
              value={accountType}
              onChange={setAccountType}
              options={[
                { value: 'customer', label: t.customersTab, icon: Users },
                {
                  value: 'supplier',
                  label: t.suppliersTab,
                  icon: Building2,
                  activeBgClass: 'bg-gradient-to-r from-violet-600 to-purple-600 shadow-violet-500/25'
                }
              ]}
            />

            {/* Photo Upload */}
            <div className="flex items-center gap-3 p-2.5 rounded-2xl lg-input">
              <label className="relative cursor-pointer shrink-0">
                <div className="w-14 h-14 rounded-2xl border-2 border-dashed border-blue-400/60 lg-pill flex items-center justify-center overflow-hidden">
                  {photo ? (
                    <img src={photo} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <Camera className="w-5 h-5 text-ink-muted" />
                  )}
                </div>
                <input type="file" accept="image/*" onChange={handlePhotoCapture} className="hidden" />
              </label>
              <div className="min-w-0 flex-1">
                <span className="text-xs font-extrabold text-ink block">
                  {isHi ? 'फ़ोटो लगाएं (अगर चाहें)' : 'Add photo (optional)'}
                </span>
                <p className="text-[10px] text-ink-muted">
                  {isHi ? 'कार्ड और बिल पर दिखेगी' : 'Shown on card & bill'}
                </p>
              </div>
              {photo && (
                <button
                  type="button"
                  onClick={() => setPhoto(null)}
                  className="text-[10px] font-bold text-rose-500"
                >
                  {t.delete}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-ink-muted mb-1">
                  {isHi ? 'पूरा नाम *' : 'Full Name *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={isHi ? 'जैसे: रमेश पटेल' : 'e.g. Ramesh Patel'}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl lg-input text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-ink-muted mb-1">
                  {isHi ? 'उर्फ़ / पहचान' : 'Nickname'}
                </label>
                <input
                  type="text"
                  placeholder={isHi ? 'जैसे: मिस्त्री जी' : 'e.g. Tractor Ji'}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl lg-input text-xs font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-ink-muted mb-1">{t.village}</label>
                <input
                  type="text"
                  placeholder={isHi ? 'जैसे: मेन रोड' : 'e.g. Main Road'}
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl lg-input text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-ink-muted mb-1">{t.phone}</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  placeholder={isHi ? '10 अंक' : '10 digits'}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl lg-input text-xs font-semibold tabular-nums"
                />
              </div>
            </div>

            {/* Opening Balance + Promise Date */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-ink-muted mb-1">
                  {t.openingBalance}
                </label>
                <input
                  type="number"
                  step="any"
                  inputMode="decimal"
                  placeholder="0"
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl lg-input text-xs font-semibold tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-ink-muted mb-1">
                  {t.promiseDate}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setIsDatePickerOpen(true);
                  }}
                  className="w-full px-3 py-2.5 rounded-2xl lg-input text-xs font-semibold flex items-center justify-between text-left"
                >
                  <span className={promiseDate ? 'text-ink font-bold tabular-nums' : 'text-ink-subtle'}>
                    {promiseDate || t.selectDate}
                  </span>
                  <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
                </button>
              </div>
            </div>

            {/* Credit Limit + Quick Chips */}
            <div>
              <label className="block text-[11px] font-bold text-ink-muted mb-1">{t.creditLimit}</label>
              <input
                type="number"
                min="0"
                step="any"
                inputMode="numeric"
                value={creditLimit}
                onChange={(e) => setCreditLimit(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl lg-input text-xs font-semibold tabular-nums"
              />
              <div className="flex gap-1.5 mt-1.5 overflow-x-auto no-scrollbar">
                {LIMIT_CHIPS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setCreditLimit(String(amt));
                    }}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold tabular-nums transition-all ${
                      Number(creditLimit) === amt
                        ? 'bg-blue-600 text-white'
                        : 'lg-pill text-ink-secondary'
                    }`}
                  >
                    ₹{amt >= 1000 ? `${amt / 1000}k` : amt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-ink-muted mb-1">{t.addNote}</label>
              <input
                type="text"
                placeholder={isHi ? 'जैसे: हर महीने 5 तारीख को देते हैं' : 'e.g. Pays every 5th'}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl lg-input text-xs font-semibold"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold text-sm shadow-lg shadow-blue-500/25 active:scale-95 transition-transform flex items-center justify-center gap-1.5 glass-sheen mt-2"
            >
              <Check className="w-4.5 h-4.5 stroke-[2.6]" />
              <span>{t.save}</span>
            </button>
          </form>
        </div>
      </GlassSheet>

      <GlassDatePicker
        isOpen={isDatePickerOpen}
        onClose={() => setIsDatePickerOpen(false)}
        value={promiseDate}
        onChange={setPromiseDate}
        title={t.pickPromiseTitle}
      />
    </>
  );
};
