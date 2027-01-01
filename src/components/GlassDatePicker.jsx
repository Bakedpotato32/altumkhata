import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, X, Check, Sparkles } from 'lucide-react';
import { GlassSheet } from './GlassSheet';
import { useLanguage, parseLocalDate, formatLocalYMD } from '../context/LanguageContext';
import { triggerHaptic } from '../utils/haptics';

export const GlassDatePicker = ({ isOpen, onClose, value, onChange, title }) => {
  const { t, monthNames, weekdayNames } = useLanguage();

  // Hooks MUST always run unconditionally (fixes Rules of Hooks bug)
  const [viewDate, setViewDate] = useState(() => {
    const parsed = parseLocalDate(value) || new Date();
    return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
  });
  const [selectedDateStr, setSelectedDateStr] = useState(value || '');

  // Re-sync when opened with a new value
  useEffect(() => {
    if (!isOpen) return;
    const parsed = parseLocalDate(value) || new Date();
    setViewDate(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
    setSelectedDateStr(value || '');
  }, [isOpen, value]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startDayOffset = new Date(year, month, 1).getDay();
  const todayStr = formatLocalYMD(new Date());

  const prevMonth = () => {
    triggerHaptic('light');
    setViewDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    triggerHaptic('light');
    setViewDate(new Date(year, month + 1, 1));
  };

  const handleSelectDay = (dayNum) => {
    triggerHaptic('selection');
    setSelectedDateStr(formatLocalYMD(new Date(year, month, dayNum)));
  };

  const applyPreset = (type) => {
    triggerHaptic('medium');
    const today = new Date();
    let target = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    if (type === 'tomorrow') {
      target.setDate(target.getDate() + 1);
    } else if (type === '7days') {
      target.setDate(target.getDate() + 7);
    } else if (type === '15days') {
      target.setDate(target.getDate() + 15);
    } else if (type === 'next1st') {
      target = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    } else if (type === '30days') {
      target.setDate(target.getDate() + 30);
    }

    setSelectedDateStr(formatLocalYMD(target));
    setViewDate(new Date(target.getFullYear(), target.getMonth(), 1));
  };

  const handleConfirm = () => {
    triggerHaptic('success');
    onChange(selectedDateStr);
    onClose();
  };

  const handleClear = () => {
    triggerHaptic('selection');
    onChange('');
    onClose();
  };

  const presets = [
    { id: 'tomorrow', label: t.presetTomorrow },
    { id: '7days', label: t.preset7d },
    { id: '15days', label: t.preset15d },
    { id: 'next1st', label: t.presetNext1st },
    { id: '30days', label: t.preset30d }
  ];

  return (
    <GlassSheet isOpen={isOpen} onClose={onClose} maxWidth="max-w-sm" zIndex={99995}>
      <div className="p-5 pt-2 overflow-y-auto no-scrollbar">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-glass">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-600 flex items-center justify-center">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-ink text-sm">
                {title || t.pickDateTitle}
              </h3>
              <p className="text-[11px] text-ink-muted font-semibold tabular-nums">
                {selectedDateStr || t.selectDate}
              </p>
            </div>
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

        {/* Smart Presets */}
        <div className="my-3">
          <div className="flex items-center gap-1 text-[10px] font-bold text-ink-muted uppercase tracking-wider mb-1.5">
            <Sparkles className="w-3 h-3 text-amber-500" />
            <span>{t.smartPresets}</span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {presets.map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => applyPreset(p.id)}
                className="px-2.5 py-1.5 rounded-xl lg-input hover:border-blue-400 text-[11px] font-bold text-ink-secondary whitespace-nowrap active:scale-95 transition-all"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Month Navigator */}
        <div className="flex items-center justify-between px-1.5 py-2 mb-2.5 rounded-2xl lg-input">
          <button
            type="button"
            onClick={prevMonth}
            className="w-8 h-8 rounded-xl lg-pill flex items-center justify-center text-ink active:scale-90 transition-transform"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="font-extrabold text-sm text-ink">
            {monthNames[month]} {year}
          </span>

          <button
            type="button"
            onClick={nextMonth}
            className="w-8 h-8 rounded-xl lg-pill flex items-center justify-center text-ink active:scale-90 transition-transform"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Weekdays */}
        <div className="grid grid-cols-7 gap-1 text-center mb-1">
          {weekdayNames.map((w, idx) => (
            <span
              key={w}
              className={`text-[10px] font-bold uppercase ${
                idx === 0 ? 'text-rose-500' : 'text-ink-muted'
              }`}
            >
              {w}
            </span>
          ))}
        </div>

        {/* Calendar Grid — fixed 6 rows so switching months never resizes the sheet */}
        <div className="grid grid-cols-7 grid-rows-6 gap-1 h-[236px]">
          {Array.from({ length: startDayOffset }).map((_, i) => (
            <div key={`empty-${i}`} className="h-9" />
          ))}

          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const thisDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const isSelected = selectedDateStr === thisDateStr;
            const isToday = todayStr === thisDateStr;

            return (
              <button
                type="button"
                key={dayNum}
                onClick={() => handleSelectDay(dayNum)}
                className={`h-9 rounded-xl text-xs font-bold tabular-nums transition-all flex flex-col items-center justify-center active:scale-90 ${
                  isSelected
                    ? 'bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30'
                    : isToday
                    ? 'bg-blue-500/15 text-blue-600 border border-blue-500/40'
                    : 'text-ink hover:bg-slate-500/10'
                }`}
              >
                <span>{dayNum}</span>
                {isToday && !isSelected && (
                  <span className="w-1 h-1 rounded-full bg-blue-500 -mt-0.5" />
                )}
              </button>
            );
          })}
        </div>

        {/* Actions */}
        <div className="flex gap-2 mt-4 pt-3 border-t border-glass">
          <button
            type="button"
            onClick={handleClear}
            className="flex-1 py-2.5 rounded-xl lg-pill text-ink-secondary font-bold text-xs active:scale-95 transition-transform"
          >
            {t.clear}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold text-xs shadow-md shadow-indigo-500/25 active:scale-95 transition-transform flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>{t.apply}</span>
          </button>
        </div>
      </div>
    </GlassSheet>
  );
};
