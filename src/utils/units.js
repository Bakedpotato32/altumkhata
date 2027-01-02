/**
 * AltumKhata Weight, Volume, Count, Bag & Bulk Conversion Engine
 * Handles retail (100g, 250g, 500g, 1kg) and wholesale/bulk (100kg, 250kg,
 * 500kg, 1000kg, 1 Qtl, 1 Ton, bags with custom kg/bag, Gross - Tare = Net)
 * with zero mental math errors.
 */

export const UNIT_DEFS = {
  // Weight (baseUnit = 'kg')
  g: {
    id: 'g',
    group: 'weight',
    toBase: 0.001,
    shortEn: 'g',
    shortHi: 'ग्राम',
    labelEn: 'Gram (g)',
    labelHi: 'ग्राम (g)'
  },
  kg: {
    id: 'kg',
    group: 'weight',
    toBase: 1,
    shortEn: 'kg',
    shortHi: 'kg',
    labelEn: 'Kilogram (kg)',
    labelHi: 'किलो (kg)'
  },
  qtl: {
    id: 'qtl',
    group: 'weight',
    toBase: 100,
    shortEn: 'Qtl',
    shortHi: 'क्विंटल',
    labelEn: 'Quintal (100 kg)',
    labelHi: 'क्विंटल (100 kg)'
  },
  ton: {
    id: 'ton',
    group: 'weight',
    toBase: 1000,
    shortEn: 'Ton',
    shortHi: 'टन',
    labelEn: 'Ton (1000 kg)',
    labelHi: 'टन (1000 kg)'
  },
  // Volume (baseUnit = 'L')
  ml: {
    id: 'ml',
    group: 'volume',
    toBase: 0.001,
    shortEn: 'ml',
    shortHi: 'ml',
    labelEn: 'Millilitre (ml)',
    labelHi: 'मि.ली. (ml)'
  },
  L: {
    id: 'L',
    group: 'volume',
    toBase: 1,
    shortEn: 'L',
    shortHi: 'लीटर',
    labelEn: 'Litre (L)',
    labelHi: 'लीटर (L)'
  },
  // Count / Pack (baseUnit = 'pcs'; bag can also map to kg if bagWeightKg > 0)
  pcs: {
    id: 'pcs',
    group: 'count',
    toBase: 1,
    shortEn: 'pcs',
    shortHi: 'पीस',
    labelEn: 'Piece (pcs)',
    labelHi: 'पीस'
  },
  pkt: {
    id: 'pkt',
    group: 'count',
    toBase: 1,
    shortEn: 'pkt',
    shortHi: 'पैकेट',
    labelEn: 'Packet (pkt)',
    labelHi: 'पैकेट'
  },
  bag: {
    id: 'bag',
    group: 'count',
    toBase: 1,
    shortEn: 'bag',
    shortHi: 'बोरी',
    labelEn: 'Bag / Bori',
    labelHi: 'बोरी / बैग'
  },
  box: {
    id: 'box',
    group: 'count',
    toBase: 1,
    shortEn: 'box',
    shortHi: 'बॉक्स',
    labelEn: 'Box / Carton',
    labelHi: 'बॉक्स / पेटी'
  },
  doz: {
    id: 'doz',
    group: 'count',
    toBase: 12,
    shortEn: 'doz',
    shortHi: 'दर्जन',
    labelEn: 'Dozen (12 pcs)',
    labelHi: 'दर्जन (12)'
  },
  strip: {
    id: 'strip',
    group: 'count',
    toBase: 1,
    shortEn: 'strip',
    shortHi: 'पत्ता',
    labelEn: 'Strip (Medicine)',
    labelHi: 'पत्ता (दवाई)'
  },
  tab: {
    id: 'tab',
    group: 'count',
    toBase: 1,
    shortEn: 'tab',
    shortHi: 'गोली',
    labelEn: 'Tablet / Cap',
    labelHi: 'गोली / कैप्सूल'
  },
  btl: {
    id: 'btl',
    group: 'count',
    toBase: 1,
    shortEn: 'btl',
    shortHi: 'बोतल',
    labelEn: 'Bottle (btl)',
    labelHi: 'बोतल'
  }
};

export const UNIT_LIST = Object.values(UNIT_DEFS);

export const WEIGHT_UNITS = ['g', 'kg', 'qtl', 'ton', 'bag'];
export const VOLUME_UNITS = ['ml', 'L'];
export const COUNT_UNITS = ['pcs', 'pkt', 'bag', 'box', 'doz'];

export const getUnitDef = (unit) => UNIT_DEFS[unit] || UNIT_DEFS.kg;

export const getUnitLabel = (unit, lang = 'hi') => {
  const def = getUnitDef(unit);
  return lang === 'hi' ? def.shortHi : def.shortEn;
};

/**
 * Units that can legally be used for priceUnit alongside a given qty unit.
 */
export const getCompatiblePriceUnits = (qtyUnit, bagWeightKg = 0) => {
  const u = qtyUnit || 'kg';
  if (u === 'bag' && Number(bagWeightKg) > 0) return ['kg', 'qtl', 'ton', 'bag'];
  const def = getUnitDef(u);
  if (def.group === 'weight') return ['g', 'kg', 'qtl', 'ton'];
  if (def.group === 'volume') return ['ml', 'L'];
  if (u === 'doz') return ['doz', 'pcs'];
  return [u];
};

/**
 * One-tap quantity presets for both retail & bulk trade.
 */
