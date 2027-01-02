import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  X,
  Zap,
  Search,
  Plus,
  Minus,
  Trash2,
  Check,
  ClipboardPaste,
  LayoutGrid,
  ListPlus,
  Sparkles,
  BookmarkPlus
} from 'lucide-react';
import { GlassSheet } from './GlassSheet';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { GlassSelect } from './GlassSelect';
import { useToast } from './GlassToast';
import {
  UNIT_LIST,
  GROCERY_QUICK_PACK,
  CHEMIST_QUICK_PACK,
  getUnitLabel,
  getItemColorClass,
  formatQtyNumber,
  computeLineItem,
  computeLineFromTotal,
  parseQuickItemLines,
  cleanNum
} from '../utils/units';
import { formatCurrency } from '../utils/whatsapp';
import { useLanguage } from '../context/LanguageContext';
import { triggerHaptic } from '../utils/haptics';

const makeBlankRow = (idx = 0) => ({
  id: `rr-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
  catalogId: null,
  name: '',
  qty: '1',
  unit: 'pcs',
  priceMode: 'rate',
  price: ''
});

/**
 * Custom Fast Multi-Add Sheet — ZERO native <select> dropdowns!
 * Modes:
 *  1. Smart List (LIVE real-time auto-parse: "salt 1 packet 32 chini 2kg 119")
 *  2. Tap Grid   (1-tap multi-pick across ALL My Items + Grocery + Chemist + "+ Add Item")
 *  3. Rapid Rows (spreadsheet-fast rows with custom GlassSelect unit picker)
 */
export const FastMultiAddSheet = ({
  isOpen,
  onClose,
  catalog = [],
  initialMode = 'paste',
  onAddMultipleItems,
  onSaveToCatalog,
  onOpenAddCatalogItem,
  bulkMode = false
}) => {
  const { lang } = useLanguage();
  const { showToast } = useToast();
  const isHi = lang === 'hi';

  const unitOptions = useMemo(
    () =>
      UNIT_LIST.map((u) => ({
        value: u.id,
        label: isHi ? u.shortHi : u.shortEn,
        subtitle: isHi ? u.labelHi : u.labelEn
      })),
    [isHi]
  );

  const [mode, setMode] = useState(initialMode); // 'paste' | 'grid' | 'rows'
  const [packSource, setPackSource] = useState(catalog.length > 0 ? 'mine' : 'grocery');
  const [gridSearch, setGridSearch] = useState('');
  const [pickedMap, setPickedMap] = useState({});

  // Rapid Rows
  const [rows, setRows] = useState(() => [makeBlankRow(0), makeBlankRow(1), makeBlankRow(2)]);
  const nameRefs = useRef({});

  // Smart List Live Parser
  const [pasteText, setPasteText] = useState('');
  const [parsedPreview, setParsedPreview] = useState([]);
  const [savedIds, setSavedIds] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode || 'paste');
    setGridSearch('');
    setPickedMap({});
    setPasteText('');
    setParsedPreview([]);
    setSavedIds({});
    setPackSource(catalog.length > 0 ? 'mine' : 'grocery');
    setRows([makeBlankRow(0), makeBlankRow(1), makeBlankRow(2)]);
  }, [isOpen, initialMode, catalog.length]);

  // Live instant parsing as user types (zero button tap required!)
  useEffect(() => {
    if (!pasteText.trim()) {
      setParsedPreview([]);
      return;
    }
    const parsed = parseQuickItemLines(pasteText, catalog);
    setParsedPreview(parsed);
  }, [pasteText, catalog]);

  const sourceItems = useMemo(() => {
    if (packSource === 'grocery') return GROCERY_QUICK_PACK(lang);
    if (packSource === 'chemist') return CHEMIST_QUICK_PACK(lang);
    return catalog.map((c) => ({
      key: c.id,
      catalogId: c.id,
      name: c.name,
      emoji: c.emoji || '📦',
      unit: c.unit || 'kg',
      priceUnit: c.priceUnit || c.unit || 'kg',
      bagWeightKg: c.bagWeightKg || 0,
      sellPrice: bulkMode && c.bulkPrice > 0 ? c.bulkPrice : c.sellPrice,
      costPrice: c.costPrice || 0,
      color: c.color || 'brand',
      stockQty: c.trackStock ? c.stockQty : null
    }));
  }, [packSource, catalog, lang, bulkMode]);

  const filteredGrid = useMemo(() => {
    const q = gridSearch.toLowerCase().trim();
    if (!q) return sourceItems;
    return sourceItems.filter((it) => it.name.toLowerCase().includes(q));
  }, [sourceItems, gridSearch]);

  const bumpGridItem = (item, delta) => {
    triggerHaptic(delta > 0 ? 'selection' : 'light');
    setPickedMap((prev) => {
      const curr = prev[item.key]?.qty || 0;
      const next = Math.max(0, cleanNum(curr + delta, 2));
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[item.key];
        return copy;
      }
      return { ...prev, [item.key]: { item, qty: next } };
    });
  };

  const gridSelected = useMemo(() => Object.values(pickedMap), [pickedMap]);
  const gridTotal = useMemo(
    () => cleanNum(gridSelected.reduce((sum, entry) => sum + (Number(entry.item.sellPrice) || 0) * entry.qty, 0), 2),
    [gridSelected]
  );

  const updateRow = (id, patch) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...patch };
        if ('name' in patch) {
          const match = catalog.find((c) => c.name.toLowerCase() === patch.name.trim().toLowerCase());
          if (match) {
            next.catalogId = match.id;
            next.unit = match.unit || next.unit;
            if (!next.price) next.price = String(bulkMode && match.bulkPrice > 0 ? match.bulkPrice : match.sellPrice);
          }
        }
        return next;
      })
    );
  };

  const addNewRowAndFocus = () => {
    const fresh = makeBlankRow(rows.length);
    setRows((prev) => [...prev, fresh]);
    setTimeout(() => nameRefs.current[fresh.id]?.focus(), 40);
  };

  const calcRowTotal = (r) =>
    r.priceMode === 'total'
      ? computeLineFromTotal({ qty: Number(r.qty), unit: r.unit, grossTotal: Number(r.price), priceUnit: r.unit })
      : computeLineItem({ qty: Number(r.qty), unit: r.unit, rate: Number(r.price), priceUnit: r.unit });

  const validRows = useMemo(() => rows.filter((r) => r.name.trim() && (Number(r.qty) || 0) > 0 && (Number(r.price) || 0) > 0), [rows]);
  const validRowsTotal = useMemo(() => cleanNum(validRows.reduce((s, r) => s + calcRowTotal(r).total, 0), 2), [validRows]);

  const validParsed = useMemo(() => parsedPreview.filter((r) => r.name.trim() && (Number(r.qty) || 0) > 0 && (Number(r.price) || 0) > 0), [parsedPreview]);
  const validParsedTotal = useMemo(() => cleanNum(validParsed.reduce((s, r) => s + calcRowTotal(r).total, 0), 2), [validParsed]);

  const saveOneToCatalog = (r) => {
    if (!onSaveToCatalog || !r.name.trim() || !(Number(r.price) > 0)) return;
    const calc = calcRowTotal(r);
    const unitRate = r.priceMode === 'total' ? calc.rate : Number(r.price);
    const created = onSaveToCatalog({
      name: r.name.trim(),
      emoji: ['g', 'kg', 'qtl', 'ton'].includes(r.unit) ? '🌾' : ['strip', 'tab', 'btl'].includes(r.unit) ? '💊' : '📦',
      color: 'cyan',
      unit: r.unit || 'pcs',
      priceUnit: r.unit || 'pcs',
      sellPrice: unitRate,
      trackStock: false
    });
    if (created?.id) {
      setSavedIds((prev) => ({ ...prev, [r.id]: true }));
      showToast({ message: `${created.name} ${isHi ? 'मेरे आइटम्स में सेव!' : 'saved to My Items!'}`, type: 'success', duration: 1800 });
    }
  };

  const toCartLine = (r, extra = {}) => {
    const unit = r.unit || 'pcs';
    const priceUnit = extra.priceUnit || unit;
    const bagWeightKg = extra.bagWeightKg || 0;
    const costPrice = extra.costPrice || 0;
    const calc =
      r.priceMode === 'total'
        ? computeLineFromTotal({ qty: Number(r.qty), unit, bagWeightKg, grossTotal: Number(r.price), priceUnit, costPrice })
        : computeLineItem({ qty: Number(r.qty), unit, bagWeightKg, rate: Number(r.price), priceUnit, costPrice });
    return {
      id: `si-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      catalogId: r.catalogId || extra.catalogId || null,
      name: r.name.trim(),
      rawQty: calc.rawQty,
      qty: calc.netQty,
      netQty: calc.netQty,
      unit,
      priceUnit: calc.priceUnit,
      priceMode: r.priceMode || 'rate',
      grossTotal: calc.grossTotal,
      bagWeightKg,
      tareWeightKg: 0,
      weightKg: calc.weightKg,
      rate: r.priceMode === 'total' ? calc.rate : Number(r.price) || 0,
      costPrice,
      isBulk: bulkMode || calc.isBulk,
      discountType: 'none',
      discountValue: 0,
      discountAmt: 0,
      total: calc.total,
      profit: calc.profit
    };
  };

  const handleCommitAll = () => {
    let lines = [];
    if (mode === 'grid') {
      lines = gridSelected.map(({ item, qty }) =>
        toCartLine(
          { catalogId: item.catalogId || null, name: item.name, qty, unit: item.unit, priceMode: 'rate', price: item.sellPrice },
          { priceUnit: item.priceUnit || item.unit, bagWeightKg: item.bagWeightKg || 0, costPrice: item.costPrice || 0 }
        )
      );
    } else if (mode === 'rows') {
      lines = validRows.map((r) => toCartLine(r));
    } else {
      lines = validParsed.map((r) => toCartLine(r));
    }
    if (lines.length === 0) return;
    triggerHaptic('success');
    onAddMultipleItems?.(lines);
    onClose();
  };

  const activeCount = mode === 'grid' ? gridSelected.length : mode === 'rows' ? validRows.length : validParsed.length;
  const activeTotal = mode === 'grid' ? gridTotal : mode === 'rows' ? validRowsTotal : validParsedTotal;

  return (
    <GlassSheet isOpen={isOpen} onClose={onClose} maxWidth="max-w-lg" zIndex={9996} height="h-[92dvh]" maxHeight="max-h-[92dvh]">
      <div className="mx-3 mt-0.5 px-4 py-3 rounded-[22px] lg-pill-sunset text-white flex items-center justify-between shrink-0 glass-sheen">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-white/22 border border-white/30 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5 fill-current" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[15.5px] font-extrabold leading-tight truncate">{isHi ? 'स्मार्ट लिस्ट & फ़ास्ट ऐड' : 'Smart List & Fast Add'}</h3>
            <p className="text-[11px] text-white/85 font-medium truncate">{isHi ? 'बस टाइप करो: salt 1 packet 32 chini 2kg 119' : 'Just type: salt 1 packet 32 chini 2kg 119'}</p>
          </div>
        </div>
        <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center press-btn shrink-0">
          <X className="w-4 h-4 text-white" />
        </button>
      </div>

      <div className="px-4 pt-3 pb-1 shrink-0">
        <GlassSegmentedControl
          size="sm"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'paste', label: isHi ? 'स्मार्ट लिस्ट' : 'Smart List', icon: ClipboardPaste, activeBgClass: 'lg-tint-violet' },
            { value: 'grid', label: isHi ? '1-टैप ग्रिड' : 'Tap Grid', icon: LayoutGrid, activeBgClass: 'lg-tint-amber' },
            { value: 'rows', label: isHi ? 'फ़ास्ट टाइप' : 'Rapid Rows', icon: ListPlus, activeBgClass: 'lg-tint-cyan' }
          ]}
        />
      </div>

      <div className="px-4 py-2.5 space-y-3 overflow-y-auto no-scrollbar flex-1 min-h-0">
        {/* ══ MODE 1: LIVE SMART FREE-TEXT LIST ══ */}
        {mode === 'paste' && (
          <div className="space-y-3">
            <div className="lg-surface rounded-[22px] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-extrabold text-ink flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-violet-500" />
                  <span>{isHi ? 'लिस्ट लिखें या WhatsApp से पेस्ट करें' : 'Type or paste items freely'}</span>
                </span>
                {pasteText && (
                  <button type="button" onClick={() => setPasteText('')} className="text-[10.5px] font-bold text-rose-500">
                    {isHi ? 'साफ़' : 'Clear'}
                  </button>
                )}
              </div>
              <textarea
                rows={4}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={'salt 1 packet 32 chini 2kg 119\noil 1L155   paracetamol 2 strip 30'}
                className="w-full p-3 rounded-2xl lg-input text-[13px] font-semibold leading-relaxed resize-none"
              />
              <div className="flex gap-1.5 flex-wrap">
                {[
                  { lbl: isHi ? 'उदाहरण: किराना' : 'Try Grocery', txt: 'salt 1 packet 32 chini 2kg 119 oil 1L 155 rice 5kg @ 68' },
                  { lbl: isHi ? 'उदाहरण: मेडिकल' : 'Try Chemist', txt: 'paracetamol 500mg 2 strip 30 ors 3 pkt 66 cough syrup 1 btl 95' }
                ].map((ex) => (
                  <button
                    key={ex.lbl}
                    type="button"
                    onClick={() => setPasteText(ex.txt)}
                    className="px-2.5 py-1 rounded-full lg-pill text-[10px] font-bold text-violet-600 dark:text-violet-300 press-btn"
                  >
                    {ex.lbl}
                  </button>
                ))}
              </div>
            </div>

            {parsedPreview.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="lg-eyebrow">{isHi ? `${parsedPreview.length} आइटम पहचाने गए` : `${parsedPreview.length} items detected live`}</span>
                  <span className="text-[10px] font-bold text-ink-muted">{isHi ? 'TOT = कुल ₹ • /U = प्रति यूनिट' : 'TOT = flat • /U = per unit'}</span>
                </div>
                {parsedPreview.map((r) => {
                  const calc = calcRowTotal(r);
                  const canSave = onSaveToCatalog && !r.catalogId && !savedIds[r.id] && Number(r.price) > 0;
                  return (
                    <div key={r.id} className="lg-surface rounded-[18px] p-2.5 space-y-2">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={r.name}
                          onChange={(e) => setParsedPreview((prev) => prev.map((x) => (x.id === r.id ? { ...x, name: e.target.value } : x)))}
                          className="flex-1 px-2.5 py-1.5 rounded-xl lg-input text-xs font-bold min-w-0"
                        />
                        {canSave && (
                          <button
                            type="button"
                            onClick={() => saveOneToCatalog(r)}
                            title={isHi ? 'मेरे आइटम्स में सेव करें' : 'Save to My Items'}
                            className="px-2 py-1.5 rounded-xl bg-emerald-500/14 text-emerald-700 dark:text-emerald-300 text-[9.5px] font-extrabold inline-flex items-center gap-1 shrink-0 press-btn"
                          >
                            <BookmarkPlus className="w-3 h-3" />
                            <span>{isHi ? 'सेव' : 'Save'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setParsedPreview((prev) => prev.filter((x) => x.id !== r.id))}
                          className="w-7 h-7 rounded-lg text-rose-500 flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-[56px_auto_1fr_auto] gap-1.5 items-center">
                        <input
                          type="number"
                          step="any"
                          inputMode="decimal"
                          value={r.qty}
                          onChange={(e) => setParsedPreview((prev) => prev.map((x) => (x.id === r.id ? { ...x, qty: e.target.value } : x)))}
                          className="px-2 py-1.5 rounded-xl lg-input text-xs font-bold text-center tabular-nums"
                        />
                        <GlassSelect
                          size="sm"
                          showValueOnly
                          title={isHi ? 'यूनिट चुनें' : 'Select Unit'}
                          value={r.unit}
                          onChange={(val) => setParsedPreview((prev) => prev.map((x) => (x.id === r.id ? { ...x, unit: val } : x)))}
                          options={unitOptions}
                          triggerClassName="!rounded-xl min-w-[66px] !py-1.5"
                        />
                        <input
                          type="number"
                          step="any"
                          inputMode="decimal"
                          placeholder="₹"
                          value={r.price}
                          onChange={(e) => setParsedPreview((prev) => prev.map((x) => (x.id === r.id ? { ...x, price: e.target.value } : x)))}
                          className="px-2.5 py-1.5 rounded-xl lg-input text-xs font-extrabold text-right tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => setParsedPreview((prev) => prev.map((x) => (x.id === r.id ? { ...x, priceMode: x.priceMode === 'total' ? 'rate' : 'total' } : x)))}
                          className={`px-2 py-1.5 rounded-xl text-[9.5px] font-extrabold shrink-0 press-btn ${r.priceMode === 'total' ? 'lg-pill-amber text-white' : 'lg-pill text-ink-secondary'}`}
                        >
                          {r.priceMode === 'total' ? 'TOT' : '/U'}
                        </button>
                      </div>

                      {calc.total > 0 && (
                        <div className="flex justify-between text-[10px] font-bold text-ink-muted px-1 tabular-nums">
                          <span>
                            {r.priceMode === 'total'
                              ? `≈ ₹${formatQtyNumber(calc.rate)}/${getUnitLabel(r.unit, lang)}`
                              : `${formatQtyNumber(r.qty)} ${getUnitLabel(r.unit, lang)} × ₹${formatQtyNumber(r.price)}`}
                          </span>
                          <span className="text-ink font-extrabold">{formatCurrency(calc.total)}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ══ MODE 2: 1-TAP QUICK GRID (ALL Items + Add New Item!) ══ */}
        {mode === 'grid' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: 'mine', label: `${isHi ? 'मेरे आइटम' : 'My Items'} (${catalog.length})` },
                { id: 'grocery', label: isHi ? '🛒 किराना' : '🛒 Grocery' },
                { id: 'chemist', label: isHi ? '💊 मेडिकल' : '💊 Chemist' }
              ].map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => { triggerHaptic('selection'); setPackSource(src.id); }}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap press-btn ${packSource === src.id ? 'lg-pill-amber text-white' : 'lg-pill text-ink-secondary'}`}
                >
                  {src.label}
                </button>
              ))}
              {onOpenAddCatalogItem && (
                <button
                  type="button"
                  onClick={onOpenAddCatalogItem}
                  className="px-3 py-1.5 rounded-full lg-pill-emerald text-white text-[11px] font-extrabold whitespace-nowrap inline-flex items-center gap-1 shrink-0 press-btn"
                >
                  <Plus className="w-3 h-3 stroke-[2.8]" />
                  <span>{isHi ? 'नया आइटम' : 'Add Item'}</span>
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-amber-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={gridSearch}
                onChange={(e) => setGridSearch(e.target.value)}
                placeholder={isHi ? 'सामान या दवाई खोजें...' : 'Search groceries or medicines...'}
                className="w-full pl-10 pr-8 py-2 rounded-[16px] lg-input text-xs font-semibold"
              />
              {gridSearch && (
                <button type="button" onClick={() => setGridSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {filteredGrid.length === 0 ? (
              <div className="lg-surface rounded-[22px] p-8 text-center space-y-2.5">
                <p className="text-xs font-semibold text-ink-muted">
                  {packSource === 'mine' ? (isHi ? 'अभी कोई सेव आइटम नहीं — नया जोड़ें!' : 'No saved items yet — add one!') : (isHi ? 'कुछ नहीं मिला।' : 'No matching items.')}
                </p>
                {onOpenAddCatalogItem && (
                  <button type="button" onClick={onOpenAddCatalogItem} className="px-4 py-2 rounded-full lg-pill-emerald text-white text-xs font-bold inline-flex items-center gap-1 press-btn">
                    <Plus className="w-3.5 h-3.5" /><span>{isHi ? 'नया आइटम जोड़ें' : 'Add New Item'}</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {filteredGrid.map((item) => {
                  const qty = pickedMap[item.key]?.qty || 0;
                  const active = qty > 0;
                  return (
                    <div
                      key={item.key}
                      onClick={() => bumpGridItem(item, 1)}
                      className={`relative rounded-[20px] p-2.5 cursor-pointer press-card border flex flex-col justify-between gap-2 ${active ? 'lg-elevated !border-amber-500/65 ring-2 ring-amber-500/20' : 'lg-surface'}`}
                    >
                      {active && (
                        <span className="absolute -top-1.5 -right-1.5 min-w-[24px] h-[24px] px-1.5 rounded-full lg-pill-sunset text-white text-[11px] font-extrabold flex items-center justify-center shadow tabular-nums">
                          {formatQtyNumber(qty)}
                        </span>
                      )}
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-9 h-9 rounded-[12px] ${getItemColorClass(item.color)} flex items-center justify-center text-base shrink-0`}>{item.emoji}</span>
                        <div className="min-w-0">
                          <div className="text-[12px] font-bold text-ink leading-tight truncate">{item.name}</div>
                          <div className="text-[10.5px] font-extrabold text-indigo-600 dark:text-sky-300 tabular-nums mt-0.5">₹{formatQtyNumber(item.sellPrice)}/{getUnitLabel(item.unit, lang)}</div>
                        </div>
                      </div>
                      {active ? (
                        <div className="grid grid-cols-2 gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <button type="button" onClick={() => bumpGridItem(item, -1)} className="py-1 rounded-xl bg-rose-500/14 text-rose-600 font-extrabold flex items-center justify-center press-btn"><Minus className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => bumpGridItem(item, 1)} className="py-1 rounded-xl lg-pill-emerald text-white font-extrabold flex items-center justify-center press-btn"><Plus className="w-3.5 h-3.5" /></button>
                        </div>
                      ) : (
                        <div className="text-[9.5px] font-bold text-ink-muted text-center py-0.5 rounded-lg lg-subtile">{isHi ? 'टैप = +1' : 'Tap to add'}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ══ MODE 3: RAPID ROWS (Custom GlassSelect Unit Picker!) ══ */}
        {mode === 'rows' && (
          <div className="space-y-2">
            <p className="text-[11px] text-ink-muted font-medium px-0.5">
              {isHi ? 'नाम, मात्रा, यूनिट व कीमत लिखें — Enter से अगली लाइन!' : 'Type name, qty, unit & price — hit Enter for next row!'}
            </p>
            {rows.map((row, idx) => (
              <div key={row.id} className="lg-surface rounded-[18px] p-2.5 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-extrabold text-ink-muted w-4 text-center tabular-nums">{idx + 1}</span>
                  <input
                    ref={(el) => { nameRefs.current[row.id] = el; }}
                    type="text"
                    placeholder={isHi ? 'सामान / दवाई नाम' : 'Item / Medicine name'}
                    value={row.name}
                    onChange={(e) => updateRow(row.id, { name: e.target.value })}
                    className="flex-1 px-2.5 py-1.5 rounded-xl lg-input text-xs font-bold min-w-0"
                  />
                  <button
                    type="button"
                    onClick={() => setRows((prev) => (prev.length > 1 ? prev.filter((x) => x.id !== row.id) : [makeBlankRow(0)]))}
                    className="w-7 h-7 rounded-lg text-rose-500 flex items-center justify-center shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-[58px_auto_1fr_auto] gap-1.5 items-center pl-5">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    inputMode="decimal"
                    placeholder="Qty"
                    value={row.qty}
                    onChange={(e) => updateRow(row.id, { qty: e.target.value })}
                    className="px-2 py-1.5 rounded-xl lg-input text-xs font-bold text-center tabular-nums"
                  />
                  <GlassSelect
                    size="sm"
                    showValueOnly
                    title={isHi ? 'यूनिट चुनें' : 'Select Unit'}
                    value={row.unit}
                    onChange={(val) => updateRow(row.id, { unit: val })}
                    options={unitOptions}
                    triggerClassName="!rounded-xl min-w-[66px] !py-1.5"
                  />
                  <input
                    type="number"
                    step="any"
                    min="0"
                    inputMode="decimal"
                    placeholder={row.priceMode === 'total' ? 'Total ₹' : '₹/unit'}
                    value={row.price}
                    onChange={(e) => updateRow(row.id, { price: e.target.value })}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addNewRowAndFocus(); } }}
                    className="px-2.5 py-1.5 rounded-xl lg-input text-xs font-bold text-right tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => updateRow(row.id, { priceMode: row.priceMode === 'rate' ? 'total' : 'rate' })}
                    className={`px-2 py-1.5 rounded-xl text-[9.5px] font-extrabold shrink-0 press-btn ${row.priceMode === 'total' ? 'lg-pill-amber text-white' : 'lg-pill text-ink-secondary'}`}
                  >
                    {row.priceMode === 'total' ? 'TOT' : '/U'}
                  </button>
                </div>
              </div>
            ))}
            <button type="button" onClick={addNewRowAndFocus} className="w-full py-2.5 rounded-[16px] lg-pill text-indigo-600 dark:text-sky-300 text-xs font-extrabold flex items-center justify-center gap-1.5 press-btn">
              <Plus className="w-4 h-4" /><span>{isHi ? 'एक और लाइन जोड़ें' : 'Add Another Row'}</span>
            </button>
          </div>
        )}
      </div>

      <div className="px-4 py-3 lg-footer-glass shrink-0">
        <button
          type="button"
          disabled={activeCount === 0}
          onClick={handleCommitAll}
          className="w-full py-3.5 rounded-[18px] lg-pill-sunset text-white font-extrabold text-sm flex items-center justify-center gap-2 glass-sheen press-btn disabled:opacity-45"
        >
          <Check className="w-4.5 h-4.5 stroke-[2.6]" />
          <span>
            {activeCount > 0
              ? isHi ? `${activeCount} आइटम बिल में जोड़ें` : `Add All ${activeCount} Items to Bill`
              : isHi ? 'पहले आइटम चुनें या लिखें' : 'Type or Select Items First'}
          </span>
          {activeTotal > 0 && <span className="px-2 py-0.5 rounded-lg bg-white/22 text-xs tabular-nums">{formatCurrency(activeTotal)}</span>}
        </button>
      </div>
    </GlassSheet>
  );
};
