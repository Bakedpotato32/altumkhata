import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Check,
  Scale,
  Truck,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Percent,
  IndianRupee,
  PackagePlus,
  Calculator
} from 'lucide-react';
import { GlassSheet } from './GlassSheet';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import {
  UNIT_LIST,
  RETAIL_WEIGHT_PRESETS,
  BULK_WEIGHT_PRESETS,
  VOLUME_PRESETS,
  COUNT_PRESETS,
  getUnitDef,
  getUnitLabel,
  getCompatiblePriceUnits,
  getBulkEquivalent,
  computeLineItem,
  computeLineFromTotal,
  computeQtyFromAmount,
  shouldUseBulkPrice,
  formatQtyNumber
} from '../utils/units';
import { formatCurrency } from '../utils/whatsapp';
import { useLanguage } from '../context/LanguageContext';
import { triggerHaptic } from '../utils/haptics';

/**
 * Super user-friendly item selling sheet:
 * - Name with saved catalog autocomplete
 * - Retail ↔ Bulk mode (one-tap 100g..50kg AND 100kg, 250kg, 500kg, 1000kg, 2000kg, 5000kg!)
 * - Quick +100kg / +500kg / +1000kg stepper buttons
 * - Separate quantity unit & price unit (e.g. sell 2 Quintal at ₹28/kg, or 500g at ₹80/kg)
 * - Live Quintal / Ton / Bag equivalent hint
 * - Reverse "By ₹ Amount" calculator (e.g. ₹500 worth of sugar -> exact kg!)
 * - Gross − Tare/Bag = Net Weight calculator for mandi/bulk grain deals
 * - Per-item Discount (% or ₹) + Cost/Profit preview + optional Save to Catalog!
 */
