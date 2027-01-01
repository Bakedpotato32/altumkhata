import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Lock, Delete, X } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';
import { useLanguage } from '../context/LanguageContext';

export const PinLockScreen = ({
  mode = 'unlock', // 'unlock' | 'setup'
  expectedPin = '',
  onUnlock,
  onSetPin,
  onCancel
}) => {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';

  const [pin, setPin] = useState('');
  const [confirmStep, setConfirmStep] = useState(false);
  const [firstPin, setFirstPin] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);

  const triggerError = (msg) => {
    triggerHaptic('error');
    setError(msg);
    setShake(true);
    setTimeout(() => {
      setShake(false);
      setPin('');
    }, 420);
  };

  useEffect(() => {
    if (pin.length < 4) return;

    if (mode === 'unlock') {
      if (pin === expectedPin) {
        triggerHaptic('success');
        onUnlock?.();
      } else {
        triggerError(isHi ? 'गलत पिन! फिर से ट्राई करें।' : 'Wrong PIN, try again.');
      }
      return;
    }

    // setup mode
    if (!confirmStep) {
      setFirstPin(pin);
      setPin('');
      setConfirmStep(true);
      setError('');
    } else if (pin === firstPin) {
      triggerHaptic('success');
      onSetPin?.(pin);
    } else {
      setConfirmStep(false);
      setFirstPin('');
      triggerError(isHi ? 'दोनों पिन मैच नहीं हुए।' : 'PINs did not match.');
    }
  }, [pin, mode, expectedPin, confirmStep, firstPin, onUnlock, onSetPin, isHi]);

  const pressDigit = (d) => {
    if (pin.length >= 4) return;
    triggerHaptic('selection');
    setError('');
    setPin((prev) => prev + d);
  };

  const title =
    mode === 'unlock'
      ? isHi ? 'AltumKhata लॉक है' : 'AltumKhata is Locked'
      : confirmStep
      ? isHi ? 'पिन दोबारा डालें' : 'Confirm your PIN'
      : isHi ? 'नया 4-अंक पिन बनाएं' : 'Create a 4-digit PIN';

  const subtitle =
    mode === 'unlock'
      ? isHi ? 'खोलने के लिए अपना पिन डालें' : 'Enter your PIN to continue'
      : confirmStep
      ? isHi ? 'वही पिन एक बार फिर लिखें' : 'Re-enter the same PIN'
      : isHi ? 'आपका हिसाब सुरक्षित रहेगा' : 'Keep your shop ledger private';

  const rows = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9']
  ];

  return (
    <div className="fixed inset-0 z-[100001] flex flex-col items-center justify-center p-6">
      <div className="liquid-mesh-bg" />
      <div className="absolute inset-0 bg-slate-950/30 backdrop-blur-xl pointer-events-none" />

      <div className="relative w-full max-w-xs flex flex-col items-center text-center">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="absolute -top-6 right-0 w-9 h-9 rounded-full lg-pill flex items-center justify-center text-ink-secondary"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-xl shadow-indigo-500/35 glass-sheen mb-4">
          <Lock className="w-7 h-7" />
        </div>

        <h2 className="text-lg font-black text-ink">{title}</h2>
        <p className="text-xs text-ink-muted mt-1">{subtitle}</p>

        {/* PIN Dots */}
        <motion.div
          animate={shake ? { x: [0, -10, 10, -8, 8, 0] } : { x: 0 }}
          transition={{ duration: 0.35 }}
          className="flex items-center gap-4 my-6"
        >
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-4 h-4 rounded-full transition-all duration-150 border ${
                idx < pin.length
                  ? 'bg-blue-600 border-blue-500 scale-110 shadow-md shadow-blue-500/40'
                  : 'lg-pill border-white/60'
              }`}
            />
          ))}
        </motion.div>

        <div className="h-5 mb-2">
          {error && <p className="text-xs font-bold text-rose-500">{error}</p>}
        </div>

        {/* Tactile Liquid Glass Keypad */}
        <div className="w-full space-y-3">
          {rows.map((row, ri) => (
            <div key={ri} className="grid grid-cols-3 gap-3">
              {row.map((digit) => (
                <motion.button
                  key={digit}
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  onClick={() => pressDigit(digit)}
                  className="h-16 rounded-full lg-elevated text-xl font-black text-ink tabular-nums flex items-center justify-center"
                >
                  {digit}
                </motion.button>
              ))}
            </div>
          ))}
          <div className="grid grid-cols-3 gap-3">
            <div />
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={() => pressDigit('0')}
              className="h-16 rounded-full lg-elevated text-xl font-black text-ink tabular-nums flex items-center justify-center"
            >
              0
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={() => {
                triggerHaptic('selection');
                setPin((prev) => prev.slice(0, -1));
              }}
              className="h-16 rounded-full lg-pill text-ink-secondary flex items-center justify-center"
            >
              <Delete className="w-5 h-5" />
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  );
};