export const RETAIL_WEIGHT_PRESETS = [
  { qty: 100, unit: 'g', label: '100g' },
  { qty: 250, unit: 'g', label: '250g' },
  { qty: 500, unit: 'g', label: '500g' },
  { qty: 1, unit: 'kg', label: '1kg' },
  { qty: 2, unit: 'kg', label: '2kg' },
  { qty: 5, unit: 'kg', label: '5kg' },
  { qty: 10, unit: 'kg', label: '10kg' },
  { qty: 25, unit: 'kg', label: '25kg' },
  { qty: 50, unit: 'kg', label: '50kg' }
];

export const BULK_WEIGHT_PRESETS = [
  { qty: 100, unit: 'kg', label: '100kg (1 Qtl)' },
  { qty: 250, unit: 'kg', label: '250kg' },
  { qty: 500, unit: 'kg', label: '500kg (5 Qtl)' },
  { qty: 1000, unit: 'kg', label: '1000kg (1 Ton)' },
  { qty: 2000, unit: 'kg', label: '2000kg (2 Ton)' },
  { qty: 5000, unit: 'kg', label: '5000kg (5 Ton)' }
];

export const VOLUME_PRESETS = [
  { qty: 250, unit: 'ml', label: '250ml' },
  { qty: 500, unit: 'ml', label: '500ml' },
  { qty: 1, unit: 'L', label: '1L' },
  { qty: 5, unit: 'L', label: '5L' },
  { qty: 15, unit: 'L', label: '15L' },
  { qty: 50, unit: 'L', label: '50L' },
  { qty: 100, unit: 'L', label: '100L' },
  { qty: 500, unit: 'L', label: '500L' }
];

export const COUNT_PRESETS = [
  { qty: 1, label: '1' },
  { qty: 2, label: '2' },
  { qty: 5, label: '5' },
  { qty: 10, label: '10' },
  { qty: 20, label: '20' },
  { qty: 50, label: '50' },
  { qty: 100, label: '100' },
  { qty: 500, label: '500' }
];

export const ITEM_COLORS = [
  { id: 'brand', className: 'lg-pill-brand', swatch: 'linear-gradient(135deg,#2563eb,#7c3aed)' },
  { id: 'cyan', className: 'lg-pill-cyan', swatch: 'linear-gradient(135deg,#06b6d4,#2563eb)' },
  { id: 'amber', className: 'lg-pill-amber', swatch: 'linear-gradient(135deg,#f97316,#f59e0b)' },
  { id: 'sunset', className: 'lg-pill-sunset', swatch: 'linear-gradient(135deg,#f97316,#ec4899)' },
  { id: 'rose', className: 'lg-pill-rose', swatch: 'linear-gradient(135deg,#fb7185,#e11d48)' },
  { id: 'emerald', className: 'lg-pill-emerald', swatch: 'linear-gradient(135deg,#10b981,#0d9488)' },
  { id: 'violet', className: 'lg-pill-violet', swatch: 'linear-gradient(135deg,#8b5cf6,#c026d3)' }
];

export const getItemColorClass = (colorId) =>
  ITEM_COLORS.find((c) => c.id === colorId)?.className || 'lg-pill-brand';

export const ITEM_EMOJIS = ['🌾', '🍚', '🍬', '🫘', '🛢️', '🧂', '🥛', '🌶️', '🥔', '🧅', '☕', '🧱', '📦', '🔧', '🧴', '🛒'];

export const cleanNum = (n, decimals = 2) => {
  const v = Number(n);
  if (!Number.isFinite(v)) return 0;
  const factor = 10 ** decimals;
  return Math.round(v * factor) / factor;
};

export const formatQtyNumber = (n) => {
  const v = cleanNum(n, 3);
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 }).format(v);
};

/**
 * Converts a quantity from `fromUnit` into `toUnit` (supports bag with bagWeightKg).
 */
export const convertQty = (qty, fromUnit, toUnit, bagWeightKg = 0) => {
  const q = Number(qty) || 0;
  const from = fromUnit || 'kg';
  const to = toUnit || from;
  if (from === to) return q;

  const fromDef = getUnitDef(from);
  const toDef = getUnitDef(to);
  const bagW = Number(bagWeightKg) || 0;

  // Weight <-> Bag conversion when bagWeightKg is known
  if (from === 'bag' && bagW > 0 && toDef.group === 'weight') {
    const kg = q * bagW;
    return kg / toDef.toBase;
  }
  if (fromDef.group === 'weight' && to === 'bag' && bagW > 0) {
    const kg = q * fromDef.toBase;
    return kg / bagW;
  }

  // Same measurement group (weight, volume, count)
  if (fromDef.group === toDef.group) {
    return (q * fromDef.toBase) / toDef.toBase;
  }

  return q;
};

/**
 * Returns total weight in kg for a line item (0 if non-weight unit like pcs/L).
 */
export const getWeightKg = (qty, unit, bagWeightKg = 0) => {
  const q = Number(qty) || 0;
  if (q <= 0) return 0;
  const def = getUnitDef(unit);
  if (def.group === 'weight') return cleanNum(q * def.toBase, 3);
  if (unit === 'bag' && Number(bagWeightKg) > 0) return cleanNum(q * Number(bagWeightKg), 3);
  return 0;
};

/**
 * Human-readable weight summary (e.g. "1,250 kg • 1.25 Ton" or "500 kg • 5 Qtl").
 */
export const formatWeightSummary = (kg, lang = 'hi') => {
  const w = cleanNum(kg, 2);
  if (w <= 0) return '';
  if (w < 1) {
    return `${formatQtyNumber(w * 1000)} ${lang === 'hi' ? 'ग्राम' : 'g'}`;
  }
  const base = `${formatQtyNumber(w)} kg`;
  if (w >= 1000) {
    const tons = cleanNum(w / 1000, 2);
    return `${base} (${formatQtyNumber(tons)} ${lang === 'hi' ? 'टन' : 'Ton'})`;
  }
  if (w >= 100) {
    const qtl = cleanNum(w / 100, 2);
    return `${base} (${formatQtyNumber(qtl)} ${lang === 'hi' ? 'क्विंटल' : 'Qtl'})`;
  }
  return base;
};

