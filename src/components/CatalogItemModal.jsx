import React, { useState, useEffect, useMemo } from 'react';
import { X, Check, Package, Layers, Sparkles } from 'lucide-react';
import { GlassSheet } from './GlassSheet';
import { GlassToggle } from './GlassToggle';
import {
  UNIT_LIST,
  ITEM_COLORS,
  ITEM_EMOJIS,
  CATALOG_CATEGORIES,
  getCompatiblePriceUnits,
  getUnitLabel
} from '../utils/units';
import { useLanguage } from '../context/LanguageContext';
import { triggerHaptic } from '../utils/haptics';

export const CatalogItemModal = ({
  isOpen,
  onClose,
  editingItem = null,
  onSave
}) => {
  const { lang, t } = useLanguage();
  const isHi = lang === 'hi';
  const isEdit = Boolean(editingItem);

  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🌾');
  const [color, setColor] = useState('amber');
  const [category, setCategory] = useState('');
  const [unit, setUnit] = useState('kg');
  const [priceUnit, setPriceUnit] = useState('kg');
  const [bagWeightKg, setBagWeightKg] = useState('50');
  const [sellPrice, setSellPrice] = useState('');
  const [bulkPrice, setBulkPrice] = useState('');
  const [bulkMinQty, setBulkMinQty] = useState('100');
  const [costPrice, setCostPrice] = useState('');
  const [trackStock, setTrackStock] = useState(true);
  const [stockQty, setStockQty] = useState('');
  const [lowStockAlert, setLowStockAlert] = useState('');
  const [note, setNote] = useState('');

  const categories = CATALOG_CATEGORIES[lang] || CATALOG_CATEGORIES.hi;

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setName(editingItem.name || '');
      setEmoji(editingItem.emoji || '📦');
      setColor(editingItem.color || 'brand');
      setCategory(editingItem.category || categories[0]);
      setUnit(editingItem.unit || 'kg');
      setPriceUnit(editingItem.priceUnit || editingItem.unit || 'kg');
      setBagWeightKg(String(editingItem.bagWeightKg || 50));
      setSellPrice(editingItem.sellPrice ? String(editingItem.sellPrice) : '');
      setBulkPrice(editingItem.bulkPrice ? String(editingItem.bulkPrice) : '');
      setBulkMinQty(editingItem.bulkMinQty ? String(editingItem.bulkMinQty) : '100');
      setCostPrice(editingItem.costPrice ? String(editingItem.costPrice) : '');
      setTrackStock(Boolean(editingItem.trackStock));
      setStockQty(editingItem.stockQty != null ? String(editingItem.stockQty) : '');
      setLowStockAlert(editingItem.lowStockAlert ? String(editingItem.lowStockAlert) : '');
      setNote(editingItem.note || '');
    } else {
      setName('');
      setEmoji('🌾');
      setColor('amber');
      setCategory(categories[0]);
      setUnit('kg');
      setPriceUnit('kg');
      setBagWeightKg('50');
      setSellPrice('');
      setBulkPrice('');
      setBulkMinQty('100');
      setCostPrice('');
      setTrackStock(true);
      setStockQty('');
      setLowStockAlert('');
      setNote('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingItem?.id]);

  const compatiblePriceUnits = useMemo(
    () => getCompatiblePriceUnits(unit, unit === 'bag' ? Number(bagWeightKg) || 0 : 0),
    [unit, bagWeightKg]
  );

  useEffect(() => {
    if (!compatiblePriceUnits.includes(priceUnit)) {
      setPriceUnit(compatiblePriceUnits[0] || unit);
    }
  }, [compatiblePriceUnits, priceUnit, unit]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !(Number(sellPrice) > 0)) return;
    onSave?.(
      {
        name: name.trim(),
        emoji,
        color,
        category: category || categories[0],
        unit,
        priceUnit,
        bagWeightKg: unit === 'bag' ? Number(bagWeightKg) || 50 : 0,
        sellPrice: Number(sellPrice) || 0,
        bulkPrice: Number(bulkPrice) || 0,
        bulkMinQty: Number(bulkPrice) > 0 ? Number(bulkMinQty) || 100 : 0,
        costPrice: Number(costPrice) || 0,
        trackStock,
        stockQty: trackStock ? Number(stockQty) || 0 : 0,
        lowStockAlert: trackStock ? Number(lowStockAlert) || 0 : 0,
        note: note.trim()
      },
      editingItem?.id || null
    );
    onClose();
  };

  const margin =
    Number(sellPrice) > 0 && Number(costPrice) > 0
      ? Math.round((Number(sellPrice) - Number(costPrice)) * 100) / 100
      : null;

  return (
    <GlassSheet
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="max-w-lg"
      zIndex={9998}
      height="h-[90dvh]"
      maxHeight="max-h-[90dvh]"
    >
      <div className="mx-3 mt-0.5 px-4 py-3 rounded-[22px] lg-pill-amber text-white flex items-center justify-between shrink-0 glass-sheen">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-white/22 border border-white/30 flex items-center justify-center text-lg">
            {emoji}
          </div>
          <div>
            <h3 className="text-[15.5px] font-extrabold leading-tight">
              {isEdit
                ? isHi ? 'आइटम एडिट करें' : 'Edit Item'
                : isHi ? 'नया आइटम जोड़ें' : 'Add New Item'}
            </h3>
            <p className="text-[11px] text-white/85 font-medium">
              {isHi ? 'वज़न, रिटेल & थोक रेट, स्टॉक सेव करें' : 'Save retail & bulk rates + stock'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center press-btn"
        >
          <X className="w-4 h-4 text-white" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
        <div className="px-4 py-3 space-y-3.5 overflow-y-auto no-scrollbar flex-1 min-h-0">
          {/* Name */}
          <div>
            <label className="block text-[11px] font-bold text-ink-muted mb-1">
              {isHi ? 'आइटम का नाम *' : 'Item Name *'}
            </label>
            <input
              type="text"
              required
              placeholder={isHi ? 'जैसे: गेहूँ, बासमती चावल, चीनी...' : 'e.g. Wheat, Rice, Sugar, Oil...'}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[18px] lg-input text-sm font-bold"
            />
          </div>

          {/* Emoji & Poppy Color Picker */}
          <div className="lg-surface rounded-[20px] p-3 space-y-2.5">
            <div>
              <span className="text-[10px] font-bold text-ink-muted block mb-1.5">
                {isHi ? 'आइकन चुनें' : 'Icon'}
              </span>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {ITEM_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setEmoji(em);
                    }}
                    className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center shrink-0 border press-btn ${
                      emoji === em ? 'lg-pill-amber border-white/60 scale-105' : 'lg-input'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-[10px] font-bold text-ink-muted block mb-1.5">
                {isHi ? 'कार्ड कलर' : 'Poppy Card Color'}
              </span>
              <div className="flex gap-2">
                {ITEM_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setColor(c.id);
                    }}
                    aria-label={c.id}
                    className={`w-7 h-7 rounded-full border-2 press-btn ${
                      color === c.id ? 'border-white scale-115 ring-2 ring-indigo-500/45 shadow-md' : 'border-white/50 opacity-80'
                    }`}
                    style={{ background: c.swatch }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Category Chips */}
          <div>
            <span className="text-[11px] font-bold text-ink-muted block mb-1.5">
              {isHi ? 'कैटेगरी' : 'Category'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    setCategory(cat);
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold press-btn ${
                    category === cat ? 'lg-pill-brand text-white' : 'lg-pill text-ink-secondary'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Unit */}
          <div className="lg-surface rounded-[20px] p-3 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
              <Package className="w-3.5 h-3.5 text-cyan-600" />
              <span>{isHi ? 'यूनिट / वज़न प्रकार' : 'Stock & Sale Unit'}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {UNIT_LIST.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    setUnit(u.id);
                  }}
                  className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold press-btn ${
                    unit === u.id ? 'lg-pill-cyan text-white' : 'lg-pill text-ink-secondary'
                  }`}
                >
                  {isHi ? u.shortHi : u.shortEn}
                </button>
              ))}
            </div>

            {unit === 'bag' && (
              <div className="flex items-center gap-2 pt-1">
                <span className="text-[11px] font-bold text-ink-muted shrink-0">
                  {isHi ? '1 बोरी = कितने kg?' : 'Weight per bag (kg):'}
                </span>
                <input
                  type="number"
                  step="any"
                  min="1"
                  inputMode="decimal"
                  value={bagWeightKg}
                  onChange={(e) => setBagWeightKg(e.target.value)}
                  className="w-20 px-2.5 py-1.5 rounded-xl lg-input text-xs font-bold text-center tabular-nums"
                />
                {[25, 50, 100].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setBagWeightKg(String(w))}
                    className={`px-2 py-1 rounded-full text-[10px] font-bold press-btn ${
                      Number(bagWeightKg) === w ? 'lg-pill-amber text-white' : 'lg-pill text-ink-secondary'
                    }`}
                  >
                    {w}kg
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Pricing Block: Retail, Bulk/Wholesale, Purchase Cost */}
          <div className="lg-surface rounded-[20px] p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-ink flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                {isHi ? 'कीमत (रिटेल और थोक)' : 'Retail & Bulk Pricing'}
              </span>
              {margin !== null && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold tabular-nums ${
                    margin >= 0 ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-600'
                  }`}
                >
                  {isHi ? 'मुनाफा:' : 'Margin:'} ₹{margin}/{getUnitLabel(priceUnit, lang)}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-ink-muted mb-1">
                  {isHi ? `रिटेल रेट * (₹/${getUnitLabel(priceUnit, lang)})` : `Retail Price * (₹/${getUnitLabel(priceUnit, lang)})`}
                </label>
                <input
                  type="number"
                  required
                  step="any"
                  min="0.01"
                  inputMode="decimal"
                  placeholder="32"
                  value={sellPrice}
                  onChange={(e) => setSellPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-2xl lg-input text-sm font-extrabold tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-ink-muted mb-1">
                  {isHi ? 'खरीद रेट (मुनाफे के लिए)' : 'Cost Price (optional)'}
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  inputMode="decimal"
                  placeholder="25"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-2xl lg-input text-sm font-bold tabular-nums"
                />
              </div>
            </div>

            {compatiblePriceUnits.length > 1 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold text-ink-muted">
                  {isHi ? 'रेट किस हिसाब से:' : 'Price per:'}
                </span>
                {compatiblePriceUnits.map((pu) => (
                  <button
                    key={pu}
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setPriceUnit(pu);
                    }}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold press-btn ${
                      priceUnit === pu ? 'lg-pill-brand text-white' : 'lg-pill text-ink-secondary'
                    }`}
                  >
                    /{getUnitLabel(pu, lang)}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-glass">
              <div>
                <label className="block text-[10px] font-bold text-amber-600 dark:text-amber-300 mb-1">
                  {isHi ? 'थोक / Bulk रेट (₹)' : 'Bulk / Wholesale Price'}
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  inputMode="decimal"
                  placeholder={isHi ? 'जैसे: 28' : 'e.g. 28'}
                  value={bulkPrice}
                  onChange={(e) => setBulkPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-2xl lg-input text-sm font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-amber-600 dark:text-amber-300 mb-1">
                  {isHi ? `कब लागू हो (${getUnitLabel(priceUnit, lang)}+)` : `Min Qty (${getUnitLabel(priceUnit, lang)}+)`}
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  inputMode="decimal"
                  placeholder="100"
                  value={bulkMinQty}
                  onChange={(e) => setBulkMinQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-2xl lg-input text-sm font-bold tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Stock Tracking */}
          <div className="lg-surface rounded-[20px] p-3 space-y-2.5">
            <GlassToggle
              icon={Layers}
              checked={trackStock}
              onChange={setTrackStock}
              label={isHi ? 'स्टॉक ट्रैक करें (बिकने पर घटेगा)' : 'Track stock quantity'}
              description={isHi ? 'कम होने पर होम पर अलर्ट दिखेगा' : 'Shows low-stock alert on Home'}
            />

            {trackStock && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="block text-[10px] font-bold text-ink-muted mb-1">
                    {isHi ? `मौजूदा स्टॉक (${getUnitLabel(unit, lang)})` : `Stock (${getUnitLabel(unit, lang)})`}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    inputMode="decimal"
                    placeholder="1000"
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className="w-full px-3 py-2 rounded-2xl lg-input text-sm font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-ink-muted mb-1">
                    {isHi ? 'लो-स्टॉक अलर्ट सीमा' : 'Low stock alert at'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    inputMode="decimal"
                    placeholder="200"
                    value={lowStockAlert}
                    onChange={(e) => setLowStockAlert(e.target.value)}
                    className="w-full px-3 py-2 rounded-2xl lg-input text-sm font-bold tabular-nums"
                  />
                </div>
              </div>
            )}
          </div>

          <input
            type="text"
            placeholder={isHi ? 'नोट (वैकल्पिक, जैसे: MP लोकवान गेहूँ)' : 'Note (optional, brand/grade)'}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-[16px] lg-input text-xs font-semibold"
          />
        </div>

        <div className="px-4 py-3 lg-footer-glass shrink-0">
          <button
            type="submit"
            disabled={!name.trim() || !(Number(sellPrice) > 0)}
            className="w-full py-3.5 rounded-[18px] lg-pill-amber text-white font-bold text-sm flex items-center justify-center gap-1.5 glass-sheen press-btn disabled:opacity-45"
          >
            <Check className="w-4.5 h-4.5 stroke-[2.6]" />
            <span>{isEdit ? t.updateEntry : isHi ? 'आइटम सेव करें' : 'Save Item'}</span>
          </button>
        </div>
      </form>
    </GlassSheet>
  );
};