export const SaleItemEditorModal = ({
  isOpen,
  onClose,
  catalog = [],
  initialItem = null,
  initialBulkMode = false,
  onSaveItem,
  onSaveToCatalog
}) => {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';

  const [bulkMode, setBulkMode] = useState(initialBulkMode);
  const [catalogId, setCatalogId] = useState(null);
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [unit, setUnit] = useState('kg');
  const [bagWeightKg, setBagWeightKg] = useState('50');
  const [priceMode, setPriceMode] = useState('rate'); // 'rate' | 'total'
  const [rate, setRate] = useState('');
  const [totalInput, setTotalInput] = useState('');
  const [priceUnit, setPriceUnit] = useState('kg');
  const [costPrice, setCostPrice] = useState('');
  const [tareWeightKg, setTareWeightKg] = useState('');
  const [discountType, setDiscountType] = useState('none');
  const [discountValue, setDiscountValue] = useState('');
  const [reverseAmt, setReverseAmt] = useState('');
  const [showExtras, setShowExtras] = useState(false);
  const [saveToCatalog, setSaveToCatalog] = useState(false);
  const [rateManuallyEdited, setRateManuallyEdited] = useState(false);

  const selectedCatalogItem = useMemo(
    () => (catalogId ? catalog.find((c) => c.id === catalogId) || null : null),
    [catalog, catalogId]
  );

  useEffect(() => {
    if (!isOpen) return;
    setReverseAmt('');
    setSaveToCatalog(false);
    setRateManuallyEdited(false);

    if (initialItem) {
      setCatalogId(initialItem.catalogId || null);
      setName(initialItem.name || '');
      setQty(initialItem.rawQty != null ? String(initialItem.rawQty) : initialItem.qty != null ? String(initialItem.qty) : '');
      setUnit(initialItem.unit || 'kg');
      setBagWeightKg(String(initialItem.bagWeightKg || 50));
      setPriceUnit(initialItem.priceUnit || initialItem.unit || 'kg');
      setPriceMode(initialItem.priceMode || 'rate');
      setRate(initialItem.rate != null && initialItem.rate !== '' ? String(initialItem.rate) : '');
      setTotalInput(initialItem.grossTotal != null ? String(initialItem.grossTotal) : initialItem.total != null ? String(initialItem.total) : '');
      setCostPrice(initialItem.costPrice ? String(initialItem.costPrice) : '');
      setTareWeightKg(initialItem.tareWeightKg ? String(initialItem.tareWeightKg) : '');
      setDiscountType(initialItem.discountType || 'none');
      setDiscountValue(initialItem.discountValue ? String(initialItem.discountValue) : '');
      setBulkMode(Boolean(initialItem.isBulk || initialBulkMode));
      setShowExtras(Boolean(initialItem.tareWeightKg || initialItem.discountValue || initialItem.costPrice));
      setRateManuallyEdited(Boolean(initialItem.id)); // Editing an existing cart row preserves custom rate
    } else {
      setCatalogId(null);
      setName('');
      setQty(initialBulkMode ? '500' : '1');
      setUnit('kg');
      setBagWeightKg('50');
      setPriceUnit('kg');
      setPriceMode('rate');
      setRate('');
      setTotalInput('');
      setCostPrice('');
      setTareWeightKg('');
      setDiscountType('none');
      setDiscountValue('');
      setBulkMode(Boolean(initialBulkMode));
      setShowExtras(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialItem, initialBulkMode]);

  const compatiblePriceUnits = useMemo(
    () => getCompatiblePriceUnits(unit, unit === 'bag' ? Number(bagWeightKg) || 0 : 0),
    [unit, bagWeightKg]
  );

  useEffect(() => {
    if (!compatiblePriceUnits.includes(priceUnit)) {
      setPriceUnit(compatiblePriceUnits[0] || unit);
    }
  }, [compatiblePriceUnits, priceUnit, unit]);

  // Auto-toggle bulk price when user crosses bulk threshold or switches Bulk mode
  const isAutoBulkRate = useMemo(() => {
    if (!selectedCatalogItem || !(Number(selectedCatalogItem.bulkPrice) > 0)) return false;
    return shouldUseBulkPrice(selectedCatalogItem, Number(qty) || 0, unit, bulkMode);
  }, [selectedCatalogItem, qty, unit, bulkMode]);

  useEffect(() => {
    if (!selectedCatalogItem || rateManuallyEdited) return;
    const nextRate = isAutoBulkRate
      ? selectedCatalogItem.bulkPrice
      : selectedCatalogItem.sellPrice;
    setRate(String(nextRate || ''));
    setPriceUnit(selectedCatalogItem.priceUnit || selectedCatalogItem.unit || 'kg');
  }, [selectedCatalogItem, isAutoBulkRate, rateManuallyEdited]);

  const applyCatalogSuggestion = (item) => {
    triggerHaptic('selection');
    setCatalogId(item.id);
    setName(item.name);
    setUnit(item.unit || 'kg');
    setPriceUnit(item.priceUnit || item.unit || 'kg');
    setBagWeightKg(String(item.bagWeightKg || 50));
    setCostPrice(item.costPrice ? String(item.costPrice) : '');
    setRateManuallyEdited(false);
    const q = Number(qty) || 0;
    const useBulk = shouldUseBulkPrice(item, q, item.unit || 'kg', bulkMode);
    setRate(String(useBulk ? item.bulkPrice : item.sellPrice));
  };

  const suggestions = useMemo(() => {
    const q = name.toLowerCase().trim();
    if (!q || (selectedCatalogItem && selectedCatalogItem.name === name)) return [];
    return catalog
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 5);
  }, [catalog, name, selectedCatalogItem]);

  const unitGroup = getUnitDef(unit).group;
  const isWeightLike = unitGroup === 'weight' || (unit === 'bag' && Number(bagWeightKg) > 0);

  const calc = useMemo(
    () =>
      priceMode === 'total'
        ? computeLineFromTotal({
            qty: Number(qty) || 0,
            unit,
            bagWeightKg: Number(bagWeightKg) || 0,
            grossTotal: Number(totalInput) || 0,
            priceUnit,
            costPrice: Number(costPrice) || 0,
            discountType,
            discountValue: Number(discountValue) || 0,
            tareWeightKg: Number(tareWeightKg) || 0
          })
        : computeLineItem({
            qty: Number(qty) || 0,
            unit,
            bagWeightKg: Number(bagWeightKg) || 0,
            rate: Number(rate) || 0,
            priceUnit,
            costPrice: Number(costPrice) || 0,
            discountType,
            discountValue: Number(discountValue) || 0,
            tareWeightKg: Number(tareWeightKg) || 0
          }),
    [priceMode, qty, unit, bagWeightKg, rate, totalInput, priceUnit, costPrice, discountType, discountValue, tareWeightKg]
  );

  const effectiveRate = priceMode === 'total' ? calc.rate : Number(rate) || 0;

  const equivText = useMemo(
    () => getBulkEquivalent(Number(qty) || 0, unit, lang, Number(bagWeightKg) || 0),
    [qty, unit, lang, bagWeightKg]
  );

  const handleApplyReverseAmount = (val) => {
    setReverseAmt(val);
    const numAmt = Number(val) || 0;
    const numRate = Number(rate) || 0;
    if (numAmt > 0 && numRate > 0) {
      const nextQty = computeQtyFromAmount(numAmt, numRate, priceUnit, unit, Number(bagWeightKg) || 0);
      setQty(nextQty > 0 ? String(nextQty) : '');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !(Number(qty) > 0) || !(effectiveRate > 0)) return;

    let finalCatalogId = catalogId;
    if (!finalCatalogId && saveToCatalog && onSaveToCatalog) {
      const created = onSaveToCatalog({
        name: name.trim(),
        emoji: isWeightLike ? '🌾' : unitGroup === 'volume' ? '🛢️' : '📦',
        color: bulkMode ? 'amber' : 'cyan',
        unit,
        priceUnit,
        bagWeightKg: unit === 'bag' ? Number(bagWeightKg) || 50 : 0,
        sellPrice: effectiveRate,
        bulkPrice: bulkMode ? effectiveRate : 0,
        bulkMinQty: bulkMode ? 100 : 0,
        costPrice: Number(costPrice) || 0,
        trackStock: false
      });
      if (created?.id) finalCatalogId = created.id;
    }

    onSaveItem?.({
      id: initialItem?.id || `si-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      catalogId: finalCatalogId,
      name: name.trim(),
      rawQty: calc.rawQty,
      qty: calc.netQty,
      netQty: calc.netQty,
      unit,
      priceUnit,
      priceMode,
      grossTotal: calc.grossTotal,
      bagWeightKg: unit === 'bag' ? Number(bagWeightKg) || 50 : 0,
      tareWeightKg: calc.tareWeightKg,
      weightKg: calc.weightKg,
      rate: effectiveRate,
      costPrice: Number(costPrice) || 0,
      isBulk: bulkMode || calc.isBulk,
      discountType,
      discountValue: Number(discountValue) || 0,
      discountAmt: calc.discountAmt,
      total: calc.total,
      profit: calc.profit
    });
    triggerHaptic('success');
    onClose();
  };

  const handleStepKg = (delta) => {
    triggerHaptic('light');
    if (unit === 'g' || unit === 'qtl' || unit === 'ton') {
      setUnit('kg');
    }
    const base = unit === 'g' ? (Number(qty) || 0) / 1000
      : unit === 'qtl' ? (Number(qty) || 0) * 100
      : unit === 'ton' ? (Number(qty) || 0) * 1000
      : (Number(qty) || 0);
    setQty(String(Math.max(0, Math.round((base + delta) * 100) / 100)));
  };

  return (
    <GlassSheet
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="max-w-lg"
      zIndex={9996}
      height="h-[92dvh]"
      maxHeight="max-h-[92dvh]"
    >
      {/* Poppy Header */}
      <div
        className={`mx-3 mt-0.5 px-4 py-3 rounded-[22px] text-white flex items-center justify-between shrink-0 glass-sheen ${
          bulkMode ? 'lg-pill-sunset' : 'lg-pill-cyan'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-white/22 border border-white/30 flex items-center justify-center shrink-0">
            {bulkMode ? <Truck className="w-5 h-5" /> : <Scale className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <h3 className="text-[15.5px] font-extrabold leading-tight truncate">
              {initialItem?.id
                ? isHi ? 'आइटम अपडेट करें' : 'Edit Bill Item'
                : bulkMode
                ? isHi ? 'थोक आइटम जोड़ें (500kg+)' : 'Add Bulk Item (500kg+)'
                : isHi ? 'आइटम जोड़ें' : 'Add Item to Bill'}
            </h3>
            <p className="text-[11px] text-white/85 font-medium truncate">
              {bulkMode
                ? isHi ? 'क्विंटल, टन, बोरी या 500/1000kg चुनें' : 'Sell by 500kg, 1000kg, Qtl, Ton or Bags'
                : isHi ? 'नाम, वज़न और रेट लिखें' : 'Enter name, weight/qty & price'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0 press-btn"
        >
          <X className="w-4 h-4 text-white" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
        <div className="px-4 py-3 space-y-3 overflow-y-auto no-scrollbar flex-1 min-h-0">
          {/* Retail ↔ Bulk Mode Toggle */}
          <GlassSegmentedControl
            size="sm"
            value={bulkMode ? 'bulk' : 'retail'}
            onChange={(val) => {
              const nextBulk = val === 'bulk';
              setBulkMode(nextBulk);
              if (nextBulk && (Number(qty) || 0) < 100 && unitGroup === 'weight') {
                setUnit('kg');
                setQty('500');
              }
            }}
            options={[
              { value: 'retail', label: isHi ? 'रिटेल (कम मात्रा)' : 'Retail', icon: Scale, activeBgClass: 'lg-tint-cyan' },
              { value: 'bulk', label: isHi ? 'थोक / Bulk (500kg+)' : 'Bulk (500kg+)', icon: Truck, activeBgClass: 'lg-tint-sunset' }
            ]}
          />

          {/* Item Name + Catalog Autocomplete */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-ink-muted">
              {isHi ? 'सामान का नाम *' : 'Item Name *'}
            </label>
            <input
              type="text"
              required
              placeholder={isHi ? 'जैसे: गेहूँ, चावल, चीनी, सीमेंट...' : 'e.g. Wheat, Rice, Sugar, Oil...'}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (selectedCatalogItem && e.target.value !== selectedCatalogItem.name) {
                  setCatalogId(null);
                }
              }}
              className="w-full px-3.5 py-2.5 rounded-[18px] lg-input text-sm font-bold"
            />
            {suggestions.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                {suggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => applyCatalogSuggestion(s)}
                    className="px-2.5 py-1 rounded-full lg-pill text-[11px] font-bold text-ink inline-flex items-center gap-1 whitespace-nowrap press-btn"
                  >
                    <span>{s.emoji}</span>
                    <span>{s.name}</span>
                    <span className="text-indigo-600 dark:text-sky-300 tabular-nums">
                      ₹{bulkMode && s.bulkPrice > 0 ? s.bulkPrice : s.sellPrice}/{getUnitLabel(s.priceUnit || s.unit, lang)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quantity + Unit + Smart Presets */}
          <div className="lg-surface rounded-[22px] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-ink">
                {isHi ? 'मात्रा / वज़न *' : 'Weight / Quantity *'}
              </span>
              {selectedCatalogItem?.trackStock && (
                <span className="px-2 py-0.5 rounded-full lg-subtile text-[9.5px] font-bold text-ink-secondary tabular-nums">
                  {isHi ? 'स्टॉक:' : 'Stock:'} {formatQtyNumber(selectedCatalogItem.stockQty)} {getUnitLabel(selectedCatalogItem.unit, lang)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="number"
                required
                step="any"
                min="0.001"
                inputMode="decimal"
                placeholder="0"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-[18px] lg-input text-2xl font-extrabold tabular-nums text-ink"
              />
              <span className="px-3 py-2.5 rounded-[16px] lg-subtile text-xs font-extrabold text-ink shrink-0 min-w-[60px] text-center">
                {getUnitLabel(unit, lang)}
              </span>
            </div>

            {/* Live Bulk Equivalent Conversion Pill */}
            {equivText && (
              <div className="px-3 py-1.5 rounded-full bg-amber-500/14 border border-amber-500/25 text-amber-700 dark:text-amber-200 text-[11px] font-bold flex items-center gap-1.5 tabular-nums">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">= {equivText}</span>
              </div>
            )}

            {/* Unit Chips */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {UNIT_LIST.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    setUnit(u.id);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold whitespace-nowrap shrink-0 press-btn ${
                    unit === u.id
                      ? bulkMode ? 'lg-pill-sunset text-white' : 'lg-pill-cyan text-white'
                      : 'lg-pill text-ink-secondary'
                  }`}
                >
                  {isHi ? u.shortHi : u.shortEn}
                </button>
              ))}
            </div>

            {unit === 'bag' && (
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                <span className="text-[10px] font-bold text-ink-muted">
                  {isHi ? '1 बोरी =' : 'Bag size:'}
                </span>
                {[25, 40, 50, 100].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setBagWeightKg(String(w))}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold press-btn ${
                      Number(bagWeightKg) === w ? 'lg-pill-amber text-white' : 'lg-pill text-ink-secondary'
                    }`}
                  >
                    {w}kg
                  </button>
                ))}
                <input
                  type="number"
                  step="any"
                  min="1"
                  inputMode="decimal"
                  value={bagWeightKg}
                  onChange={(e) => setBagWeightKg(e.target.value)}
                  className="w-16 px-2 py-0.5 rounded-xl lg-input text-[10.5px] font-bold text-center tabular-nums"
                />
                <span className="text-[10px] font-bold text-ink-muted">kg</span>
              </div>
            )}

            {/* Quick Presets: Weight (Retail or Bulk 100kg–5000kg), Volume, Count */}
            <div className="space-y-1.5 pt-1 border-t border-glass">
              <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-ink-muted block">
                {unitGroup === 'weight'
                  ? bulkMode
                    ? isHi ? 'फटाफट थोक वज़न' : 'Quick Bulk Weights'
                    : isHi ? 'फटाफट वज़न' : 'Quick Weights'
                  : unitGroup === 'volume'
                  ? isHi ? 'फटाफट लीटर / ml' : 'Quick Volume'
                  : isHi ? 'फटाफट संख्या' : 'Quick Qty'}
              </span>

              <div className="flex flex-wrap gap-1.5">
                {unitGroup === 'weight' &&
                  (bulkMode ? BULK_WEIGHT_PRESETS : RETAIL_WEIGHT_PRESETS).map((p) => {
                    const active = Number(qty) === p.qty && unit === p.unit;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          triggerHaptic('selection');
                          setQty(String(p.qty));
                          setUnit(p.unit);
                        }}
                        className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold tabular-nums press-btn ${
                          active
                            ? bulkMode ? 'lg-pill-sunset text-white' : 'lg-pill-cyan text-white'
                            : 'lg-pill text-ink-secondary'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}

                {unitGroup === 'volume' &&
                  VOLUME_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setQty(String(p.qty));
                        setUnit(p.unit);
                      }}
                      className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold tabular-nums press-btn ${
                        Number(qty) === p.qty && unit === p.unit ? 'lg-pill-cyan text-white' : 'lg-pill text-ink-secondary'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}

                {unitGroup === 'count' &&
                  COUNT_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setQty(String(p.qty));
                      }}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold tabular-nums press-btn ${
                        Number(qty) === p.qty ? 'lg-pill-brand text-white' : 'lg-pill text-ink-secondary'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
              </div>

              {/* Bulk +100kg / +500kg / +1000kg Steppers */}
              {unitGroup === 'weight' && (
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  {[100, 500, 1000].map((inc) => (
                    <button
                      key={inc}
                      type="button"
                      onClick={() => handleStepKg(inc)}
                      className="py-1.5 rounded-xl bg-amber-500/14 border border-amber-500/26 text-amber-700 dark:text-amber-300 text-[11px] font-extrabold tabular-nums press-btn"
                    >
                      +{inc}kg
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Price Input: By Rate OR By Total */}
          <div className="lg-surface rounded-[22px] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-ink">
                {priceMode === 'total'
                  ? isHi ? 'कुल कीमत (Total ₹) *' : 'Total Price (₹) *'
                  : isHi ? 'रेट प्रति यूनिट *' : 'Price per Unit *'}
              </span>
              {isAutoBulkRate && !rateManuallyEdited && priceMode === 'rate' && (
                <span className="px-2 py-0.5 rounded-full lg-pill-sunset text-white text-[9.5px] font-extrabold">
                  {isHi ? 'थोक रेट लागू!' : 'BULK RATE'}
                </span>
              )}
            </div>

            <GlassSegmentedControl
              size="sm"
              value={priceMode}
              onChange={(nextMode) => {
                if (nextMode === 'total' && priceMode === 'rate' && calc.grossTotal > 0) {
                  setTotalInput(String(calc.grossTotal));
                } else if (nextMode === 'rate' && priceMode === 'total' && calc.rate > 0) {
                  setRate(String(calc.rate));
                }
                setPriceMode(nextMode);
              }}
              options={[
                { value: 'rate', label: isHi ? 'रेट से (₹/यूनिट)' : 'By Rate (/unit)', activeBgClass: 'lg-tint-brand' },
                { value: 'total', label: isHi ? 'सीधे कुल ₹ लिखें' : 'By Total (₹)', activeBgClass: 'lg-tint-amber' }
              ]}
            />

            {priceMode === 'rate' ? (
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-extrabold text-ink-muted pointer-events-none">
                    ₹
                  </span>
                  <input
                    type="number"
                    required
                    step="any"
                    min="0.01"
                    inputMode="decimal"
                    placeholder="0"
                    value={rate}
                    onChange={(e) => {
                      setRateManuallyEdited(true);
                      setRate(e.target.value);
                    }}
                    className="w-full pl-8 pr-3 py-2.5 rounded-[18px] lg-input text-xl font-extrabold tabular-nums"
                  />
                </div>
                <span className="text-xs font-extrabold text-ink-muted shrink-0">/</span>
                <span className="px-3 py-2.5 rounded-[16px] lg-subtile text-xs font-extrabold text-ink shrink-0 min-w-[54px] text-center">
                  {getUnitLabel(priceUnit, lang)}
                </span>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-extrabold text-ink-muted pointer-events-none">
                    ₹
                  </span>
                  <input
                    type="number"
                    required
                    step="any"
                    min="0.01"
                    inputMode="decimal"
                    placeholder={isHi ? 'जैसे: 14000' : 'e.g. 14000'}
                    value={totalInput}
                    onChange={(e) => {
                      setRateManuallyEdited(true);
                      setTotalInput(e.target.value);
                    }}
                    className="w-full pl-8 pr-3 py-2.5 rounded-[18px] lg-input text-xl font-extrabold tabular-nums"
                  />
                </div>
                {calc.rate > 0 && Number(qty) > 0 && (
                  <div className="px-2.5 py-1 rounded-full bg-indigo-500/12 text-indigo-700 dark:text-sky-300 text-[11px] font-bold inline-flex items-center gap-1 tabular-nums">
                    <span>≈ ₹{formatQtyNumber(calc.rate)} / {getUnitLabel(priceUnit, lang)}</span>
                  </div>
                )}
              </div>
            )}

            {compatiblePriceUnits.length > 1 && priceMode === 'rate' && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold text-ink-muted">
                  {isHi ? 'रेट प्रति:' : 'Rate per:'}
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

            {selectedCatalogItem && Number(selectedCatalogItem.bulkPrice) > 0 && (
              <div className="flex gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setRateManuallyEdited(true);
                    setRate(String(selectedCatalogItem.sellPrice));
                    setPriceUnit(selectedCatalogItem.priceUnit || selectedCatalogItem.unit || 'kg');
                  }}
                  className="px-2.5 py-1 rounded-full lg-pill text-[10px] font-bold text-ink-secondary tabular-nums press-btn"
                >
                  {isHi ? 'रिटेल:' : 'Retail:'} ₹{selectedCatalogItem.sellPrice}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRateManuallyEdited(true);
                    setRate(String(selectedCatalogItem.bulkPrice));
                    setPriceUnit(selectedCatalogItem.priceUnit || selectedCatalogItem.unit || 'kg');
                  }}
                  className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] font-extrabold text-amber-700 dark:text-amber-300 tabular-nums press-btn"
                >
                  {isHi ? 'थोक:' : 'Bulk:'} ₹{selectedCatalogItem.bulkPrice}
                </button>
              </div>
            )}
          </div>

          {/* Expandable Smart Tools: By ₹ Amount, Gross-Tare, Item Discount, Profit */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              setShowExtras((prev) => !prev);
            }}
            className="w-full px-3.5 py-2.5 rounded-[18px] lg-pill flex items-center justify-between text-xs font-bold text-ink-secondary press-btn"
          >
            <span className="inline-flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5 text-indigo-600 dark:text-sky-400" />
              {isHi ? 'एक्स्ट्रा टूल (₹ से वज़न, बोरी काटा, छूट)' : 'More tools (By ₹, Tare wt, Discount)'}
            </span>
            {showExtras ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showExtras && (
            <div className="lg-surface rounded-[22px] p-3.5 space-y-3">
              {/* Reverse Calculator: ₹ -> Weight */}
              <div>
                <label className="block text-[10px] font-bold text-ink-muted mb-1">
                  {isHi ? 'रुपये के हिसाब से वज़न निकालें (₹ → Qty)' : 'Reverse calculate by ₹ amount (₹ → Qty)'}
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-ink-muted">₹</span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    inputMode="decimal"
                    disabled={!(Number(rate) > 0)}
                    placeholder={Number(rate) > 0 ? (isHi ? 'जैसे: 500 का माल दो' : 'e.g. 500 worth') : (isHi ? 'पहले रेट डालें' : 'Enter rate first')}
                    value={reverseAmt}
                    onChange={(e) => handleApplyReverseAmount(e.target.value)}
                    className="w-full pl-7 pr-3 py-2 rounded-2xl lg-input text-xs font-bold tabular-nums disabled:opacity-50"
                  />
                </div>
              </div>

              {/* Gross - Tare = Net Weight (for bulk grain sacks/weighbridge) */}
              {isWeightLike && (
                <div>
                  <label className="block text-[10px] font-bold text-amber-700 dark:text-amber-300 mb-1">
                    {isHi ? 'बोरी / गाड़ी काटा वजन — Tare (kg घटाएं)' : 'Tare / Bag Weight to deduct (kg)'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="any"
                      min="0"
                      inputMode="decimal"
                      placeholder="0"
                      value={tareWeightKg}
                      onChange={(e) => setTareWeightKg(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-2xl lg-input text-xs font-bold tabular-nums"
                    />
                    {calc.tareWeightKg > 0 && (
                      <span className="px-2.5 py-1.5 rounded-xl bg-emerald-500/14 text-emerald-700 dark:text-emerald-300 text-[10.5px] font-extrabold tabular-nums shrink-0">
                        Net: {formatQtyNumber(calc.netQty)} {getUnitLabel(unit, lang)}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Per-Item Discount */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-ink-muted block">
                  {isHi ? 'इस आइटम पर छूट' : 'Item Discount'}
                </span>
                <div className="grid grid-cols-[auto_1fr] gap-2 items-center">
                  <div className="flex gap-1">
                    {[
                      { id: 'none', label: '0' },
                      { id: 'pct', icon: Percent },
                      { id: 'flat', icon: IndianRupee }
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const active = discountType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            triggerHaptic('selection');
                            setDiscountType(opt.id);
                            if (opt.id === 'none') setDiscountValue('');
                          }}
                          className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-extrabold press-btn ${
                            active ? 'lg-pill-emerald text-white' : 'lg-pill text-ink-secondary'
                          }`}
                        >
                          {Icon ? <Icon className="w-3.5 h-3.5" /> : opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {discountType !== 'none' && (
                    <input
                      type="number"
                      step="any"
                      min="0"
                      inputMode="decimal"
                      placeholder={discountType === 'pct' ? '%' : '₹'}
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      className="w-full px-3 py-2 rounded-2xl lg-input text-xs font-bold tabular-nums"
                    />
                  )}
                </div>
              </div>

              {/* Optional Cost Price (Profit Preview) */}
              <div>
                <label className="block text-[10px] font-bold text-ink-muted mb-1">
                  {isHi ? `खरीद रेट (₹/${getUnitLabel(priceUnit, lang)}, मुनाफे के लिए)` : `Cost Price (₹/${getUnitLabel(priceUnit, lang)})`}
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  inputMode="decimal"
                  placeholder="0"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-2xl lg-input text-xs font-bold tabular-nums"
                />
              </div>
            </div>
          )}

          {/* Save new custom item to Catalog checkbox */}
          {!catalogId && !initialItem?.id && name.trim() && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                setSaveToCatalog((v) => !v);
              }}
              className={`w-full px-3.5 py-2.5 rounded-[18px] border flex items-center justify-between text-xs font-bold press-btn ${
                saveToCatalog
                  ? 'bg-emerald-500/14 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                  : 'lg-input text-ink-secondary'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <PackagePlus className="w-4 h-4" />
                {isHi ? 'मेरे आइटम्स लिस्ट में सेव रखें (अगली बार 1 टैप में)' : 'Save to My Items for 1-tap reuse'}
              </span>
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center ${
                  saveToCatalog ? 'bg-emerald-500 text-white' : 'border border-slate-400/50'
                }`}
              >
                {saveToCatalog && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
            </button>
          )}
        </div>

        {/* Sticky Live Calculation Footer */}
        <div className="px-4 py-3 lg-footer-glass space-y-2 shrink-0">
          {calc.total > 0 && (
            <div className="flex items-center justify-between text-[11px] font-bold px-1 tabular-nums">
              <span className="text-ink-secondary truncate">
                {formatQtyNumber(calc.netQty)} {getUnitLabel(unit, lang)} × ₹{formatQtyNumber(effectiveRate)}/{getUnitLabel(priceUnit, lang)}
                {calc.discountAmt > 0 && (
                  <span className="text-emerald-600 dark:text-emerald-400 ml-1">
                    (−{formatCurrency(calc.discountAmt)})
                  </span>
                )}
              </span>
              {Number(costPrice) > 0 && (
                <span className={`font-extrabold ${calc.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
                  {isHi ? 'मुनाफा:' : 'Profit:'} {formatCurrency(calc.profit)}
                </span>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={!name.trim() || !(Number(qty) > 0) || !(effectiveRate > 0)}
            className={`w-full py-3.5 rounded-[18px] text-white font-extrabold text-sm flex items-center justify-center gap-2 glass-sheen press-btn disabled:opacity-45 ${
              bulkMode ? 'lg-pill-sunset' : 'lg-pill-cyan'
            }`}
          >
            <Check className="w-4.5 h-4.5 stroke-[2.6]" />
            <span>{initialItem?.id ? (isHi ? 'अपडेट करें' : 'Update Item') : (isHi ? 'बिल में जोड़ें' : 'Add to Bill')}</span>
            {calc.total > 0 && (
              <span className="px-2 py-0.5 rounded-lg bg-white/22 text-xs tabular-nums">
                {formatCurrency(calc.total)}
              </span>
            )}
          </button>
        </div>
      </form>
    </GlassSheet>
  );
};