/**
 * Equivalent hint pill shown beneath a quantity input so bulk weights stay effortless.
 */
export const getBulkEquivalent = (qty, unit, lang = 'hi', bagWeightKg = 0) => {
  const q = Number(qty) || 0;
  if (q <= 0) return '';

  const u = unit || 'kg';
  const def = getUnitDef(u);
  const bagW = Number(bagWeightKg) || 0;

  if (def.group === 'weight' || (u === 'bag' && bagW > 0)) {
    const kg = getWeightKg(q, u, bagW);
    if (kg <= 0) return '';
    const parts = [];
    if (u !== 'kg') parts.push(`${formatQtyNumber(kg)} kg`);
    if (kg >= 100 && u !== 'qtl') {
      parts.push(`${formatQtyNumber(cleanNum(kg / 100, 2))} ${lang === 'hi' ? 'क्विंटल' : 'Qtl'}`);
    }
    if (kg >= 500 && u !== 'ton') {
      parts.push(`${formatQtyNumber(cleanNum(kg / 1000, 3))} ${lang === 'hi' ? 'टन' : 'Ton'}`);
    }
    if (kg >= 50 && u !== 'bag') {
      const bags50 = cleanNum(kg / (bagW > 0 ? bagW : 50), 1);
      if (Number.isInteger(bags50) || kg >= 100) {
        parts.push(`~${formatQtyNumber(bags50)} ${lang === 'hi' ? 'बोरी' : 'bags'}${bagW > 0 ? ` (${bagW}kg)` : ' (50kg)'}`);
      }
    }
    return parts.join(' • ');
  }

  if (u === 'ml' && q >= 1000) return `${formatQtyNumber(cleanNum(q / 1000, 2))} L`;
  if (u === 'L' && q < 1) return `${formatQtyNumber(cleanNum(q * 1000, 0))} ml`;
  if (u === 'doz') return `${formatQtyNumber(q * 12)} ${lang === 'hi' ? 'पीस' : 'pcs'}`;

  return '';
};

/**
 * Computes exact price total, discount, profit, and kg weight for a sale line item.
 */
export const computeLineItem = ({
  qty = 0,
  unit = 'kg',
  bagWeightKg = 0,
  rate = 0,
  priceUnit,
  costPrice = 0,
  discountType = 'none', // 'none' | 'flat' | 'pct'
  discountValue = 0,
  tareWeightKg = 0
}) => {
  const rawQty = Math.max(0, Number(qty) || 0);
  const tare = Math.max(0, Number(tareWeightKg) || 0);
  const resolvedPriceUnit = priceUnit || unit || 'kg';

  // If tare weight is subtracted, convert net weight back into qty's unit
  let netQty = rawQty;
  let weightKg = getWeightKg(rawQty, unit, bagWeightKg);
  if (tare > 0 && weightKg > 0) {
    weightKg = Math.max(0, cleanNum(weightKg - tare, 3));
    const unitDef = getUnitDef(unit);
    if (unitDef.group === 'weight') {
      netQty = cleanNum(weightKg / unitDef.toBase, 3);
    } else if (unit === 'bag' && Number(bagWeightKg) > 0) {
      netQty = cleanNum(weightKg / Number(bagWeightKg), 3);
    }
  }

  const billedUnits = convertQty(netQty, unit, resolvedPriceUnit, bagWeightKg);
  const grossTotal = cleanNum(billedUnits * Math.max(0, Number(rate) || 0), 2);

  let discountAmt = 0;
  const dVal = Math.max(0, Number(discountValue) || 0);
  if (discountType === 'pct' && dVal > 0) {
    discountAmt = cleanNum((grossTotal * Math.min(100, dVal)) / 100, 2);
  } else if (discountType === 'flat' && dVal > 0) {
    discountAmt = cleanNum(Math.min(grossTotal, dVal), 2);
  }

  const total = cleanNum(Math.max(0, grossTotal - discountAmt), 2);
  const costTotal = costPrice > 0 ? cleanNum(billedUnits * Number(costPrice), 2) : 0;
  const profit = costPrice > 0 ? cleanNum(total - costTotal, 2) : 0;

  return {
    rawQty,
    netQty,
    tareWeightKg: tare,
    weightKg,
    billedUnits: cleanNum(billedUnits, 3),
    priceUnit: resolvedPriceUnit,
    grossTotal,
    discountAmt,
    total,
    costTotal,
    profit,
    isBulk: weightKg >= 100 || rawQty >= 100
  };
};

/**
 * Computes exact unit rate, discount, profit, and kg weight when the shopkeeper
 * enters a flat TOTAL price (e.g. "500kg wheat for ₹14,000" -> auto ₹28/kg!).
 */
export const computeLineFromTotal = ({
  qty = 0,
  unit = 'kg',
  bagWeightKg = 0,
  grossTotal = 0,
  priceUnit,
  costPrice = 0,
  discountType = 'none',
  discountValue = 0,
  tareWeightKg = 0
}) => {
  const rawQty = Math.max(0, Number(qty) || 0);
  const tare = Math.max(0, Number(tareWeightKg) || 0);
  const resolvedPriceUnit = priceUnit || unit || 'kg';

  let netQty = rawQty;
  let weightKg = getWeightKg(rawQty, unit, bagWeightKg);
  if (tare > 0 && weightKg > 0) {
    weightKg = Math.max(0, cleanNum(weightKg - tare, 3));
    const unitDef = getUnitDef(unit);
    if (unitDef.group === 'weight') {
      netQty = cleanNum(weightKg / unitDef.toBase, 3);
    } else if (unit === 'bag' && Number(bagWeightKg) > 0) {
      netQty = cleanNum(weightKg / Number(bagWeightKg), 3);
    }
  }

  const billedUnits = convertQty(netQty, unit, resolvedPriceUnit, bagWeightKg);
  const gross = cleanNum(Math.max(0, Number(grossTotal) || 0), 2);
  const impliedRate = billedUnits > 0 ? cleanNum(gross / billedUnits, 2) : 0;

  let discountAmt = 0;
  const dVal = Math.max(0, Number(discountValue) || 0);
  if (discountType === 'pct' && dVal > 0) {
    discountAmt = cleanNum((gross * Math.min(100, dVal)) / 100, 2);
  } else if (discountType === 'flat' && dVal > 0) {
    discountAmt = cleanNum(Math.min(gross, dVal), 2);
  }

  const total = cleanNum(Math.max(0, gross - discountAmt), 2);
  const costTotal = costPrice > 0 ? cleanNum(billedUnits * Number(costPrice), 2) : 0;
  const profit = costPrice > 0 ? cleanNum(total - costTotal, 2) : 0;

  return {
    rawQty,
    netQty,
    tareWeightKg: tare,
    weightKg,
    billedUnits: cleanNum(billedUnits, 3),
    priceUnit: resolvedPriceUnit,
    rate: impliedRate,
    grossTotal: gross,
    discountAmt,
    total,
    costTotal,
    profit,
    isBulk: weightKg >= 100 || rawQty >= 100
  };
};

/**
 * Reverse calculator: given ₹ target amount & rate per priceUnit, compute quantity in qtyUnit.
 */
export const computeQtyFromAmount = (amount, rate, priceUnit, qtyUnit, bagWeightKg = 0) => {
  const amt = Math.max(0, Number(amount) || 0);
  const r = Math.max(0, Number(rate) || 0);
  if (amt <= 0 || r <= 0) return 0;
  const qtyInPriceUnit = amt / r;
  return cleanNum(convertQty(qtyInPriceUnit, priceUnit, qtyUnit, bagWeightKg), 3);
};

/**
 * Formats an item cleanly for lists, WhatsApp bills & receipts (e.g. "500 kg × ₹32/kg").
 */
export const formatItemSummaryLine = (item, lang = 'hi') => {
  const unitLabel = getUnitLabel(item.unit || 'pcs', lang);
  const pUnitLabel = getUnitLabel(item.priceUnit || item.unit || 'pcs', lang);
  const qtyVal = item.netQty != null ? item.netQty : item.qty ?? 1;
  const qtyPart = item.unit
    ? `${formatQtyNumber(qtyVal)} ${unitLabel}`
    : `${formatQtyNumber(qtyVal)}`;
  const ratePart = `₹${formatQtyNumber(item.rate || 0)}${item.unit ? `/${pUnitLabel}` : ''}`;
  return `${qtyPart} × ${ratePart}`;
};

/**
 * Detects whether a catalog item's bulk wholesale price should trigger automatically.
 */
export const shouldUseBulkPrice = (item, qty, unit, isBulkMode = false) => {
  if (!item || !(Number(item.bulkPrice) > 0)) return false;
  if (isBulkMode) return true;
  const minThreshold = Number(item.bulkMinQty) || 0;
  if (minThreshold <= 0) return false;
  const qtyInItemUnit = convertQty(qty, unit, item.priceUnit || item.unit || 'kg', item.bagWeightKg || 0);
  return qtyInItemUnit >= minThreshold;
};

export const CATALOG_CATEGORIES = {
  hi: ['अनाज', 'आटा / दाल', 'तेल / घी', 'चीनी / मसाला', 'डेयरी', 'हार्डवेयर', 'सब्ज़ी / फल', 'पैक्ड माल', 'अन्य'],
  en: ['Grains', 'Flour & Dal', 'Oil & Ghee', 'Sugar & Spices', 'Dairy', 'Hardware', 'Produce', 'Packaged', 'Other']
};

/**
 * Popular Indian retail + bulk wholesale starter items so shopkeepers can test
 * selling 500kg wheat, 1000kg rice, 50kg bags, oils, etc. in 1 tap!
 */
export const buildStarterCatalog = (lang = 'hi') => {
  const isHi = lang === 'hi';
  const now = Date.now();
  return [
    {
      id: `cat-starter-${now}-1`,
      name: isHi ? 'गेहूँ (Wheat)' : 'Wheat (गेहूँ)',
      emoji: '🌾',
      color: 'amber',
      category: isHi ? 'अनाज' : 'Grains',
      unit: 'kg',
      priceUnit: 'kg',
      bagWeightKg: 50,
      sellPrice: 32,
      bulkPrice: 28,
      bulkMinQty: 100,
      costPrice: 25,
      stockQty: 4500,
      lowStockAlert: 500,
      trackStock: true,
      favorite: true
    },
    {
      id: `cat-starter-${now}-2`,
      name: isHi ? 'बासमती चावल (Rice)' : 'Basmati Rice',
      emoji: '🍚',
      color: 'cyan',
      category: isHi ? 'अनाज' : 'Grains',
      unit: 'kg',
      priceUnit: 'kg',
      bagWeightKg: 50,
      sellPrice: 68,
      bulkPrice: 60,
      bulkMinQty: 100,
      costPrice: 54,
      stockQty: 2800,
      lowStockAlert: 400,
      trackStock: true,
      favorite: true
    },
    {
      id: `cat-starter-${now}-3`,
      name: isHi ? 'चीनी (Sugar)' : 'Sugar (चीनी)',
      emoji: '🍬',
      color: 'rose',
      category: isHi ? 'चीनी / मसाला' : 'Sugar & Spices',
      unit: 'kg',
      priceUnit: 'kg',
      bagWeightKg: 50,
      sellPrice: 44,
      bulkPrice: 40,
      bulkMinQty: 100,
      costPrice: 37,
      stockQty: 1500,
      lowStockAlert: 250,
      trackStock: true,
      favorite: true
    },
    {
      id: `cat-starter-${now}-4`,
      name: isHi ? 'तूर दाल (Toor Dal)' : 'Toor Dal',
      emoji: '🫘',
      color: 'sunset',
      category: isHi ? 'आटा / दाल' : 'Flour & Dal',
      unit: 'kg',
      priceUnit: 'kg',
      bagWeightKg: 50,
      sellPrice: 145,
      bulkPrice: 132,
      bulkMinQty: 50,
      costPrice: 120,
      stockQty: 650,
      lowStockAlert: 150,
      trackStock: true,
      favorite: false
    },
    {
      id: `cat-starter-${now}-5`,
      name: isHi ? 'सरसों तेल (Mustard Oil)' : 'Mustard Oil',
      emoji: '🛢️',
      color: 'amber',
      category: isHi ? 'तेल / घी' : 'Oil & Ghee',
      unit: 'L',
      priceUnit: 'L',
      bagWeightKg: 0,
      sellPrice: 155,
      bulkPrice: 142,
      bulkMinQty: 15,
      costPrice: 132,
      stockQty: 420,
      lowStockAlert: 60,
      trackStock: true,
      favorite: false
    },
    {
      id: `cat-starter-${now}-6`,
      name: isHi ? 'चक्की आटा (Atta)' : 'Chakki Atta',
      emoji: '📦',
      color: 'brand',
      category: isHi ? 'आटा / दाल' : 'Flour & Dal',
      unit: 'kg',
      priceUnit: 'kg',
      bagWeightKg: 25,
      sellPrice: 38,
      bulkPrice: 34,
      bulkMinQty: 100,
      costPrice: 30,
      stockQty: 180,
      lowStockAlert: 250, // Deliberately low to showcase alert!
      trackStock: true,
      favorite: false
    },
    {
      id: `cat-starter-${now}-7`,
      name: isHi ? 'आलू (Potato)' : 'Potato (आलू)',
      emoji: '🥔',
      color: 'emerald',
      category: isHi ? 'सब्ज़ी / फल' : 'Produce',
      unit: 'kg',
      priceUnit: 'kg',
      bagWeightKg: 50,
      sellPrice: 24,
      bulkPrice: 19,
      bulkMinQty: 200,
      costPrice: 15,
      stockQty: 2200,
      lowStockAlert: 300,
      trackStock: true,
      favorite: false
    },
    {
      id: `cat-starter-${now}-8`,
      name: isHi ? 'सीमेंट बोरी (50kg)' : 'Cement Bag (50kg)',
      emoji: '🧱',
      color: 'violet',
      category: isHi ? 'हार्डवेयर' : 'Hardware',
      unit: 'bag',
      priceUnit: 'bag',
      bagWeightKg: 50,
      sellPrice: 390,
      bulkPrice: 365,
      bulkMinQty: 50,
      costPrice: 340,
      stockQty: 320,
      lowStockAlert: 50,
      trackStock: true,
      favorite: false
    }
  ];
};

/**
 * Quick starter packs for Fast Multi-Add (Grocery / Kirana & Chemist / Pharmacy).
 */
export const GROCERY_QUICK_PACK = (lang = 'hi') => {
  const isHi = lang === 'hi';
  return [
    { key: 'gp-1', name: isHi ? 'चक्की आटा' : 'Atta (Flour)', emoji: '🌾', unit: 'kg', sellPrice: 38, color: 'amber' },
    { key: 'gp-2', name: isHi ? 'बासमती चावल' : 'Basmati Rice', emoji: '🍚', unit: 'kg', sellPrice: 68, color: 'cyan' },
    { key: 'gp-3', name: isHi ? 'चीनी' : 'Sugar', emoji: '🍬', unit: 'kg', sellPrice: 44, color: 'rose' },
    { key: 'gp-4', name: isHi ? 'तूर दाल' : 'Toor Dal', emoji: '🫘', unit: 'kg', sellPrice: 145, color: 'sunset' },
    { key: 'gp-5', name: isHi ? 'सरसों तेल' : 'Mustard Oil', emoji: '🛢️', unit: 'L', sellPrice: 155, color: 'amber' },
    { key: 'gp-6', name: isHi ? 'नमक (1kg)' : 'Salt (1kg)', emoji: '🧂', unit: 'pkt', sellPrice: 28, color: 'cyan' },
    { key: 'gp-7', name: isHi ? 'चाय पत्ती' : 'Tea Powder', emoji: '☕', unit: 'pkt', sellPrice: 120, color: 'violet' },
    { key: 'gp-8', name: isHi ? 'दूध पैकेट' : 'Milk Packet', emoji: '🥛', unit: 'pkt', sellPrice: 33, color: 'brand' },
    { key: 'gp-9', name: isHi ? 'बिस्कुट' : 'Biscuit', emoji: '🍪', unit: 'pkt', sellPrice: 20, color: 'amber' },
    { key: 'gp-10', name: isHi ? 'नहाने का साबुन' : 'Bath Soap', emoji: '🧼', unit: 'pcs', sellPrice: 35, color: 'emerald' },
    { key: 'gp-11', name: isHi ? 'डिटर्जेंट पाउडर' : 'Detergent', emoji: '🫧', unit: 'pkt', sellPrice: 95, color: 'cyan' },
    { key: 'gp-12', name: isHi ? 'लाल मिर्च पाउडर' : 'Red Chilli', emoji: '🌶️', unit: 'pkt', sellPrice: 65, color: 'rose' }
  ];
};

export const CHEMIST_QUICK_PACK = (lang = 'hi') => {
  const isHi = lang === 'hi';
  return [
    { key: 'cp-1', name: isHi ? 'पैरासिटामोल 500mg' : 'Paracetamol 500mg', emoji: '💊', unit: 'strip', sellPrice: 15, color: 'cyan' },
    { key: 'cp-2', name: isHi ? 'ORS पैकेट' : 'ORS Powder', emoji: '🥤', unit: 'pkt', sellPrice: 22, color: 'emerald' },
    { key: 'cp-3', name: isHi ? 'कफ़ सिरप' : 'Cough Syrup', emoji: '🧴', unit: 'btl', sellPrice: 95, color: 'amber' },
    { key: 'cp-4', name: isHi ? 'एंटासिड जेल' : 'Antacid Syrup', emoji: '🧪', unit: 'btl', sellPrice: 110, color: 'violet' },
    { key: 'cp-5', name: isHi ? 'विटामिन C टैब' : 'Vitamin C', emoji: '🍊', unit: 'strip', sellPrice: 32, color: 'sunset' },
    { key: 'cp-6', name: isHi ? 'बैंडेज रोल' : 'Bandage Roll', emoji: '🩹', unit: 'pcs', sellPrice: 25, color: 'rose' },
    { key: 'cp-7', name: isHi ? 'एंटीसेप्टिक लिक्विड' : 'Antiseptic Liq.', emoji: '🧴', unit: 'btl', sellPrice: 68, color: 'emerald' },
    { key: 'cp-8', name: isHi ? 'पेन रिलीफ स्प्रे' : 'Pain Relief Spray', emoji: '💨', unit: 'btl', sellPrice: 145, color: 'rose' },
    { key: 'cp-9', name: isHi ? 'कॉटन रोल' : 'Cotton Roll', emoji: '☁️', unit: 'pkt', sellPrice: 40, color: 'brand' },
    { key: 'cp-10', name: isHi ? 'ग्लूकोज़ पाउडर' : 'Glucose Powder', emoji: '⚡', unit: 'pkt', sellPrice: 75, color: 'amber' },
    { key: 'cp-11', name: isHi ? 'डिजिटल थर्मामीटर' : 'Thermometer', emoji: '🌡️', unit: 'pcs', sellPrice: 180, color: 'cyan' },
    { key: 'cp-12', name: isHi ? 'आई ड्रॉप्स' : 'Eye Drops', emoji: '💧', unit: 'btl', sellPrice: 85, color: 'brand' }
  ];
};

const PARSE_UNIT_ALIASES = {
  kg: 'kg', kgs: 'kg', kilo: 'kg', killo: 'kg', kilos: 'kg', kilogram: 'kg', kilograms: 'kg', kl: 'kg', 'किलो': 'kg', 'किग्रा': 'kg',
  g: 'g', gm: 'g', gms: 'g', grm: 'g', gram: 'g', grams: 'g', 'ग्राम': 'g',
  qtl: 'qtl', quintal: 'qtl', quintals: 'qtl', kwintal: 'qtl', qntl: 'qtl', 'क्विंटल': 'qtl',
  ton: 'ton', tons: 'ton', tonne: 'ton', tonnes: 'ton', 'टन': 'ton',
  l: 'L', lt: 'L', ltr: 'L', ltrs: 'L', liter: 'L', litre: 'L', leter: 'L', letr: 'L', litar: 'L', liters: 'L', litres: 'L', 'लीटर': 'L',
  ml: 'ml',
  pkt: 'pkt', pkts: 'pkt', packet: 'pkt', packets: 'pkt', pack: 'pkt', packs: 'pkt', pckt: 'pkt', pcket: 'pkt', packt: 'pkt', pakat: 'pkt', packat: 'pkt', pket: 'pkt', pak: 'pkt', 'पैकेट': 'pkt',
  pcs: 'pcs', pc: 'pcs', pce: 'pcs', pec: 'pcs', pice: 'pcs', peice: 'pcs', piece: 'pcs', pieces: 'pcs', pis: 'pcs', nos: 'pcs', no: 'pcs', num: 'pcs', number: 'pcs', numbers: 'pcs', 'पीस': 'pcs',
  bag: 'bag', bags: 'bag', beg: 'bag', bori: 'bag', boris: 'bag', 'बोरी': 'bag',
  box: 'box', boxes: 'box', peti: 'box', 'बॉक्स': 'box', 'पेटी': 'box',
  doz: 'doz', dozen: 'doz', dzn: 'doz', 'दर्जन': 'doz',
  strip: 'strip', strips: 'strip', strp: 'strip', patta: 'strip', patti: 'strip', 'पत्ता': 'strip',
  tab: 'tab', tabs: 'tab', tablet: 'tab', tablets: 'tab', cap: 'tab', caps: 'tab', goli: 'tab', 'गोली': 'tab',
  btl: 'btl', btls: 'btl', bottle: 'btl', bottles: 'btl', botl: 'btl', botal: 'btl', 'बोतल': 'btl'
};

// Hinglish / Hindi / English synonym clusters so "chini" finds "Sugar (चीनी)" in catalog!
const SYNONYM_GROUPS = [
  ['sugar', 'chini', 'cheeni', 'shakar', 'shakkar', 'चीनी', 'शक्कर'],
  ['salt', 'namak', 'tata salt', 'नमक'],
  ['rice', 'chawal', 'chaval', 'basmati', 'चावल'],
  ['wheat', 'gehu', 'gehun', 'gehoon', 'गेहूँ', 'गेहूं'],
  ['flour', 'atta', 'aata', 'ata', 'आटा'],
  ['oil', 'tel', 'mustard', 'sarson', 'तेल', 'सरसों'],
  ['milk', 'doodh', 'dudh', 'दूध'],
  ['tea', 'chai', 'patti', 'चाय'],
  ['dal', 'daal', 'lentil', 'toor', 'arhar', 'moong', 'दाल'],
  ['potato', 'aloo', 'alu', 'आलू'],
  ['onion', 'pyaz', 'pyaaz', 'प्याज'],
  ['soap', 'sabun', 'साबुन'],
  ['biscuit', 'biskut', 'biscut', 'बिस्कुट'],
  ['cement', 'siment', 'सीमेंट']
];

const findCatalogMatch = (rawName, catalog = []) => {
  const n = rawName.toLowerCase().trim();
  if (!n || catalog.length === 0) return null;

  // 1. Direct substring match
  const direct = catalog.find(
    (c) => c.name.toLowerCase().includes(n) || n.includes(c.name.toLowerCase())
  );
  if (direct) return direct;

  // 2. Hinglish / bilingual synonym match
  const matchedGroup = SYNONYM_GROUPS.find((grp) => grp.some((w) => n === w || n.includes(w)));
  if (matchedGroup) {
    return catalog.find((c) => {
      const cn = c.name.toLowerCase();
      return matchedGroup.some((w) => cn.includes(w));
    }) || null;
  }
  return null;
};

const titleCaseName = (s) => {
  const trimmed = String(s || '').trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  return trimmed
    .split(' ')
    .map((w) => (/^[a-z]/.test(w) ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(' ');
};

const UNIT_KEY_PATTERN = Object.keys(PARSE_UNIT_ALIASES)
  .sort((a, b) => b.length - a.length)
  .join('|');

const PRICE_NOISE_WORDS = new Set(['rs', 'rs.', 'inr', 'rupee', 'rupees', 'price', 'rate', 'total', 'tot', 'for', 'ka', 'ki', 'ke', 'rupay', 'rupaye', '₹']);
const RATE_WORDS = new Set(['@', 'per', '/']);

/**
 * Normalizes messy human text (missing spaces, glued numbers/units, typos,
 * commas, rs./₹, /-) into clean atomic tokens ready for state-machine parsing.
 */
const tokenizeMessySegment = (segment) => {
  let s = String(segment || '')
    .replace(/\/-/g, ' ')
    .replace(/[₹]/g, ' ₹ ')
    .replace(/[@]/g, ' @ ')
    .replace(/=/g, ' ')
    .replace(/\b(rs|inr)\.?\s*/gi, ' rs ')
    .replace(/(\d)(mg|mcg|iu)\b/gi, '$1__STRENGTH__$2'); // protect medicine strengths like 500mg!

  // Split glued name+qty like "chini2kg" -> "chini 2kg" (ASCII letters immediately before digits)
  s = s.replace(/([a-zA-Z\u0900-\u097F])(\d+(?:\.\d+)?)/g, '$1 $2');

  // Split glued qty+unit+price like "2kg119" -> "2 kg 119", "1packet32" -> "1 packet 32"
  const gluedRe = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(${UNIT_KEY_PATTERN})(?=\\d|\\s|$|[,;|])`, 'gi');
  s = s.replace(gluedRe, '$1 $2 ');

  // Also split unit glued directly before price digits like "packet32" -> "packet 32"
  const unitBeforeDigits = new RegExp(`\\b(${UNIT_KEY_PATTERN})(\\d+(?:\\.\\d+)?)`, 'gi');
  s = s.replace(unitBeforeDigits, '$1 $2');

  // Split glued price+next-item or price+rs like "32chini" -> "32 chini", "119rs" -> "119 rs"
  // (__STRENGTH__ starts with '_' so medicine strengths like 500mg stay protected!)
  s = s.replace(/(\d+(?:\.\d+)?)([a-zA-Z\u0900-\u097F])/g, '$1 $2');

  // Split trailing "/kg", "/pkt" etc.
  s = s.replace(/\/([a-zA-Z\u0900-\u097F]+)/g, ' / $1 ');

  // Restore protected medicine strength tags
  s = s.replace(/__STRENGTH__/g, '');

  return s.split(/\s+/).map((t) => t.trim()).filter(Boolean);
};

const isNumberTok = (tok) => /^\d+(?:\.\d+)?$/.test(tok);
const lookupUnit = (tok) => {
  if (!tok) return null;
  const clean = tok.toLowerCase().replace(/[^a-z\u0900-\u097F]/g, '');
  return PARSE_UNIT_ALIASES[clean] || null;
};

/**
 * Super-Smart Free-Text Order Parser!
 * Effortlessly handles:
 *  - Single-line continuous text: "salt 1 packet 32 chini 2kg 119"
 *  - Missing / extra spaces:      "salt1packet32   chini2kg119 oil1L155"
 *  - Multi-line / WhatsApp lists: "1. Rice 2kg 140\n- Sugar 1.5 kg @ 44"
 *  - Typos & Hindi units:         "chini 2 kilo 119", "namak 1 pckt 32", "dava 2 patta 30"
 *  - Medicine strengths:          "paracetamol 500mg 2 strip 30"
 *  - Qty-first orders:            "2kg atta 76  1 pkt salt 32"
 *  - Missing price autofill:      matches saved catalog items incl. Hinglish synonyms
 *
 * Price mode heuristic:
 *  - If "@", "per", or "/unit" is used -> priceMode: 'rate' (₹ per unit)
 *  - Otherwise if qty > 1 -> priceMode: 'total' (e.g. "chini 2kg 119" => ₹119 total, ₹59.50/kg!)
 *    (user can flip any row between TOT ↔ /U in 1 tap!)
 */
export const parseQuickItemLines = (rawText, catalog = []) => {
  const segments = String(rawText || '')
    .split(/[\r\n,;|]+/)
    .map((l) => l.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, '').trim())
    .filter(Boolean);

  const results = [];

  for (const seg of segments) {
    const tokens = tokenizeMessySegment(seg);
    let i = 0;

    while (i < tokens.length) {
      // Skip leading noise
      while (i < tokens.length && (PRICE_NOISE_WORDS.has(tokens[i].toLowerCase()) || RATE_WORDS.has(tokens[i].toLowerCase()))) {
        i += 1;
      }
      if (i >= tokens.length) break;

      const nameParts = [];
      let qty = null;
      let unit = null;
      let price = 0;
      let explicitRate = false;
      let hasExplicitUnit = false;

      // Case A: qty-first item like "2 kg atta 76" or "1 packet salt 32"
      if (isNumberTok(tokens[i]) && i + 1 < tokens.length && lookupUnit(tokens[i + 1])) {
        qty = Number(tokens[i]);
        unit = lookupUnit(tokens[i + 1]);
        hasExplicitUnit = true;
        i += 2;
      }

      // Collect item name words until we hit a qty or price boundary
      while (i < tokens.length) {
        const tok = tokens[i];
        const low = tok.toLowerCase();

        // Medicine strength tokens like "500mg" stay inside item name
        if (/^\d+(?:\.\d+)?(?:mg|mcg|iu)$/i.test(tok)) {
          nameParts.push(tok);
          i += 1;
          continue;
        }

        if (isNumberTok(tok)) {
          if (qty === null) {
            qty = Number(tok);
            i += 1;
            const maybeUnit = lookupUnit(tokens[i]);
            if (maybeUnit) {
              unit = maybeUnit;
              hasExplicitUnit = true;
              i += 1;
            }
            // Now greedily check for optional "@"/"per"/"rs" + price right after qty/unit
            while (i < tokens.length) {
              const pTok = tokens[i];
              const pLow = pTok.toLowerCase();
              if (RATE_WORDS.has(pLow)) {
                explicitRate = true;
                i += 1;
                if (i < tokens.length && lookupUnit(tokens[i]) && price > 0) {
                  // e.g. "44 / kg"
                  i += 1;
                  break;
                }
                continue;
              }
              if (PRICE_NOISE_WORDS.has(pLow)) {
                i += 1;
                continue;
              }
              if (isNumberTok(pTok) && price === 0) {
                // Make sure this number isn't actually the start of a qty-first NEXT item ("2 kg ...")
                if (i + 1 < tokens.length && lookupUnit(tokens[i + 1])) {
                  break;
                }
                price = Number(pTok);
                i += 1;
                // Swallow trailing "/kg" if present
                if (i < tokens.length && tokens[i] === '/' && i + 1 < tokens.length && lookupUnit(tokens[i + 1])) {
                  explicitRate = true;
                  i += 2;
                }
                continue;
              }
              break;
            }
            break; // finish this item; next token starts a new item!
          }
          // Already have qty (qty-first case) -> this number is the price!
          price = Number(tok);
          i += 1;
          if (i < tokens.length && tokens[i] === '/' && i + 1 < tokens.length && lookupUnit(tokens[i + 1])) {
            explicitRate = true;
            i += 2;
          }
          break;
        }

        if (RATE_WORDS.has(low)) {
          explicitRate = true;
          i += 1;
          if (i < tokens.length && PRICE_NOISE_WORDS.has(tokens[i].toLowerCase())) i += 1;
          if (i < tokens.length && isNumberTok(tokens[i])) {
            price = Number(tokens[i]);
            i += 1;
          }
          break;
        }

        if (PRICE_NOISE_WORDS.has(low)) {
          i += 1;
          continue;
        }

        nameParts.push(tok);
        i += 1;
      }

      const rawName = nameParts.join(' ').trim();
      if (!rawName && qty === null) continue;

      const resolvedQty = qty != null && qty > 0 ? qty : 1;
      let resolvedUnit = unit || 'pcs';
      let resolvedPrice = price;
      const catMatch = rawName ? findCatalogMatch(rawName, catalog) : null;

      if (catMatch) {
        if (!hasExplicitUnit) resolvedUnit = catMatch.unit || resolvedUnit;
        if (resolvedPrice <= 0) {
          const useBulk = shouldUseBulkPrice(catMatch, resolvedQty, resolvedUnit, false);
          resolvedPrice = useBulk ? catMatch.bulkPrice : catMatch.sellPrice;
          explicitRate = true; // catalog price is always per-unit rate
        }
      }

      const priceMode = explicitRate || resolvedQty === 1 ? 'rate' : 'total';
      results.push({
        id: `fast-p-${Date.now()}-${results.length}-${Math.random().toString(36).slice(2, 5)}`,
        catalogId: catMatch?.id || null,
        name: catMatch ? catMatch.name : titleCaseName(rawName) || `Item ${results.length + 1}`,
        qty: String(resolvedQty),
        unit: resolvedUnit,
        priceMode,
        price: resolvedPrice > 0 ? String(resolvedPrice) : ''
      });
    }
  }

  return results;
};
