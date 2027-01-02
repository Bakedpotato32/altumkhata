import React, { useState, useMemo, useEffect } from 'react';
import {
  ShoppingBag,
  Package,
  ReceiptText,
  Plus,
  Truck,
  Scale,
  Search,
  X,
  Trash2,
  Edit3,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  User,
  UserPlus,
  Banknote,
  Smartphone,
  Landmark,
  AlertTriangle,
  Percent,
  IndianRupee,
  ArrowUpRight,
  Check,
  Boxes,
  Layers,
  MapPin,
  PackagePlus,
  Wallet,
  Zap,
  ClipboardPaste,
  LayoutGrid,
  BookmarkPlus
} from 'lucide-react';
import { fireConfetti } from '../utils/confetti';
import { GlassSegmentedControl } from './GlassSegmentedControl';
import { GlassSelect } from './GlassSelect';
import { GlassSheet } from './GlassSheet';
import { GlassDialog } from './GlassDialog';
import { SaleItemEditorModal } from './SaleItemEditorModal';
import { FastMultiAddSheet } from './FastMultiAddSheet';
import { CatalogItemModal } from './CatalogItemModal';
import { SaleReceiptSheet } from './SaleReceiptSheet';
import { useToast } from './GlassToast';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency } from '../utils/whatsapp';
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
  getItemColorClass,
  formatQtyNumber,
  formatWeightSummary,
  computeLineItem,
  computeLineFromTotal,
  parseQuickItemLines,
  shouldUseBulkPrice,
  cleanNum
} from '../utils/units';
import { triggerHaptic } from '../utils/haptics';

const GST_OPTIONS = [0, 5, 12, 18, 28];

/**
 * Rethought 3-Step Guided Shopkeeper Selling Flow:
 *  Step 1: Who is buying? (Pick existing Khata customer or Walk-in Cash)
 *  Step 2: What are they buying? (Pick or type item → Qty & unit → Price by Rate OR Total → Item Discount)
 *  Step 3: Discount & Paid vs Udhari split (Slider + quick chips + exact Previous → New Udhari math!)
 *
 * Also hosts clean `Items` (Stock catalog) and `Bills` (Past invoices) sub-tabs.
 */
export const SellView = ({
  shop = {},
  customers = [],
  catalog = [],
  sales = [],
  initialSubTab = 'pos',
  initialBulkMode = false,
  initialEntryMode = 'single',
  initialCatalogFilter = 'all',
  launchCounter = 0,
  onAddCatalogItem,
  onUpdateCatalogItem,
  onAdjustItemStock,
  onDeleteCatalogItem,
  onRestoreCatalogItem,
  onLoadStarterCatalog,
  onCreateSale,
  onRecordSalePayment,
  onDeleteSale,
  onRestoreSale,
  onOpenAddCustomer,
  onUpdateShop
}) => {
  const { lang, t, formatRelativeDate } = useLanguage();
  const { hideBalances } = useTheme();
  const { showToast } = useToast();
  const isHi = lang === 'hi';
  const blurClass = hideBalances ? 'balance-hidden' : 'balance-visible';

  const [subTab, setSubTab] = useState(initialSubTab); // 'pos' | 'catalog' | 'bills'
  const [step, setStep] = useState(1); // 1: Customer | 2: Items | 3: Discount & Payment Split
  const [bulkMode, setBulkMode] = useState(initialBulkMode);

  // Sync deep-links from Home ("Sell Item", "Bulk Sell 500kg+", "Low Stock", "Smart List")
  useEffect(() => {
    setSubTab(initialSubTab || 'pos');
    setBulkMode(Boolean(initialBulkMode));
    if (initialCatalogFilter) setCatalogFilter(initialCatalogFilter);
    if (initialSubTab === 'pos' && initialBulkMode) {
      setDraftUnit('kg');
      setDraftQty('500');
    }
    if (initialSubTab === 'pos' && initialEntryMode === 'smart') {
      setItemEntryMode('smart');
      setStep(2);
    } else if (launchCounter > 0 && initialEntryMode === 'single') {
      setItemEntryMode('single');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSubTab, initialBulkMode, initialEntryMode, initialCatalogFilter, launchCounter]);

  // Step 1: Customer Selection
  const [custMode, setCustMode] = useState('existing'); // 'existing' | 'walkin'
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [custSearch, setCustSearch] = useState('');
  const [custFilter, setCustFilter] = useState('all'); // 'all' | 'due' | 'favorite'
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');

  // Step 2: Inline Effortless Item Builder
  const [draftCatalogId, setDraftCatalogId] = useState(null);
  const [draftName, setDraftName] = useState('');
  const [draftQty, setDraftQty] = useState(initialBulkMode ? '500' : '1');
  const [draftUnit, setDraftUnit] = useState('kg');
  const [draftBagKg, setDraftBagKg] = useState('50');
  const [draftPriceMode, setDraftPriceMode] = useState('rate'); // 'rate' | 'total'
  const [draftRate, setDraftRate] = useState('');
  const [draftTotal, setDraftTotal] = useState('');
  const [draftPriceUnit, setDraftPriceUnit] = useState('kg');
  const [draftCost, setDraftCost] = useState('');
  const [draftDiscType, setDraftDiscType] = useState('none'); // 'none' | 'pct' | 'flat'
  const [draftDiscVal, setDraftDiscVal] = useState('');
  const [draftTareKg, setDraftTareKg] = useState('');
  const [draftSaveToCatalog, setDraftSaveToCatalog] = useState(false);
  const [showDraftExtras, setShowDraftExtras] = useState(false);
  const [rateTouched, setRateTouched] = useState(false);

  // Cart & Item Edit Modal
  const [cart, setCart] = useState([]);
  const [editingCartItem, setEditingCartItem] = useState(null);
  const [fastAddOpen, setFastAddOpen] = useState(false);
  const [fastAddInitialMode, setFastAddInitialMode] = useState('grid');

  // Step 2 Entry Mode ('single' | 'smart') — Smart List is a primary inline mode!
  const [itemEntryMode, setItemEntryMode] = useState(initialEntryMode === 'smart' ? 'smart' : 'single');
  const [smartText, setSmartText] = useState('');
  const [smartParsed, setSmartParsed] = useState([]);
  const [smartSavedIds, setSmartSavedIds] = useState({});

  const unitOptions = useMemo(
    () =>
      UNIT_LIST.map((u) => ({
        value: u.id,
        label: isHi ? u.shortHi : u.shortEn,
        subtitle: isHi ? u.labelHi : u.labelEn
      })),
    [isHi]
  );

  // Live instant parsing as user types in inline Smart List
  useEffect(() => {
    if (!smartText.trim()) {
      setSmartParsed([]);
      return;
    }
    setSmartParsed(parseQuickItemLines(smartText, catalog));
  }, [smartText, catalog]);

  const calcSmartRow = (r) =>
    r.priceMode === 'total'
      ? computeLineFromTotal({ qty: Number(r.qty), unit: r.unit, grossTotal: Number(r.price), priceUnit: r.unit })
      : computeLineItem({ qty: Number(r.qty), unit: r.unit, rate: Number(r.price), priceUnit: r.unit });

  const validSmartRows = useMemo(
    () => smartParsed.filter((r) => r.name.trim() && (Number(r.qty) || 0) > 0 && (Number(r.price) || 0) > 0),
    [smartParsed]
  );
  const validSmartTotal = useMemo(
    () => cleanNum(validSmartRows.reduce((s, r) => s + calcSmartRow(r).total, 0), 2),
    [validSmartRows]
  );

  const handleSaveSmartRowToCatalog = (r) => {
    if (!onAddCatalogItem || !r.name.trim() || !(Number(r.price) > 0)) return;
    const calc = calcSmartRow(r);
    const unitRate = r.priceMode === 'total' ? calc.rate : Number(r.price);
    const created = onAddCatalogItem({
      name: r.name.trim(),
      emoji: ['g', 'kg', 'qtl', 'ton'].includes(r.unit) ? '🌾' : ['strip', 'tab', 'btl'].includes(r.unit) ? '💊' : '📦',
      color: 'cyan',
      unit: r.unit || 'pcs',
      priceUnit: r.unit || 'pcs',
      sellPrice: unitRate,
      trackStock: false
    });
    if (created?.id) {
      setSmartSavedIds((prev) => ({ ...prev, [r.id]: true }));
      showToast({
        message: `${created.name} ${isHi ? 'मेरे आइटम्स में सेव!' : 'saved to My Items!'}`,
        type: 'success',
        duration: 1800
      });
    }
  };

  const handleCommitSmartRows = () => {
    if (validSmartRows.length === 0) return;
    const newLines = validSmartRows.map((r) => {
      const unit = r.unit || 'pcs';
      const calc = calcSmartRow(r);
      return {
        id: `si-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        catalogId: r.catalogId || null,
        name: r.name.trim(),
        rawQty: calc.rawQty,
        qty: calc.netQty,
        netQty: calc.netQty,
        unit,
        priceUnit: calc.priceUnit,
        priceMode: r.priceMode || 'rate',
        grossTotal: calc.grossTotal,
        bagWeightKg: 0,
        tareWeightKg: 0,
        weightKg: calc.weightKg,
        rate: r.priceMode === 'total' ? calc.rate : Number(r.price) || 0,
        costPrice: 0,
        isBulk: bulkMode || calc.isBulk,
        discountType: 'none',
        discountValue: 0,
        discountAmt: 0,
        total: calc.total,
        profit: calc.profit
      };
    });
    setCart((prev) => [...prev, ...newLines]);
    setSmartText('');
    setSmartParsed([]);
    setSmartSavedIds({});
    setItemEntryMode('single');
    triggerHaptic('success');
    showToast({
      message: `${newLines.length} ${isHi ? 'आइटम बिल में जुड़े!' : 'items added to bill!'}`,
      type: 'success',
      duration: 2000
    });
  };

  // Step 3: Bill Discount, Extras & Interactive Paid vs Udhari Split
  const [billDiscType, setBillDiscType] = useState('none'); // 'none' | 'pct' | 'flat'
  const [billDiscVal, setBillDiscVal] = useState('');
  const [taxPct, setTaxPct] = useState(0);
  const [extraCharges, setExtraCharges] = useState('');
  const [roundOffOn, setRoundOffOn] = useState(true);
  const [billNote, setBillNote] = useState('');
  const [showStep3Extras, setShowStep3Extras] = useState(false);
  const [paidNowInput, setPaidNowInput] = useState('');
  const [paidNowTouched, setPaidNowTouched] = useState(false); // once user sets split, keep it
  const [paymentMode, setPaymentMode] = useState('cash'); // 'cash' | 'upi' | 'bank'
  const [showCustomerSwapSheet, setShowCustomerSwapSheet] = useState(false);
  const [swapSearch, setSwapSearch] = useState('');

  // Catalog State
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogFilter, setCatalogFilter] = useState('all');
  const [catalogModal, setCatalogModal] = useState({ open: false, editing: null });
  const [restockModal, setRestockModal] = useState(null);
  const [restockQty, setRestockQty] = useState('500');
  const [pendingDeleteItem, setPendingDeleteItem] = useState(null);

  // Bills State
  const [billsSearch, setBillsSearch] = useState('');
  const [billsFilter, setBillsFilter] = useState('all');
  const [activeSaleId, setActiveSaleId] = useState(null);

  const selectedCustomer = useMemo(
    () => (selectedCustomerId ? customers.find((c) => c.id === selectedCustomerId) || null : null),
    [customers, selectedCustomerId]
  );

  const activeSale = useMemo(
    () => (activeSaleId ? sales.find((s) => s.id === activeSaleId) || null : null),
    [sales, activeSaleId]
  );

  const selectedDraftCatalogItem = useMemo(
    () => (draftCatalogId ? catalog.find((c) => c.id === draftCatalogId) || null : null),
    [catalog, draftCatalogId]
  );

  // Compatible price units for inline item builder
  const draftPriceUnits = useMemo(
    () => getCompatiblePriceUnits(draftUnit, draftUnit === 'bag' ? Number(draftBagKg) || 0 : 0),
    [draftUnit, draftBagKg]
  );

  useEffect(() => {
    if (!draftPriceUnits.includes(draftPriceUnit)) {
      setDraftPriceUnit(draftPriceUnits[0] || draftUnit);
    }
  }, [draftPriceUnits, draftPriceUnit, draftUnit]);

  // Auto-apply catalog bulk price when crossing bulk threshold or in bulk mode
  const isDraftAutoBulk = useMemo(() => {
    if (!selectedDraftCatalogItem || !(Number(selectedDraftCatalogItem.bulkPrice) > 0)) return false;
    return shouldUseBulkPrice(selectedDraftCatalogItem, Number(draftQty) || 0, draftUnit, bulkMode);
  }, [selectedDraftCatalogItem, draftQty, draftUnit, bulkMode]);

  useEffect(() => {
    if (!selectedDraftCatalogItem || rateTouched || draftPriceMode !== 'rate') return;
    setDraftRate(String(isDraftAutoBulk ? selectedDraftCatalogItem.bulkPrice : selectedDraftCatalogItem.sellPrice));
    setDraftPriceUnit(selectedDraftCatalogItem.priceUnit || selectedDraftCatalogItem.unit || 'kg');
  }, [selectedDraftCatalogItem, isDraftAutoBulk, rateTouched, draftPriceMode]);

  const draftUnitGroup = getUnitDef(draftUnit).group;
  const draftIsWeightLike = draftUnitGroup === 'weight' || (draftUnit === 'bag' && Number(draftBagKg) > 0);

  const draftCalc = useMemo(
    () =>
      draftPriceMode === 'total'
        ? computeLineFromTotal({
            qty: Number(draftQty) || 0,
            unit: draftUnit,
            bagWeightKg: Number(draftBagKg) || 0,
            grossTotal: Number(draftTotal) || 0,
            priceUnit: draftPriceUnit,
            costPrice: Number(draftCost) || 0,
            discountType: draftDiscType,
            discountValue: Number(draftDiscVal) || 0,
            tareWeightKg: Number(draftTareKg) || 0
          })
        : computeLineItem({
            qty: Number(draftQty) || 0,
            unit: draftUnit,
            bagWeightKg: Number(draftBagKg) || 0,
            rate: Number(draftRate) || 0,
            priceUnit: draftPriceUnit,
            costPrice: Number(draftCost) || 0,
            discountType: draftDiscType,
            discountValue: Number(draftDiscVal) || 0,
            tareWeightKg: Number(draftTareKg) || 0
          }),
    [draftPriceMode, draftQty, draftUnit, draftBagKg, draftRate, draftTotal, draftPriceUnit, draftCost, draftDiscType, draftDiscVal, draftTareKg]
  );

  const draftEffectiveRate = draftPriceMode === 'total' ? draftCalc.rate : Number(draftRate) || 0;
  const draftEquiv = useMemo(
    () => getBulkEquivalent(Number(draftQty) || 0, draftUnit, lang, Number(draftBagKg) || 0),
    [draftQty, draftUnit, lang, draftBagKg]
  );

  const applyCatalogToDraft = (item) => {
    triggerHaptic('selection');
    setDraftCatalogId(item.id);
    setDraftName(item.name);
    const nextUnit = item.unit || 'kg';
    setDraftUnit(nextUnit);
    setDraftPriceUnit(item.priceUnit || nextUnit);
    setDraftBagKg(String(item.bagWeightKg || 50));
    setDraftCost(item.costPrice ? String(item.costPrice) : '');
    setDraftPriceMode('rate');
    setRateTouched(false);
    const isW = ['g', 'kg', 'qtl', 'ton'].includes(nextUnit);
    const q = bulkMode && isW ? 500 : Number(draftQty) > 0 ? Number(draftQty) : 1;
    if (bulkMode && isW && (Number(draftQty) || 0) < 100) {
      setDraftQty('500');
    }
    const useBulk = shouldUseBulkPrice(item, q, nextUnit, bulkMode);
    setDraftRate(String(useBulk ? item.bulkPrice : item.sellPrice));
  };

  const resetDraft = () => {
    setDraftCatalogId(null);
    setDraftName('');
    setDraftQty(bulkMode ? '500' : '1');
    setDraftUnit('kg');
    setDraftPriceUnit('kg');
    setDraftRate('');
    setDraftTotal('');
    setDraftCost('');
    setDraftDiscType('none');
    setDraftDiscVal('');
    setDraftTareKg('');
    setDraftSaveToCatalog(false);
    setShowDraftExtras(false);
    setRateTouched(false);
  };

  const draftSuggestions = useMemo(() => {
    const q = draftName.toLowerCase().trim();
    if (!q || (selectedDraftCatalogItem && selectedDraftCatalogItem.name === draftName)) return [];
    return catalog.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 5);
  }, [catalog, draftName, selectedDraftCatalogItem]);

  const handleAddDraftItem = (e) => {
    e?.preventDefault();
    if (!draftName.trim() || !(Number(draftQty) > 0) || !(draftEffectiveRate > 0)) return;

    let finalCatalogId = draftCatalogId;
    if (!finalCatalogId && draftSaveToCatalog && onAddCatalogItem) {
      const created = onAddCatalogItem({
        name: draftName.trim(),
        emoji: draftIsWeightLike ? '🌾' : draftUnitGroup === 'volume' ? '🛢️' : '📦',
        color: bulkMode ? 'amber' : 'cyan',
        unit: draftUnit,
        priceUnit: draftPriceUnit,
        bagWeightKg: draftUnit === 'bag' ? Number(draftBagKg) || 50 : 0,
        sellPrice: draftEffectiveRate,
        bulkPrice: bulkMode ? draftEffectiveRate : 0,
        bulkMinQty: bulkMode ? 100 : 0,
        costPrice: Number(draftCost) || 0,
        trackStock: false
      });
      if (created?.id) finalCatalogId = created.id;
    }

    const row = {
      id: `si-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      catalogId: finalCatalogId,
      name: draftName.trim(),
      rawQty: draftCalc.rawQty,
      qty: draftCalc.netQty,
      netQty: draftCalc.netQty,
      unit: draftUnit,
      priceUnit: draftPriceUnit,
      priceMode: draftPriceMode,
      grossTotal: draftCalc.grossTotal,
      bagWeightKg: draftUnit === 'bag' ? Number(draftBagKg) || 50 : 0,
      tareWeightKg: draftCalc.tareWeightKg,
      weightKg: draftCalc.weightKg,
      rate: draftEffectiveRate,
      costPrice: Number(draftCost) || 0,
      isBulk: bulkMode || draftCalc.isBulk,
      discountType: draftDiscType,
      discountValue: Number(draftDiscVal) || 0,
      discountAmt: draftCalc.discountAmt,
      total: draftCalc.total,
      profit: draftCalc.profit
    };

    setCart((prev) => [...prev, row]);
    triggerHaptic('success');
    showToast({
      message: `${row.name} (${formatQtyNumber(row.netQty)} ${getUnitLabel(row.unit, lang)}) ${isHi ? 'बिल में जुड़ा!' : 'added!'}`,
      type: 'success',
      duration: 1600
    });
    resetDraft();
  };

  // Filtered customers for Step 1
  const filteredCustomers = useMemo(() => {
    const q = custSearch.toLowerCase().trim();
    return customers.filter((c) => {
      if (custFilter === 'due' && c.balance <= 0) return false;
      if (custFilter === 'favorite' && !c.favorite) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.nickname && c.nickname.toLowerCase().includes(q)) ||
        (c.village && c.village.toLowerCase().includes(q)) ||
        (c.phone && c.phone.includes(q))
      );
    });
  }, [customers, custSearch, custFilter]);

  const swapFilteredCustomers = useMemo(() => {
    const q = swapSearch.toLowerCase().trim();
    return customers.filter((c) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.phone && c.phone.includes(q)) ||
        (c.village && c.village.toLowerCase().includes(q))
      );
    });
  }, [customers, swapSearch]);

  // Step 3 Bill Summary & Interactive Paid vs Udhari Split
  const billSummary = useMemo(() => {
    const subtotal = cleanNum(cart.reduce((s, r) => s + (Number(r.total) || 0), 0), 2);
    const totalWeightKg = cleanNum(cart.reduce((s, r) => s + (Number(r.weightKg) || 0), 0), 2);
    const itemDiscSum = cleanNum(cart.reduce((s, r) => s + (Number(r.discountAmt) || 0), 0), 2);
    const rawProfit = cleanNum(cart.reduce((s, r) => s + (Number(r.profit) || 0), 0), 2);

    const dVal = Math.max(0, Number(billDiscVal) || 0);
    let billDiscAmt = 0;
    if (billDiscType === 'pct' && dVal > 0) {
      billDiscAmt = cleanNum((subtotal * Math.min(100, dVal)) / 100, 2);
    } else if (billDiscType === 'flat' && dVal > 0) {
      billDiscAmt = cleanNum(Math.min(subtotal, dVal), 2);
    }

    const taxable = Math.max(0, subtotal - billDiscAmt);
    const taxAmount = taxPct > 0 ? cleanNum((taxable * taxPct) / 100, 2) : 0;
    const extra = Math.max(0, Number(extraCharges) || 0);
    const rawGrand = taxable + taxAmount + extra;
    const grandTotal = roundOffOn ? Math.round(rawGrand) : cleanNum(rawGrand, 2);
    const roundOff = roundOffOn ? cleanNum(grandTotal - rawGrand, 2) : 0;
    const hasProfitData = cart.some((r) => Number(r.costPrice) > 0);
    const estimatedProfit = hasProfitData ? cleanNum(rawProfit - billDiscAmt, 2) : 0;
    const isBulk = bulkMode || totalWeightKg >= 100 || cart.some((r) => r.isBulk);

    return {
      subtotal,
      totalWeightKg,
      itemDiscSum,
      billDiscAmt,
      taxAmount,
      extra,
      roundOff,
      grandTotal,
      estimatedProfit,
      hasProfitData,
      isBulk
    };
  }, [cart, billDiscType, billDiscVal, taxPct, extraCharges, roundOffOn, bulkMode]);

  // Keep default "Paid Now" synced to Grand Total until shopkeeper adjusts split
  useEffect(() => {
    if (!paidNowTouched) {
      setPaidNowInput(billSummary.grandTotal > 0 ? String(billSummary.grandTotal) : '0');
    }
  }, [billSummary.grandTotal, paidNowTouched]);

  const paidNowNum = cleanNum(Math.min(billSummary.grandTotal, Math.max(0, Number(paidNowInput) || 0)), 2);
  const udhariNum = cleanNum(Math.max(0, billSummary.grandTotal - paidNowNum), 2);
  const paidPct = billSummary.grandTotal > 0 ? Math.round((paidNowNum / billSummary.grandTotal) * 100) : 100;
  const prevCustDue = selectedCustomer ? Number(selectedCustomer.balance) || 0 : 0;
  const newCustDue = cleanNum(prevCustDue + udhariNum, 2);

  const setSplitPct = (pct) => {
    triggerHaptic('selection');
    setPaidNowTouched(true);
    const val = Math.round((billSummary.grandTotal * pct) / 100);
    setPaidNowInput(String(val));
  };

  const resetEntireBill = () => {
    setCart([]);
    resetDraft();
    setBillDiscType('none');
    setBillDiscVal('');
    setTaxPct(0);
    setExtraCharges('');
    setBillNote('');
    setPaidNowInput('');
    setPaidNowTouched(false);
    setSelectedCustomerId('');
    setWalkInName('');
    setWalkInPhone('');
    setStep(1);
  };

  const handleCompleteSale = () => {
    if (cart.length === 0 || billSummary.grandTotal <= 0) return;

    if (udhariNum > 0 && !selectedCustomerId) {
      triggerHaptic('heavy');
      setShowCustomerSwapSheet(true);
      showToast({
        message: isHi ? 'उधारी जोड़ने के लिए कस्टमर चुनें' : 'Pick a customer to put remaining balance in Udhari',
        type: 'info'
      });
      return;
    }

    const sale = onCreateSale?.(
      {
        customerId: selectedCustomerId || null,
        customerName: selectedCustomer ? selectedCustomer.name : walkInName.trim(),
        customerPhone: selectedCustomer ? selectedCustomer.phone : walkInPhone.trim(),
        isBulk: billSummary.isBulk,
        items: cart,
        totalWeightKg: billSummary.totalWeightKg,
        subtotal: billSummary.subtotal,
        discountType: billDiscType,
        discountValue: Number(billDiscVal) || 0,
        discountAmt: billSummary.billDiscAmt,
        taxPct,
        taxAmount: billSummary.taxAmount,
        extraCharges: billSummary.extra,
        roundOff: billSummary.roundOff,
        grandTotal: billSummary.grandTotal,
        paidAmount: paidNowNum,
        dueAmount: udhariNum,
        estimatedProfit: billSummary.estimatedProfit,
        paymentMode: paidNowNum === 0 ? 'credit' : paymentMode,
        note: billNote.trim()
      },
      lang
    );

    if (sale) {
      fireConfetti({ particleCount: 54, spread: 72, origin: { y: 0.68 } });
      resetEntireBill();
      setActiveSaleId(sale.id);
    }
  };

  // Catalog Stats & List
  const catalogStats = useMemo(() => {
    const lowCount = catalog.filter(
      (it) => it.trackStock && Number(it.lowStockAlert) > 0 && (Number(it.stockQty) || 0) <= Number(it.lowStockAlert)
    ).length;
    const stockValue = catalog.reduce(
      (sum, it) => sum + (it.trackStock ? (Number(it.stockQty) || 0) * (Number(it.costPrice) || Number(it.sellPrice) || 0) : 0),
      0
    );
    return { total: catalog.length, lowCount, stockValue: Math.round(stockValue) };
  }, [catalog]);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.toLowerCase().trim();
    return catalog.filter((it) => {
      if (catalogFilter === 'low') {
        const isLow = it.trackStock && Number(it.lowStockAlert) > 0 && (Number(it.stockQty) || 0) <= Number(it.lowStockAlert);
        if (!isLow) return false;
      }
      if (catalogFilter === 'bulk' && !(Number(it.bulkPrice) > 0)) return false;
      if (!q) return true;
      return it.name.toLowerCase().includes(q) || (it.category && it.category.toLowerCase().includes(q));
    });
  }, [catalog, catalogSearch, catalogFilter]);

  // Bills List
  const filteredBills = useMemo(() => {
    const q = billsSearch.toLowerCase().trim();
    return [...sales]
      .filter((s) => {
        if (billsFilter === 'bulk' && !s.isBulk) return false;
        if (['paid', 'partial', 'credit'].includes(billsFilter) && s.paymentStatus !== billsFilter) return false;
        if (!q) return true;
        return (
          (s.invoiceNo || '').toLowerCase().includes(q) ||
          (s.customerName || '').toLowerCase().includes(q) ||
          (s.items || []).some((it) => (it.name || '').toLowerCase().includes(q))
        );
      })
      .sort((a, b) => (new Date(b.date).getTime() || 0) - (new Date(a.date).getTime() || 0));
  }, [sales, billsSearch, billsFilter]);

  const handleDeleteSaleWithUndo = (saleId) => {
    const snap = onDeleteSale?.(saleId);
    if (!snap) return;
    showToast({
      message: `${snap.sale.invoiceNo} ${isHi ? 'डिलीट हो गया' : 'deleted'}`,
      type: 'info',
      duration: 5000,
      actionLabel: t.undo,
      onAction: () => {
        onRestoreSale?.(snap);
        showToast({ message: isHi ? 'बिल वापस आ गया!' : 'Invoice restored!', type: 'success' });
      }
    });
  };

  const handleDeleteItemWithUndo = (itemId) => {
    const removed = onDeleteCatalogItem?.(itemId);
    if (!removed) return;
    showToast({
      message: `${removed.name} ${isHi ? 'डिलीट हो गया' : 'deleted'}`,
      type: 'info',
      duration: 5000,
      actionLabel: t.undo,
      onAction: () => {
        onRestoreCatalogItem?.(removed);
        showToast({ message: isHi ? 'आइटम वापस आ गया!' : 'Item restored!', type: 'success' });
      }
    });
  };

  const customerBadgeLabel = selectedCustomer
    ? selectedCustomer.name
    : custMode === 'walkin'
    ? walkInName.trim() || (isHi ? 'कैश ग्राहक' : 'Walk-in Cash')
    : null;

  return (
    <div className="space-y-3.5 pb-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div>
          <h2 className="text-[22px] font-extrabold text-ink tracking-[-0.025em] leading-tight">
            {isHi ? 'बिक्री और बिल' : 'Sell & Bill'}
          </h2>
          <p className="text-xs text-ink-muted font-medium mt-0.5">
            {isHi ? 'ग्राहक चुनें → सामान व वज़न → पेमेंट / उधारी' : 'Customer → Items & Price → Paid vs Udhari'}
          </p>
        </div>

        {subTab === 'catalog' && (
          <button
            type="button"
            onClick={() => setCatalogModal({ open: true, editing: null })}
            className="h-9 px-3.5 rounded-full lg-tint-amber text-white font-bold text-xs flex items-center gap-1.5 glass-sheen press-btn shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.6]" />
            <span>{isHi ? 'नया आइटम' : 'Add Item'}</span>
          </button>
        )}
      </div>

      {/* Top Switcher: New Bill / Items / Bills */}
      <GlassSegmentedControl
        size="sm"
        value={subTab}
        onChange={setSubTab}
        options={[
          {
            value: 'pos',
            label: cart.length > 0 ? `${isHi ? 'नया बिल' : 'New Bill'} (${cart.length})` : isHi ? 'नया बिल' : 'New Bill',
            icon: ShoppingBag,
            activeBgClass: bulkMode ? 'lg-tint-sunset' : 'lg-tint-cyan'
          },
          {
            value: 'catalog',
            label: `${isHi ? 'स्टॉक' : 'Items'} (${catalog.length})`,
            icon: Package,
            activeBgClass: 'lg-tint-amber'
          },
          {
            value: 'bills',
            label: `${isHi ? 'बिल' : 'Bills'} (${sales.length})`,
            icon: ReceiptText,
            activeBgClass: 'lg-tint-violet'
          }
        ]}
      />

      {/* ═══════════════ TAB 1: GUIDED 3-STEP SELLING FLOW ═══════════════ */}
      {subTab === 'pos' && (
        <div className="space-y-3.5">
          {/* Interactive 3-Step Pill Progress Bar */}
          <div className="lg-pill rounded-[20px] p-1.5 grid grid-cols-3 gap-1">
            {[
              { n: 1, label: isHi ? '1. ग्राहक' : '1. Customer' },
              { n: 2, label: isHi ? `2. सामान${cart.length ? ` (${cart.length})` : ''}` : `2. Items${cart.length ? ` (${cart.length})` : ''}` },
              { n: 3, label: isHi ? '3. पेमेंट' : '3. Payment' }
            ].map((s) => {
              const isActive = step === s.n;
              const canJump = s.n === 1 || s.n === 2 || (s.n === 3 && cart.length > 0);
              const isDone = (s.n === 1 && (selectedCustomerId || custMode === 'walkin') && step > 1) || (s.n === 2 && cart.length > 0 && step > 2);
              return (
                <button
                  key={s.n}
                  type="button"
                  disabled={!canJump}
                  onClick={() => {
                    triggerHaptic('selection');
                    setStep(s.n);
                  }}
                  className={`py-2 px-1.5 rounded-[14px] text-[11px] font-extrabold transition-all press-btn truncate disabled:opacity-40 ${
                    isActive
                      ? 'lg-pill-brand text-white'
                      : isDone
                      ? 'bg-emerald-500/14 text-emerald-700 dark:text-emerald-300'
                      : 'text-ink-muted'
                  }`}
                >
                  {isDone ? `✓ ${s.label.slice(3)}` : s.label}
                </button>
              );
            })}
          </div>

          {/* ─────────── STEP 1: SELECT CUSTOMER ─────────── */}
          {step === 1 && (
            <div className="space-y-3 anim-step-fwd">
              {/* Retail / Bulk quick mode pill */}
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="text-xs font-extrabold text-ink">
                  {isHi ? 'किसे माल बेच रहे हैं?' : 'Who is buying?'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    const next = !bulkMode;
                    setBulkMode(next);
                    if (next) {
                      setDraftUnit('kg');
                      setDraftQty('500');
                    } else {
                      setDraftQty('1');
                    }
                  }}
                  className={`px-3 py-1 rounded-full text-[10.5px] font-extrabold flex items-center gap-1 press-btn ${
                    bulkMode ? 'lg-pill-sunset text-white' : 'lg-pill text-ink-secondary'
                  }`}
                >
                  {bulkMode ? <Truck className="w-3 h-3" /> : <Scale className="w-3 h-3" />}
                  <span>{bulkMode ? (isHi ? 'थोक 500kg+ चालू' : 'Bulk 500kg+ ON') : (isHi ? 'थोक मोड' : 'Bulk Mode')}</span>
                </button>
              </div>

              {/* Existing Customer vs Walk-in Cash */}
              <GlassSegmentedControl
                size="sm"
                value={custMode}
                onChange={setCustMode}
                options={[
                  { value: 'existing', label: isHi ? `खाता कस्टमर (${customers.length})` : `Existing (${customers.length})`, icon: User, activeBgClass: 'lg-tint-brand' },
                  { value: 'walkin', label: isHi ? 'कैश / वॉक-इन' : 'Walk-in Cash', icon: Banknote, activeBgClass: 'lg-tint-emerald' }
                ]}
              />

              {custMode === 'existing' ? (
                <div className="space-y-2.5">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        placeholder={t.searchPlaceholder}
                        value={custSearch}
                        onChange={(e) => setCustSearch(e.target.value)}
                        className="w-full pl-10 pr-8 py-2.5 rounded-[18px] lg-input text-xs font-semibold"
                      />
                      {custSearch && (
                        <button
                          type="button"
                          onClick={() => setCustSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {onOpenAddCustomer && (
                      <button
                        type="button"
                        onClick={onOpenAddCustomer}
                        className="px-3 rounded-[18px] lg-pill-violet text-white flex items-center gap-1 text-[11px] font-bold shrink-0 press-btn"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>{isHi ? 'नया' : 'New'}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex gap-1.5">
                    {[
                      { id: 'all', label: t.filterAll },
                      { id: 'due', label: t.filterDue },
                      { id: 'favorite', label: t.filterFavorites }
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic('selection');
                          setCustFilter(f.id);
                        }}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold press-btn ${
                          custFilter === f.id ? 'lg-pill-brand text-white' : 'lg-pill text-ink-secondary'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {filteredCustomers.length === 0 ? (
                    <div className="lg-surface rounded-[24px] p-8 text-center space-y-2.5">
                      <p className="text-xs font-bold text-ink-muted">
                        {customers.length === 0 ? t.noCustomers : t.noMatchingCustomers}
                      </p>
                      <div className="flex gap-2 justify-center flex-wrap">
                        {onOpenAddCustomer && (
                          <button
                            type="button"
                            onClick={onOpenAddCustomer}
                            className="px-4 py-2 rounded-full lg-pill-brand text-white text-xs font-bold inline-flex items-center gap-1.5 press-btn"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>{t.addNewCustomer}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setCustMode('walkin');
                            setStep(2);
                          }}
                          className="px-4 py-2 rounded-full lg-pill text-ink text-xs font-bold press-btn"
                        >
                          {isHi ? 'कैश में बेचें →' : 'Sell Walk-in →'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {filteredCustomers.map((c) => {
                        const isSelected = selectedCustomerId === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              triggerHaptic('medium');
                              setSelectedCustomerId(c.id);
                              setStep(2);
                            }}
                            className={`w-full p-3.5 rounded-[22px] flex items-center justify-between gap-3 text-left press-card border ${
                              isSelected ? 'lg-elevated !border-indigo-500/60' : 'lg-surface'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {c.photo ? (
                                <img
                                  src={c.photo}
                                  alt={c.name}
                                  className="w-11 h-11 rounded-[14px] object-cover border border-white/75 shrink-0"
                                />
                              ) : (
                                <div
                                  className={`w-11 h-11 rounded-[14px] text-white font-extrabold text-base flex items-center justify-center shrink-0 ${
                                    c.balance > 0 ? 'lg-pill-brand' : 'lg-pill-emerald'
                                  }`}
                                >
                                  {c.name.charAt(0)}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="font-bold text-[14px] text-ink truncate">
                                  {c.name}{' '}
                                  {c.nickname && (
                                    <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                                      ({c.nickname})
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-ink-muted flex items-center gap-1 mt-0.5 truncate">
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  <span>{c.village}</span>
                                  {c.phone && <span className="tabular-nums">• {c.phone}</span>}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <div className="text-right">
                                <span
                                  className={`text-[13.5px] font-extrabold tabular-nums ${
                                    c.balance > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                                  } ${blurClass}`}
                                >
                                  {formatCurrency(c.balance)}
                                </span>
                                <span className="block text-[9px] font-bold text-ink-muted uppercase">
                                  {c.balance > 0 ? (isHi ? 'पुरानी उधारी' : 'Old due') : t.paidInFull}
                                </span>
                              </div>
                              <ChevronRight className="w-4 h-4 text-ink-subtle" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="lg-surface rounded-[24px] p-4 space-y-3">
                  <p className="text-xs text-ink-muted font-medium">
                    {isHi ? 'कैश / UPI ग्राहक के लिए नाम-फ़ोन वैकल्पिक है।' : 'Optional for quick cash / UPI customers.'}
                  </p>
                  <input
                    type="text"
                    placeholder={isHi ? 'ग्राहक का नाम (वैकल्पिक)' : 'Customer name (optional)'}
                    value={walkInName}
                    onChange={(e) => setWalkInName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[16px] lg-input text-sm font-semibold"
                  />
                  <input
                    type="tel"
                    inputMode="numeric"
                    placeholder={isHi ? 'फ़ोन नंबर (WhatsApp बिल के लिए)' : 'Phone number (for WhatsApp bill)'}
                    value={walkInPhone}
                    onChange={(e) => setWalkInPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[16px] lg-input text-sm font-semibold tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      setSelectedCustomerId('');
                      setStep(2);
                    }}
                    className="w-full py-3.5 rounded-[18px] lg-pill-emerald text-white font-extrabold text-sm flex items-center justify-center gap-1.5 glass-sheen press-btn"
                  >
                    <span>{isHi ? 'आगे बढ़ें: सामान जोड़ें' : 'Next: Add Items'}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ─────────── STEP 2: INLINE ITEM BUILDER (NAME → QTY → RATE OR TOTAL → DISCOUNT) ─────────── */}
          {step === 2 && (
            <div className="space-y-3 anim-step-fwd">
              {/* Compact Customer Bar (1 tap to switch) */}
              <div className="lg-surface rounded-[20px] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-8 h-8 rounded-[11px] text-white font-extrabold text-xs flex items-center justify-center shrink-0 ${selectedCustomer ? 'lg-pill-brand' : 'lg-pill-emerald'}`}>
                    {(customerBadgeLabel || 'C').charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-extrabold text-ink truncate">
                      {customerBadgeLabel || (isHi ? 'कैश ग्राहक' : 'Walk-in Cash')}
                    </div>
                    {selectedCustomer && (
                      <div className={`text-[10px] font-bold tabular-nums ${prevCustDue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'} ${blurClass}`}>
                        {prevCustDue > 0
                          ? `${isHi ? 'पुरानी उधारी:' : 'Current Udhari:'} ${formatCurrency(prevCustDue)}`
                          : isHi ? 'कोई उधारी नहीं ✓' : 'Zero due ✓'}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    setStep(1);
                  }}
                  className="px-2.5 py-1 rounded-full lg-pill text-[10.5px] font-bold text-indigo-600 dark:text-sky-300 shrink-0 press-btn"
                >
                  {isHi ? 'बदलें' : 'Change'}
                </button>
              </div>

              {/* Primary Entry Mode Switcher: Single Item | Smart List | Multi-Tap Grid */}
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'single', label: isHi ? '1-एक आइटम' : 'Single', icon: ShoppingBag, activeClass: bulkMode ? 'lg-pill-sunset text-white' : 'lg-pill-cyan text-white' },
                  { id: 'smart', label: isHi ? 'स्मार्ट लिस्ट' : 'Smart List', icon: ClipboardPaste, activeClass: 'lg-pill-violet text-white' },
                  { id: 'tap', label: isHi ? '1-टैप ग्रिड' : 'Multi-Tap', icon: LayoutGrid, activeClass: 'lg-pill-amber text-white' }
                ].map((m) => {
                  const Icon = m.icon;
                  const active = m.id !== 'tap' && itemEntryMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        if (m.id === 'tap') {
                          setFastAddInitialMode('grid');
                          setFastAddOpen(true);
                        } else {
                          setItemEntryMode(m.id);
                        }
                      }}
                      className={`py-2.5 px-2 rounded-[16px] text-[11px] font-extrabold flex items-center justify-center gap-1.5 press-btn ${
                        active ? m.activeClass : 'lg-pill text-ink-secondary'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* ── PRIMARY INLINE MODE: SMART FREE-TEXT LIST ── */}
              {itemEntryMode === 'smart' && (
                <div className="lg-elevated rounded-[26px] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-sm font-extrabold text-ink flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-violet-500 shrink-0" />
                        <span>{isHi ? 'स्मार्ट लिस्ट (WhatsApp मोड)' : 'Smart List Mode'}</span>
                      </span>
                      <p className="text-[10.5px] text-ink-muted font-medium mt-0.5">
                        {isHi ? 'जैसे चाहो लिखो: salt 1 packet 32 chini 2kg 119' : 'Type freely: salt 1 packet 32 chini 2kg 119'}
                      </p>
                    </div>
                    {smartText && (
                      <button
                        type="button"
                        onClick={() => {
                          setSmartText('');
                          setSmartParsed([]);
                        }}
                        className="text-[10.5px] font-bold text-rose-500 shrink-0"
                      >
                        {isHi ? 'साफ़' : 'Clear'}
                      </button>
                    )}
                  </div>

                  <textarea
                    rows={4}
                    value={smartText}
                    onChange={(e) => setSmartText(e.target.value)}
                    placeholder={'salt 1 packet 32 chini 2kg 119\noil 1L155   paracetamol 2 strip 30'}
                    className="w-full p-3 rounded-[18px] lg-input text-[13.5px] font-semibold leading-relaxed resize-none"
                  />

                  <div className="flex gap-1.5 flex-wrap items-center">
                    {[
                      { lbl: isHi ? 'उदाहरण: किराना' : 'Try Grocery', txt: 'salt 1 packet 32 chini 2kg 119 oil 1L 155 rice 5kg @ 68' },
                      { lbl: isHi ? 'उदाहरण: मेडिकल' : 'Try Chemist', txt: 'paracetamol 500mg 2 strip 30 ors 3 pkt 66 cough syrup 1 btl 95' }
                    ].map((ex) => (
                      <button
                        key={ex.lbl}
                        type="button"
                        onClick={() => setSmartText(ex.txt)}
                        className="px-2.5 py-1 rounded-full lg-pill text-[10px] font-bold text-violet-600 dark:text-violet-300 press-btn"
                      >
                        {ex.lbl}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setCatalogModal({ open: true, editing: null })}
                      className="px-2.5 py-1 rounded-full lg-pill-emerald text-white text-[10px] font-extrabold inline-flex items-center gap-1 press-btn"
                    >
                      <Plus className="w-3 h-3 stroke-[2.8]" />
                      <span>{isHi ? 'नया आइटम सेव' : 'New Saved Item'}</span>
                    </button>
                  </div>

                  {/* Live Parsed Editable Items */}
                  {smartParsed.length > 0 && (
                    <div className="space-y-2 pt-1 border-t border-glass">
                      <div className="flex items-center justify-between px-0.5">
                        <span className="lg-eyebrow">
                          {isHi ? `${smartParsed.length} आइटम पहचाने गए` : `${smartParsed.length} items detected live`}
                        </span>
                        <span className="text-[10px] font-bold text-ink-muted">
                          {isHi ? 'TOT = कुल ₹ • /U = प्रति यूनिट' : 'TOT = flat • /U = per unit'}
                        </span>
                      </div>

                      {smartParsed.map((r) => {
                        const calc = calcSmartRow(r);
                        const canSave = onAddCatalogItem && !r.catalogId && !smartSavedIds[r.id] && Number(r.price) > 0;
                        return (
                          <div key={r.id} className="lg-surface rounded-[18px] p-2.5 space-y-2">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={r.name}
                                onChange={(e) =>
                                  setSmartParsed((prev) => prev.map((x) => (x.id === r.id ? { ...x, name: e.target.value } : x)))
                                }
                                className="flex-1 px-2.5 py-1.5 rounded-xl lg-input text-xs font-bold min-w-0"
                              />
                              {canSave && (
                                <button
                                  type="button"
                                  onClick={() => handleSaveSmartRowToCatalog(r)}
                                  title={isHi ? 'मेरे आइटम्स में सेव करें' : 'Save to My Items'}
                                  className="px-2 py-1.5 rounded-xl bg-emerald-500/14 text-emerald-700 dark:text-emerald-300 text-[9.5px] font-extrabold inline-flex items-center gap-1 shrink-0 press-btn"
                                >
                                  <BookmarkPlus className="w-3 h-3" />
                                  <span>{isHi ? 'सेव' : 'Save'}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setSmartParsed((prev) => prev.filter((x) => x.id !== r.id))}
                                className="w-7 h-7 rounded-lg text-rose-500 flex items-center justify-center shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="grid grid-cols-[58px_auto_1fr_auto] gap-1.5 items-center">
                              <input
                                type="number"
                                step="any"
                                inputMode="decimal"
                                value={r.qty}
                                onChange={(e) =>
                                  setSmartParsed((prev) => prev.map((x) => (x.id === r.id ? { ...x, qty: e.target.value } : x)))
                                }
                                className="px-2 py-1.5 rounded-xl lg-input text-xs font-bold text-center tabular-nums"
                              />
                              <GlassSelect
                                size="sm"
                                showValueOnly
                                title={isHi ? 'यूनिट चुनें' : 'Select Unit'}
                                value={r.unit}
                                onChange={(val) =>
                                  setSmartParsed((prev) => prev.map((x) => (x.id === r.id ? { ...x, unit: val } : x)))
                                }
                                options={unitOptions}
                                triggerClassName="!rounded-xl min-w-[66px] !py-1.5"
                              />
                              <input
                                type="number"
                                step="any"
                                inputMode="decimal"
                                placeholder="₹"
                                value={r.price}
                                onChange={(e) =>
                                  setSmartParsed((prev) => prev.map((x) => (x.id === r.id ? { ...x, price: e.target.value } : x)))
                                }
                                className="px-2.5 py-1.5 rounded-xl lg-input text-xs font-extrabold text-right tabular-nums"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setSmartParsed((prev) =>
                                    prev.map((x) => (x.id === r.id ? { ...x, priceMode: x.priceMode === 'total' ? 'rate' : 'total' } : x))
                                  )
                                }
                                className={`px-2 py-1.5 rounded-xl text-[9.5px] font-extrabold shrink-0 press-btn ${
                                  r.priceMode === 'total' ? 'lg-pill-amber text-white' : 'lg-pill text-ink-secondary'
                                }`}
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

                  <button
                    type="button"
                    disabled={validSmartRows.length === 0}
                    onClick={handleCommitSmartRows}
                    className="w-full py-3 rounded-[18px] lg-pill-violet text-white font-extrabold text-sm flex items-center justify-center gap-2 glass-sheen press-btn disabled:opacity-45"
                  >
                    <Check className="w-4.5 h-4.5 stroke-[2.6]" />
                    <span>
                      {validSmartRows.length > 0
                        ? isHi
                          ? `${validSmartRows.length} आइटम बिल में जोड़ें`
                          : `Add All ${validSmartRows.length} Items to Bill`
                        : isHi
                        ? 'पहले सामान टाइप करें'
                        : 'Type Items Above First'}
                    </span>
                    {validSmartTotal > 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-white/22 text-xs tabular-nums">
                        {formatCurrency(validSmartTotal)}
                      </span>
                    )}
                  </button>
                </div>
              )}

              {/* Clean Guided Inline Add-Item Card (Default Single Mode) */}
              {itemEntryMode === 'single' && (
              <form onSubmit={handleAddDraftItem} className="lg-elevated rounded-[26px] p-4 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-ink">
                    {isHi ? 'सामान जोड़ें' : 'Add Item'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('medium');
                        setFastAddInitialMode('rows');
                        setFastAddOpen(true);
                      }}
                      className="px-2.5 py-1 rounded-full lg-pill-sunset text-white text-[10px] font-extrabold flex items-center gap-1 press-btn"
                    >
                      <Zap className="w-3 h-3 fill-current" />
                      <span>{isHi ? 'फ़ास्ट रो' : 'Rapid Rows'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        const next = !bulkMode;
                        setBulkMode(next);
                        if (next && (Number(draftQty) || 0) < 100 && draftUnitGroup === 'weight') {
                          setDraftUnit('kg');
                          setDraftQty('500');
                        }
                      }}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1 press-btn ${
                        bulkMode ? 'lg-pill-amber text-white' : 'lg-pill text-ink-secondary'
                      }`}
                    >
                      {bulkMode ? <Truck className="w-3 h-3" /> : <Scale className="w-3 h-3" />}
                      <span>{bulkMode ? (isHi ? 'थोक' : 'Bulk') : (isHi ? 'रिटेल' : 'Retail')}</span>
                    </button>
                  </div>
                </div>

                {/* 1. Saved Items Quick Chips (ALL items — zero cap! + "+ New Item" button) */}
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {catalog.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => applyCatalogToDraft(cat)}
                      className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 press-btn border ${
                        draftCatalogId === cat.id
                          ? 'lg-pill-brand text-white border-transparent'
                          : 'lg-pill text-ink'
                      }`}
                    >
                      <span>{cat.emoji || '📦'}</span>
                      <span>{cat.name}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setCatalogModal({ open: true, editing: null })}
                    className="px-2.5 py-1.5 rounded-full lg-pill-emerald text-white text-[11px] font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1 press-btn"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
                    <span>{isHi ? 'नया आइटम' : 'New Item'}</span>
                  </button>
                </div>

                {/* 2. Item Name Input */}
                <div className="space-y-1">
                  <input
                    type="text"
                    required
                    placeholder={isHi ? 'सामान का नाम लिखें (जैसे: गेहूँ, चीनी, तेल...)' : 'Type or pick item name (e.g. Wheat, Rice, Oil...)'}
                    value={draftName}
                    onChange={(e) => {
                      setDraftName(e.target.value);
                      if (selectedDraftCatalogItem && e.target.value !== selectedDraftCatalogItem.name) {
                        setDraftCatalogId(null);
                      }
                    }}
                    className="w-full px-3.5 py-2.5 rounded-[18px] lg-input text-sm font-bold"
                  />
                  {draftSuggestions.length > 0 && (
                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                      {draftSuggestions.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => applyCatalogToDraft(s)}
                          className="px-2.5 py-1 rounded-full bg-indigo-500/12 text-indigo-700 dark:text-sky-300 text-[10.5px] font-bold whitespace-nowrap press-btn"
                        >
                          {s.emoji} {s.name} • ₹{bulkMode && s.bulkPrice > 0 ? s.bulkPrice : s.sellPrice}/{getUnitLabel(s.priceUnit || s.unit, lang)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. Quantity & Unit */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      required
                      step="any"
                      min="0.001"
                      inputMode="decimal"
                      placeholder="0"
                      value={draftQty}
                      onChange={(e) => setDraftQty(e.target.value)}
                      className="flex-1 px-3.5 py-2.5 rounded-[18px] lg-input text-xl font-extrabold tabular-nums text-ink"
                    />
                    <span className="px-3 py-2.5 rounded-[16px] lg-subtile text-xs font-extrabold text-ink min-w-[60px] text-center">
                      {getUnitLabel(draftUnit, lang)}
                    </span>
                  </div>

                  {draftEquiv && (
                    <div className="px-2.5 py-1 rounded-full bg-amber-500/14 text-amber-700 dark:text-amber-200 text-[10.5px] font-bold inline-flex items-center gap-1 tabular-nums">
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span>= {draftEquiv}</span>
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
                          setDraftUnit(u.id);
                        }}
                        className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold whitespace-nowrap shrink-0 press-btn ${
                          draftUnit === u.id
                            ? bulkMode ? 'lg-pill-sunset text-white' : 'lg-pill-cyan text-white'
                            : 'lg-pill text-ink-secondary'
                        }`}
                      >
                        {isHi ? u.shortHi : u.shortEn}
                      </button>
                    ))}
                  </div>

                  {/* Quick Weight / Bulk / Volume / Count Presets */}
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {draftUnitGroup === 'weight' &&
                      (bulkMode ? BULK_WEIGHT_PRESETS : [...RETAIL_WEIGHT_PRESETS.slice(1, 7), { qty: 100, unit: 'kg', label: '100kg' }, { qty: 500, unit: 'kg', label: '500kg' }, { qty: 1000, unit: 'kg', label: '1000kg' }]).map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            triggerHaptic('selection');
                            setDraftQty(String(p.qty));
                            setDraftUnit(p.unit);
                          }}
                          className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold whitespace-nowrap shrink-0 tabular-nums press-btn ${
                            Number(draftQty) === p.qty && draftUnit === p.unit
                              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                              : 'bg-amber-500/12 text-amber-800 dark:text-amber-200'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    {draftUnitGroup === 'volume' &&
                      VOLUME_PRESETS.map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            triggerHaptic('selection');
                            setDraftQty(String(p.qty));
                            setDraftUnit(p.unit);
                          }}
                          className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold whitespace-nowrap shrink-0 tabular-nums press-btn ${
                            Number(draftQty) === p.qty && draftUnit === p.unit ? 'lg-pill-cyan text-white' : 'lg-pill text-ink-secondary'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    {draftUnitGroup === 'count' &&
                      COUNT_PRESETS.map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            triggerHaptic('selection');
                            setDraftQty(String(p.qty));
                          }}
                          className={`px-3 py-1 rounded-full text-[10.5px] font-bold whitespace-nowrap shrink-0 tabular-nums press-btn ${
                            Number(draftQty) === p.qty ? 'lg-pill-brand text-white' : 'lg-pill text-ink-secondary'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                  </div>
                </div>

                {/* 4. Price Toggle: By Rate (₹/unit) OR By Total (₹) */}
                <div className="space-y-2 pt-1 border-t border-glass">
                  <GlassSegmentedControl
                    size="sm"
                    value={draftPriceMode}
                    onChange={(nextMode) => {
                      if (nextMode === 'total' && draftPriceMode === 'rate' && draftCalc.grossTotal > 0) {
                        setDraftTotal(String(draftCalc.grossTotal));
                      } else if (nextMode === 'rate' && draftPriceMode === 'total' && draftCalc.rate > 0) {
                        setDraftRate(String(draftCalc.rate));
                      }
                      setDraftPriceMode(nextMode);
                    }}
                    options={[
                      { value: 'rate', label: isHi ? 'रेट से (₹/यूनिट)' : 'By Price / Unit', activeBgClass: 'lg-tint-brand' },
                      { value: 'total', label: isHi ? 'सीधे कुल ₹ लिखें' : 'By Total Price (₹)', activeBgClass: 'lg-tint-amber' }
                    ]}
                  />

                  {draftPriceMode === 'rate' ? (
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-extrabold text-ink-muted pointer-events-none">₹</span>
                        <input
                          type="number"
                          required
                          step="any"
                          min="0.01"
                          inputMode="decimal"
                          placeholder={isHi ? 'रेट लिखें' : 'Price per unit'}
                          value={draftRate}
                          onChange={(e) => {
                            setRateTouched(true);
                            setDraftRate(e.target.value);
                          }}
                          className="w-full pl-8 pr-3 py-2.5 rounded-[18px] lg-input text-lg font-extrabold tabular-nums"
                        />
                      </div>
                      <span className="text-xs font-extrabold text-ink-muted">/</span>
                      <span className="px-3 py-2.5 rounded-[16px] lg-subtile text-xs font-extrabold text-ink min-w-[54px] text-center">
                        {getUnitLabel(draftPriceUnit, lang)}
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-extrabold text-ink-muted pointer-events-none">₹</span>
                        <input
                          type="number"
                          required
                          step="any"
                          min="0.01"
                          inputMode="decimal"
                          placeholder={isHi ? 'इस सामान की कुल कीमत (₹)' : 'Total amount for this item (₹)'}
                          value={draftTotal}
                          onChange={(e) => {
                            setRateTouched(true);
                            setDraftTotal(e.target.value);
                          }}
                          className="w-full pl-8 pr-3 py-2.5 rounded-[18px] lg-input text-lg font-extrabold tabular-nums"
                        />
                      </div>
                      {draftCalc.rate > 0 && Number(draftQty) > 0 && (
                        <div className="text-[11px] font-bold text-indigo-600 dark:text-sky-300 px-1 tabular-nums">
                          ≈ ₹{formatQtyNumber(draftCalc.rate)} / {getUnitLabel(draftPriceUnit, lang)}
                          {isDraftAutoBulk && !rateTouched ? ' • BULK' : ''}
                        </div>
                      )}
                    </div>
                  )}

                  {draftPriceMode === 'rate' && draftPriceUnits.length > 1 && (
                    <div className="flex gap-1.5 items-center flex-wrap">
                      <span className="text-[10px] font-bold text-ink-muted">{isHi ? 'रेट प्रति:' : 'Per:'}</span>
                      {draftPriceUnits.map((pu) => (
                        <button
                          key={pu}
                          type="button"
                          onClick={() => setDraftPriceUnit(pu)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold press-btn ${
                            draftPriceUnit === pu ? 'lg-pill-brand text-white' : 'lg-pill text-ink-secondary'
                          }`}
                        >
                          /{getUnitLabel(pu, lang)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 5. Item Discount (% or ₹) */}
                <div className="space-y-1.5 pt-1 border-t border-glass">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-bold text-ink-muted">
                      {isHi ? 'छूट (Discount, वैकल्पिक)' : 'Item Discount (optional)'}
                    </span>
                    {draftCalc.discountAmt > 0 && (
                      <span className="text-[10.5px] font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        −{formatCurrency(draftCalc.discountAmt)}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-[auto_1fr] gap-2 items-center">
                    <div className="flex gap-1">
                      {[
                        { id: 'none', label: isHi ? 'नहीं' : 'Off' },
                        { id: 'pct', icon: Percent },
                        { id: 'flat', icon: IndianRupee }
                      ].map((opt) => {
                        const Icon = opt.icon;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              triggerHaptic('selection');
                              setDraftDiscType(opt.id);
                              if (opt.id === 'none') setDraftDiscVal('');
                            }}
                            className={`h-9 px-2.5 rounded-xl text-[11px] font-extrabold flex items-center justify-center press-btn ${
                              draftDiscType === opt.id ? 'lg-pill-emerald text-white' : 'lg-pill text-ink-secondary'
                            }`}
                          >
                            {Icon ? <Icon className="w-3.5 h-3.5" /> : opt.label}
                          </button>
                        );
                      })}
                    </div>
                    {draftDiscType !== 'none' && (
                      <input
                        type="number"
                        step="any"
                        min="0"
                        inputMode="decimal"
                        placeholder={draftDiscType === 'pct' ? '%' : '₹'}
                        value={draftDiscVal}
                        onChange={(e) => setDraftDiscVal(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl lg-input text-xs font-extrabold tabular-nums"
                      />
                    )}
                  </div>
                </div>

                {/* Expandable Extras: Tare Weight / Bag kg / Cost / Save Item */}
                <button
                  type="button"
                  onClick={() => setShowDraftExtras((v) => !v)}
                  className="w-full text-[11px] font-bold text-ink-muted flex items-center justify-between pt-1"
                >
                  <span>{isHi ? 'और ऑप्शन (बोरी काटा, खरीद रेट, सेव करें)' : 'More options (Tare wt, Cost, Save item)'}</span>
                  {showDraftExtras ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                {showDraftExtras && (
                  <div className="space-y-2.5 pt-1">
                    {draftUnit === 'bag' && (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-ink-muted shrink-0">{isHi ? '1 बोरी = kg' : 'Bag kg:'}</span>
                        <input
                          type="number"
                          step="any"
                          min="1"
                          value={draftBagKg}
                          onChange={(e) => setDraftBagKg(e.target.value)}
                          className="w-20 px-2.5 py-1.5 rounded-xl lg-input font-bold text-center tabular-nums"
                        />
                      </div>
                    )}
                    {draftIsWeightLike && (
                      <input
                        type="number"
                        step="any"
                        min="0"
                        inputMode="decimal"
                        placeholder={isHi ? 'बोरी / Tare वज़न घटाएं (kg)' : 'Tare / bag weight to deduct (kg)'}
                        value={draftTareKg}
                        onChange={(e) => setDraftTareKg(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl lg-input text-xs font-bold tabular-nums"
                      />
                    )}
                    <input
                      type="number"
                      step="any"
                      min="0"
                      inputMode="decimal"
                      placeholder={isHi ? 'खरीद रेट (मुनाफा देखने के लिए)' : 'Cost price per unit (for profit)'}
                      value={draftCost}
                      onChange={(e) => setDraftCost(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl lg-input text-xs font-bold tabular-nums"
                    />
                    {!draftCatalogId && draftName.trim() && (
                      <button
                        type="button"
                        onClick={() => setDraftSaveToCatalog((v) => !v)}
                        className={`w-full px-3 py-2 rounded-xl border text-[11px] font-bold flex items-center justify-between press-btn ${
                          draftSaveToCatalog ? 'bg-emerald-500/14 border-emerald-500/35 text-emerald-700 dark:text-emerald-300' : 'lg-input text-ink-secondary'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <PackagePlus className="w-3.5 h-3.5" />
                          {isHi ? 'आगे के लिए लिस्ट में सेव रखें' : 'Save item for next time'}
                        </span>
                        {draftSaveToCatalog && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </button>
                    )}
                  </div>
                )}

                {/* Add Item Button */}
                <button
                  type="submit"
                  disabled={!draftName.trim() || !(Number(draftQty) > 0) || !(draftEffectiveRate > 0)}
                  className={`w-full py-3 rounded-[18px] text-white font-extrabold text-sm flex items-center justify-center gap-2 glass-sheen press-btn disabled:opacity-45 ${
                    bulkMode ? 'lg-pill-sunset' : 'lg-pill-cyan'
                  }`}
                >
                  <Plus className="w-4.5 h-4.5 stroke-[2.6]" />
                  <span>{isHi ? 'बिल में जोड़ें' : 'Add to Bill'}</span>
                  {draftCalc.total > 0 && (
                    <span className="px-2 py-0.5 rounded-lg bg-white/22 text-xs tabular-nums">
                      {formatCurrency(draftCalc.total)}
                    </span>
                  )}
                </button>
              </form>
              )}

              {/* Running Added Items List */}
              {cart.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="lg-eyebrow">
                      {isHi ? `बिल में जुड़े सामान (${cart.length})` : `Added Items (${cart.length})`}
                    </span>
                    {billSummary.totalWeightKg > 0 && (
                      <span className="text-[10.5px] font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">
                        {formatWeightSummary(billSummary.totalWeightKg, lang)}
                      </span>
                    )}
                  </div>

                  <div className="lg-surface rounded-[24px] overflow-hidden">
                    {cart.map((row) => (
                      <div key={row.id} className="lg-list-row p-3.5 flex items-start justify-between gap-2.5">
                        <div
                          onClick={() => setEditingCartItem(row)}
                          className="min-w-0 flex-1 cursor-pointer"
                        >
                          <div className="font-bold text-[13px] text-ink truncate">
                            {row.name}
                            {row.isBulk && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-amber-500/18 text-amber-700 dark:text-amber-300 text-[8.5px] font-extrabold">
                                {isHi ? 'थोक' : 'BULK'}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-ink-muted tabular-nums mt-0.5">
                            {formatQtyNumber(row.netQty)} {getUnitLabel(row.unit, lang)} × ₹{formatQtyNumber(row.rate)}/{getUnitLabel(row.priceUnit, lang)}
                            {row.priceMode === 'total' && <span className="ml-1 opacity-75">({isHi ? 'कुल रेट' : 'flat'})</span>}
                          </div>
                          {row.discountAmt > 0 && (
                            <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                              {isHi ? 'छूट:' : 'Disc:'} −{formatCurrency(row.discountAmt)}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[14px] font-extrabold text-ink tabular-nums">
                            {formatCurrency(row.total)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setCart((prev) => prev.filter((r) => r.id !== row.id))}
                            className="w-7 h-7 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center press-btn"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Next Step CTA */}
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      setStep(3);
                    }}
                    className="w-full py-3.5 rounded-[20px] lg-tint-brand text-white font-extrabold text-sm flex items-center justify-center gap-2 glass-sheen press-btn"
                  >
                    <span>{isHi ? 'आगे बढ़ें: छूट व पेमेंट बांटें' : 'Next: Discount & Split Payment'}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/22 text-xs tabular-nums">
                      {formatCurrency(billSummary.grandTotal)}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Quick starter pack tip if catalog empty */}
              {catalog.length === 0 && cart.length === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onLoadStarterCatalog?.(lang);
                    showToast({ message: isHi ? 'पॉपुलर आइटम्स लोड हो गए!' : 'Starter items loaded!', type: 'success' });
                  }}
                  className="w-full px-3.5 py-2.5 rounded-[18px] lg-pill text-[11px] font-bold text-ink-secondary flex items-center justify-center gap-1.5 press-btn"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>{isHi ? 'या 1 टैप में पॉपुलर आइटम्स लोड करें (गेहूँ, चावल, चीनी...)' : 'Or load starter items (Wheat, Rice, Sugar...)'}</span>
                </button>
              )}
            </div>
          )}

          {/* ─────────── STEP 3: BILL DISCOUNT & PAID VS UDHARI SPLIT ─────────── */}
          {step === 3 && (
            <div className="space-y-3.5 anim-step-fwd">
              {/* Header Recap */}
              <div className="lg-elevated rounded-[24px] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-ink-muted">
                      {isHi ? 'बिल समरी' : 'Bill Summary'}
                    </div>
                    <div className="text-[15px] font-extrabold text-ink truncate">
                      {customerBadgeLabel || (isHi ? 'कैश ग्राहक' : 'Walk-in Cash')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-2.5 py-1 rounded-full lg-pill text-[10.5px] font-bold text-indigo-600 dark:text-sky-300 press-btn shrink-0"
                  >
                    + {isHi ? 'और सामान' : 'Items'} ({cart.length})
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs tabular-nums pt-2 border-t border-glass">
                  <span className="text-ink-muted font-semibold">
                    {isHi ? 'सबटोटल' : 'Subtotal'}
                    {billSummary.totalWeightKg > 0 && ` • ${formatWeightSummary(billSummary.totalWeightKg, lang)}`}
                  </span>
                  <span className="font-extrabold text-ink">{formatCurrency(billSummary.subtotal)}</span>
                </div>
              </div>

              {/* Prominent Bill Discount Card (% or ₹) */}
              <div className="lg-surface rounded-[24px] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-ink">
                    {isHi ? 'पूरे बिल पर छूट (Discount)' : 'Bill Discount'}
                  </span>
                  {billSummary.billDiscAmt > 0 && (
                    <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      −{formatCurrency(billSummary.billDiscAmt)}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-[auto_1fr] gap-2 items-center">
                  <div className="flex gap-1">
                    {[
                      { id: 'none', label: '0' },
                      { id: 'flat', icon: IndianRupee },
                      { id: 'pct', icon: Percent }
                    ].map((opt) => {
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            triggerHaptic('selection');
                            setBillDiscType(opt.id);
                            if (opt.id === 'none') setBillDiscVal('');
                          }}
                          className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-extrabold press-btn ${
                            billDiscType === opt.id ? 'lg-pill-emerald text-white' : 'lg-pill text-ink-secondary'
                          }`}
                        >
                          {Icon ? <Icon className="w-4 h-4" /> : opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {billDiscType !== 'none' && (
                    <input
                      type="number"
                      step="any"
                      min="0"
                      inputMode="decimal"
                      placeholder={billDiscType === 'pct' ? 'e.g. 5%' : 'e.g. ₹200'}
                      value={billDiscVal}
                      onChange={(e) => setBillDiscVal(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-2xl lg-input text-base font-extrabold tabular-nums"
                    />
                  )}
                </div>

                <div className="flex gap-1.5 flex-wrap">
                  {[
                    { type: 'pct', val: '2', label: '2%' },
                    { type: 'pct', val: '5', label: '5%' },
                    { type: 'pct', val: '10', label: '10%' },
                    { type: 'flat', val: '50', label: '₹50' },
                    { type: 'flat', val: '100', label: '₹100' },
                    { type: 'flat', val: '500', label: '₹500' }
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setBillDiscType(chip.type);
                        setBillDiscVal(chip.val);
                      }}
                      className="px-2.5 py-1 rounded-full lg-pill text-[10.5px] font-bold text-ink-secondary press-btn"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                {/* Optional GST / Extra Charges / Note */}
                <button
                  type="button"
                  onClick={() => setShowStep3Extras((v) => !v)}
                  className="w-full pt-2 border-t border-glass text-[11px] font-bold text-ink-muted flex items-center justify-between"
                >
                  <span>{isHi ? 'GST / भाड़ा-हमाली / नोट जोड़ें' : 'Add GST / Transport / Note'}</span>
                  {showStep3Extras ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                {showStep3Extras && (
                  <div className="space-y-2.5 pt-1">
                    <div className="grid grid-cols-5 gap-1.5">
                      {GST_OPTIONS.map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setTaxPct(pct)}
                          className={`py-1.5 rounded-xl text-[10.5px] font-bold tabular-nums press-btn ${
                            taxPct === pct ? 'lg-pill-brand text-white' : 'lg-pill text-ink-secondary'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-[1fr_auto] gap-2">
                      <input
                        type="number"
                        step="any"
                        min="0"
                        inputMode="decimal"
                        placeholder={isHi ? 'भाड़ा / हमाली (₹)' : 'Transport / Loading (₹)'}
                        value={extraCharges}
                        onChange={(e) => setExtraCharges(e.target.value)}
                        className="px-3 py-2 rounded-xl lg-input text-xs font-bold tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => setRoundOffOn((v) => !v)}
                        className={`px-3 py-2 rounded-xl text-[10.5px] font-bold border press-btn ${
                          roundOffOn ? 'bg-indigo-500/14 border-indigo-500/35 text-indigo-700 dark:text-sky-300' : 'lg-input text-ink-muted'
                        }`}
                      >
                        {isHi ? 'राउंड' : 'Round'}
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder={t.addNote}
                      value={billNote}
                      onChange={(e) => setBillNote(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl lg-input text-xs font-semibold"
                    />
                  </div>
                )}
              </div>

              {/* ── STAR FEATURE: INTERACTIVE PAID vs UDHARI SPLIT ── */}
              <div className="lg-elevated rounded-[26px] p-4 space-y-3.5">
                <div className="flex items-end justify-between">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-ink-muted">
                      {isHi ? 'कुल फ़ाइनल बिल' : 'Final Bill Total'}
                    </span>
                    <div className="text-[2rem] leading-none font-extrabold text-ink tabular-nums mt-0.5">
                      {formatCurrency(billSummary.grandTotal)}
                    </div>
                  </div>
                  {billSummary.hasProfitData && (
                    <span className={`px-2.5 py-1 rounded-full bg-emerald-500/14 text-emerald-700 dark:text-emerald-300 text-[10.5px] font-extrabold tabular-nums ${blurClass}`}>
                      {isHi ? 'मुनाफा' : 'Profit'} +{formatCurrency(billSummary.estimatedProfit)}
                    </span>
                  )}
                </div>

                {/* Live Dual-Color Split Bar */}
                <div className="space-y-1.5">
                  <div className="h-3 rounded-full overflow-hidden flex bg-rose-500/20">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-150"
                      style={{ width: `${paidPct}%` }}
                    />
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-pink-500 transition-all duration-150"
                      style={{ width: `${100 - paidPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-extrabold tabular-nums">
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {isHi ? 'अभी मिला:' : 'Paid:'} {formatCurrency(paidNowNum)}
                    </span>
                    <span className="text-rose-600 dark:text-rose-400">
                      {isHi ? 'उधारी:' : 'Udhari:'} {formatCurrency(udhariNum)}
                    </span>
                  </div>
                </div>

                {/* Tactile Slider */}
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, billSummary.grandTotal)}
                  step={billSummary.grandTotal >= 500 ? 10 : 1}
                  value={paidNowNum}
                  onChange={(e) => {
                    setPaidNowTouched(true);
                    setPaidNowInput(e.target.value);
                  }}
                  className="w-full accent-emerald-500 h-2 cursor-pointer"
                />

                {/* 1-Tap Split Preset Chips */}
                <div className="grid grid-cols-5 gap-1">
                  {[
                    { pct: 100, label: isHi ? 'पूरा पेड' : 'Full' },
                    { pct: 75, label: '75%' },
                    { pct: 50, label: isHi ? 'आधा' : '50%' },
                    { pct: 25, label: '25%' },
                    { pct: 0, label: isHi ? 'उधारी' : '₹0' }
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => setSplitPct(chip.pct)}
                      className={`py-1.5 rounded-full text-[10px] font-extrabold press-btn ${
                        paidPct === chip.pct
                          ? chip.pct === 0
                            ? 'lg-pill-rose text-white'
                            : chip.pct === 100
                            ? 'lg-pill-emerald text-white'
                            : 'lg-pill-amber text-white'
                          : 'lg-pill text-ink-secondary'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                {/* Exact "Getting Paid Now" Box */}
                <div>
                  <label className="block text-[10.5px] font-bold text-ink-muted mb-1">
                    {isHi ? 'अभी कितने रुपये मिल रहे हैं? (₹)' : 'How much are you getting paid now? (₹)'}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-extrabold text-emerald-600 pointer-events-none">₹</span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      max={billSummary.grandTotal}
                      inputMode="decimal"
                      value={paidNowInput}
                      onChange={(e) => {
                        setPaidNowTouched(true);
                        setPaidNowInput(e.target.value);
                      }}
                      className="w-full pl-8 pr-3 py-2.5 rounded-[18px] lg-input text-xl font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums"
                    />
                  </div>
                </div>

                {/* Payment Mode Chips (only when getting paid > 0) */}
                {paidNowNum > 0 && (
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'cash', label: isHi ? 'कैश' : 'Cash', icon: Banknote },
                      { id: 'upi', label: 'UPI', icon: Smartphone },
                      { id: 'bank', label: isHi ? 'बैंक' : 'Bank', icon: Landmark }
                    ].map((m) => {
                      const Icon = m.icon;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            triggerHaptic('selection');
                            setPaymentMode(m.id);
                          }}
                          className={`py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 border press-btn ${
                            paymentMode === m.id
                              ? 'bg-emerald-500/18 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                              : 'lg-input text-ink-secondary'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Crystal-Clear Account Udhari Preview */}
                {selectedCustomer ? (
                  <div className="rounded-[18px] p-3 lg-subtile space-y-1.5 text-[11.5px] tabular-nums">
                    <div className="flex justify-between text-ink-muted">
                      <span>{isHi ? 'पुरानी उधारी' : 'Previous Udhari'}</span>
                      <span className={`font-bold ${blurClass}`}>{formatCurrency(prevCustDue)}</span>
                    </div>
                    <div className="flex justify-between text-ink-muted">
                      <span>{isHi ? '+ यह बिल' : '+ This Bill'}</span>
                      <span className="font-bold text-ink">{formatCurrency(billSummary.grandTotal)}</span>
                    </div>
                    {paidNowNum > 0 && (
                      <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                        <span>{isHi ? `− अभी मिला (${paymentMode.toUpperCase()})` : `− Paid Now (${paymentMode.toUpperCase()})`}</span>
                        <span>−{formatCurrency(paidNowNum)}</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-1.5 border-t border-glass font-extrabold text-[13px]">
                      <span className="inline-flex items-center gap-1 text-ink">
                        <Wallet className="w-3.5 h-3.5 text-indigo-500" />
                        {isHi ? 'अब कुल उधारी' : 'New Total Udhari'}
                      </span>
                      <span className={`${newCustDue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'} ${blurClass}`}>
                        {formatCurrency(newCustDue)}
                      </span>
                    </div>
                  </div>
                ) : udhariNum > 0 ? (
                  <button
                    type="button"
                    onClick={() => setShowCustomerSwapSheet(true)}
                    className="w-full p-3 rounded-[16px] bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-extrabold flex items-center justify-between press-btn"
                  >
                    <span>{isHi ? `उधारी ${formatCurrency(udhariNum)} के लिए ग्राहक चुनें` : `Pick customer for ${formatCurrency(udhariNum)} Udhari`}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : null}

                {/* Back + Final Save CTA */}
                <div className="grid grid-cols-[auto_1fr] gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="w-12 h-12 rounded-[18px] lg-pill flex items-center justify-center text-ink press-btn"
                    aria-label="Back"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCompleteSale}
                    className={`h-12 rounded-[18px] text-white font-extrabold text-sm flex items-center justify-center gap-2 glass-sheen press-btn ${
                      udhariNum > 0 ? 'lg-pill-brand' : 'lg-pill-emerald'
                    }`}
                  >
                    <Check className="w-4.5 h-4.5 stroke-[2.6]" />
                    <span>{isHi ? 'बिल सेव करें & रसीद देखें' : 'Save Bill & View Receipt'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════ TAB 2: ITEMS & STOCK CATALOG ═══════════════ */}
      {subTab === 'catalog' && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="lg-surface rounded-[18px] p-2.5 text-center">
              <Boxes className="w-4 h-4 text-indigo-500 mx-auto mb-0.5" />
              <div className="text-base font-extrabold text-ink tabular-nums leading-tight">{catalogStats.total}</div>
              <div className="text-[9.5px] font-semibold text-ink-muted">{isHi ? 'कुल आइटम' : 'Items'}</div>
            </div>
            <div
              onClick={() => setCatalogFilter(catalogFilter === 'low' ? 'all' : 'low')}
              className="lg-surface rounded-[18px] p-2.5 text-center cursor-pointer press-card"
            >
              <AlertTriangle className={`w-4 h-4 mx-auto mb-0.5 ${catalogStats.lowCount > 0 ? 'text-rose-500' : 'text-emerald-500'}`} />
              <div className={`text-base font-extrabold tabular-nums leading-tight ${catalogStats.lowCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-ink'}`}>
                {catalogStats.lowCount}
              </div>
              <div className="text-[9.5px] font-semibold text-ink-muted">{isHi ? 'कम स्टॉक' : 'Low Stock'}</div>
            </div>
            <div className="lg-surface rounded-[18px] p-2.5 text-center">
              <Layers className="w-4 h-4 text-amber-500 mx-auto mb-0.5" />
              <div className={`text-[13px] font-extrabold text-ink tabular-nums leading-tight mt-0.5 ${blurClass}`}>
                {formatCurrency(catalogStats.stockValue)}
              </div>
              <div className="text-[9.5px] font-semibold text-ink-muted">{isHi ? 'स्टॉक वैल्यू' : 'Stock Val'}</div>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-amber-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder={isHi ? 'आइटम खोजें...' : 'Search catalog...'}
              className="w-full pl-10 pr-9 py-2.5 rounded-[18px] lg-input text-xs font-semibold"
            />
            {catalogSearch && (
              <button type="button" onClick={() => setCatalogSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: t.filterAll },
              { id: 'low', label: isHi ? `कम स्टॉक (${catalogStats.lowCount})` : `Low Stock (${catalogStats.lowCount})` },
              { id: 'bulk', label: isHi ? 'थोक रेट वाले' : 'Bulk Priced' }
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setCatalogFilter(f.id)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap press-btn ${
                  catalogFilter === f.id ? 'lg-pill-amber text-white' : 'lg-pill text-ink-secondary'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {catalog.length === 0 ? (
            <div className="lg-surface rounded-[26px] p-8 text-center space-y-3">
              <div className="w-14 h-14 rounded-[18px] lg-pill-amber text-white flex items-center justify-center mx-auto">
                <Package className="w-7 h-7" />
              </div>
              <div>
                <h4 className="font-bold text-ink text-base">{isHi ? 'अभी कोई आइटम सेव नहीं है' : 'No items yet'}</h4>
                <p className="text-xs text-ink-muted mt-1">
                  {isHi ? 'अपना सामान जोड़ें या पॉपुलर किराना/थोक लिस्ट लोड करें।' : 'Add your items or load our popular retail + bulk starter pack.'}
                </p>
              </div>
              <div className="flex gap-2 justify-center flex-wrap">
                <button
                  type="button"
                  onClick={() => setCatalogModal({ open: true, editing: null })}
                  className="px-4 py-2.5 rounded-full lg-pill-amber text-white text-xs font-bold inline-flex items-center gap-1.5 press-btn"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isHi ? 'नया आइटम' : 'Add Item'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLoadStarterCatalog?.(lang);
                    showToast({ message: isHi ? 'पॉपुलर आइटम्स लोड हो गए!' : 'Starter pack loaded!', type: 'success' });
                  }}
                  className="px-4 py-2.5 rounded-full lg-pill text-ink text-xs font-bold inline-flex items-center gap-1.5 press-btn"
                >
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>{isHi ? 'स्टार्टर पैक' : 'Load Starter Pack'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredCatalog.map((item) => {
                const isLow = item.trackStock && Number(item.lowStockAlert) > 0 && (Number(item.stockQty) || 0) <= Number(item.lowStockAlert);
                const stockPct = item.trackStock && Number(item.lowStockAlert) > 0
                  ? Math.min(100, Math.round(((Number(item.stockQty) || 0) / (Number(item.lowStockAlert) * 3)) * 100))
                  : 100;
                return (
                  <div key={item.id} className="lg-surface rounded-[22px] p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-11 h-11 rounded-[14px] ${getItemColorClass(item.color)} flex items-center justify-center text-xl shrink-0`}>
                          {item.emoji || '📦'}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-[13.5px] text-ink truncate">{item.name}</span>
                            {isLow && (
                              <span className="px-1.5 py-0.5 rounded-full bg-rose-500/16 text-rose-600 dark:text-rose-300 text-[9px] font-extrabold">
                                {isHi ? 'कम स्टॉक' : 'LOW'}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-ink-muted tabular-nums flex items-center gap-1.5 flex-wrap mt-0.5">
                            <span className="font-extrabold text-indigo-600 dark:text-sky-300">
                              ₹{formatQtyNumber(item.sellPrice)}/{getUnitLabel(item.priceUnit || item.unit, lang)}
                            </span>
                            {item.bulkPrice > 0 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-amber-500/14 text-amber-700 dark:text-amber-300 text-[9.5px] font-bold">
                                {isHi ? 'थोक' : 'Bulk'}: ₹{item.bulkPrice}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      {item.trackStock && (
                        <div className="text-right shrink-0">
                          <span className={`text-[13.5px] font-extrabold tabular-nums ${isLow ? 'text-rose-600 dark:text-rose-400' : 'text-ink'}`}>
                            {formatQtyNumber(item.stockQty)}
                          </span>
                          <span className="block text-[9.5px] font-bold text-ink-muted">
                            {getUnitLabel(item.unit, lang)}
                          </span>
                        </div>
                      )}
                    </div>
                    {item.trackStock && Number(item.lowStockAlert) > 0 && (
                      <div className="h-1.5 rounded-full bg-slate-500/14 dark:bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isLow ? 'bg-gradient-to-r from-rose-500 to-orange-500' : 'bg-gradient-to-r from-emerald-500 to-cyan-400'}`}
                          style={{ width: `${Math.max(4, stockPct)}%` }}
                        />
                      </div>
                    )}
                    <div className="grid grid-cols-4 gap-1.5 pt-1 border-t border-glass">
                      <button
                        type="button"
                        onClick={() => {
                          applyCatalogToDraft(item);
                          setSubTab('pos');
                          setStep(selectedCustomerId || custMode === 'walkin' ? 2 : 1);
                        }}
                        className="py-1.5 rounded-[12px] lg-pill-cyan text-white text-[10.5px] font-bold flex items-center justify-center gap-1 press-btn"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        <span>{isHi ? 'बेचें' : 'Sell'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRestockModal(item);
                          setRestockQty('500');
                        }}
                        className="py-1.5 rounded-[12px] bg-emerald-500/14 text-emerald-700 dark:text-emerald-300 text-[10.5px] font-bold flex items-center justify-center gap-1 press-btn"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{isHi ? 'स्टॉक' : 'Stock'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCatalogModal({ open: true, editing: item })}
                        className="py-1.5 rounded-[12px] lg-pill text-ink-secondary text-[10.5px] font-bold flex items-center justify-center gap-1 press-btn"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>{t.edit}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteItem(item)}
                        className="py-1.5 rounded-[12px] bg-rose-500/10 text-rose-500 text-[10.5px] font-bold flex items-center justify-center gap-1 press-btn"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ═══════════════ TAB 3: SALES BILLS ═══════════════ */}
      {subTab === 'bills' && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-violet-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={billsSearch}
              onChange={(e) => setBillsSearch(e.target.value)}
              placeholder={isHi ? 'बिल नं., ग्राहक या सामान सर्च...' : 'Search invoice #, customer or item...'}
              className="w-full pl-10 pr-9 py-2.5 rounded-[18px] lg-input text-xs font-semibold"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: t.filterAll },
              { id: 'bulk', label: isHi ? 'थोक (100kg+)' : 'Bulk (100kg+)' },
              { id: 'paid', label: isHi ? 'पेड' : 'Paid' },
              { id: 'partial', label: isHi ? 'आधा पेड' : 'Partial' },
              { id: 'credit', label: isHi ? 'उधार' : 'Credit' }
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setBillsFilter(f.id)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap press-btn ${
                  billsFilter === f.id ? 'lg-pill-violet text-white' : 'lg-pill text-ink-secondary'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredBills.length === 0 ? (
            <div className="lg-surface rounded-[26px] p-10 text-center space-y-2">
              <ReceiptText className="w-8 h-8 text-violet-500 mx-auto" />
              <p className="text-xs font-bold text-ink-muted">{isHi ? 'अभी कोई सेल बिल नहीं बना है।' : 'No sales bills yet.'}</p>
            </div>
          ) : (
            <div className="lg-surface rounded-[24px] overflow-hidden">
              {filteredBills.map((sale) => {
                const wLabel = formatWeightSummary(sale.totalWeightKg || 0, lang);
                return (
                  <button
                    key={sale.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setActiveSaleId(sale.id);
                    }}
                    className="lg-list-row w-full p-3.5 flex items-start justify-between gap-2.5 text-left press-card"
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <div className={`w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0 text-white ${sale.isBulk ? 'lg-pill-sunset' : 'lg-pill-cyan'}`}>
                        {sale.isBulk ? <Truck className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[13px] font-bold text-ink truncate">{sale.customerName}</span>
                          <span className="text-[9.5px] font-extrabold text-indigo-600 dark:text-sky-300 tabular-nums">{sale.invoiceNo}</span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap mt-0.5 text-[10px] text-ink-muted">
                          <span>{(sale.items || []).length} {isHi ? 'आइटम' : 'items'}</span>
                          {wLabel && (
                            <span className="px-1.5 py-0.5 rounded-full bg-amber-500/14 text-amber-700 dark:text-amber-300 font-bold tabular-nums">
                              {wLabel}
                            </span>
                          )}
                          <span>• {formatRelativeDate(sale.date)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className={`text-[14px] font-extrabold text-ink tabular-nums ${blurClass}`}>
                        {formatCurrency(sale.grandTotal)}
                      </span>
                      <span
                        className={`block text-[9px] font-extrabold uppercase mt-0.5 ${
                          sale.paymentStatus === 'paid'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : sale.paymentStatus === 'partial'
                            ? 'text-amber-600 dark:text-amber-300'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {sale.paymentStatus === 'paid'
                          ? isHi ? 'पेड' : 'Paid'
                          : sale.paymentStatus === 'partial'
                          ? `${isHi ? 'बाकी' : 'Due'} ${formatCurrency(sale.dueAmount)}`
                          : isHi ? 'उधार' : 'Credit'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Edit existing cart item */}
      <SaleItemEditorModal
        isOpen={Boolean(editingCartItem)}
        onClose={() => setEditingCartItem(null)}
        catalog={catalog}
        initialItem={editingCartItem}
        initialBulkMode={Boolean(editingCartItem?.isBulk)}
        onSaveItem={(updated) => setCart((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))}
        onSaveToCatalog={onAddCatalogItem}
      />

      {/* Catalog Add/Edit */}
      <CatalogItemModal
        isOpen={catalogModal.open}
        onClose={() => setCatalogModal({ open: false, editing: null })}
        editingItem={catalogModal.editing}
        onSave={(data, id) => {
          if (id) onUpdateCatalogItem?.(id, data);
          else onAddCatalogItem?.(data);
          showToast({ message: t.saved, type: 'success' });
        }}
      />

      {/* Restock Sheet */}
      <GlassSheet isOpen={Boolean(restockModal)} onClose={() => setRestockModal(null)} maxWidth="max-w-sm" zIndex={9996}>
        {restockModal && (
          <div className="p-5 pt-2 space-y-3">
            <div className="flex items-center justify-between border-b border-glass pb-2.5">
              <div>
                <h3 className="text-base font-extrabold text-ink">{isHi ? 'स्टॉक जोड़ें / घटाएं' : 'Adjust Stock'}</h3>
                <p className="text-[11px] text-ink-muted">
                  {restockModal.name} • {formatQtyNumber(restockModal.stockQty)} {getUnitLabel(restockModal.unit, lang)}
                </p>
              </div>
              <button type="button" onClick={() => setRestockModal(null)} className="w-8 h-8 rounded-full lg-pill flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="number"
              step="any"
              inputMode="decimal"
              value={restockQty}
              onChange={(e) => setRestockQty(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[18px] lg-input text-xl font-extrabold tabular-nums text-center"
            />
            <div className="flex flex-wrap gap-1.5 justify-center">
              {[50, 100, 250, 500, 1000, 2000].map((v) => (
                <button key={v} type="button" onClick={() => setRestockQty(String(v))} className={`px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums press-btn ${Number(restockQty) === v ? 'lg-pill-emerald text-white' : 'lg-pill text-ink-secondary'}`}>
                  +{v}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button type="button" onClick={() => { onAdjustItemStock?.(restockModal.id, -(Number(restockQty) || 0), isHi ? 'घटाया' : 'Removed'); setRestockModal(null); showToast({ message: t.saved, type: 'info' }); }} className="py-3 rounded-[16px] lg-pill-rose text-white text-xs font-bold press-btn">
                − {isHi ? 'घटाएं' : 'Remove'}
              </button>
              <button type="button" onClick={() => { onAdjustItemStock?.(restockModal.id, Number(restockQty) || 0, isHi ? 'नया माल आया' : 'Restocked'); setRestockModal(null); showToast({ message: t.saved, type: 'success' }); }} className="py-3 rounded-[16px] lg-pill-emerald text-white text-xs font-bold press-btn">
                + {isHi ? 'जोड़ें' : 'Add Stock'}
              </button>
            </div>
          </div>
        )}
      </GlassSheet>

      {/* Pick customer sheet from Step 3 (if user entered Udhari without customer) */}
      <GlassSheet isOpen={showCustomerSwapSheet} onClose={() => setShowCustomerSwapSheet(false)} maxWidth="max-w-md" zIndex={9996} height="h-[72dvh]" maxHeight="max-h-[72dvh]">
        <div className="flex flex-col flex-1 min-h-0 p-4 pt-1 space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-glass">
            <h3 className="font-extrabold text-sm text-ink">{isHi ? 'उधारी के लिए ग्राहक चुनें' : 'Pick Customer for Udhari'}</h3>
            <button type="button" onClick={() => setShowCustomerSwapSheet(false)} className="w-8 h-8 rounded-full lg-pill flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>
          <input
            type="text"
            placeholder={t.searchPlaceholder}
            value={swapSearch}
            onChange={(e) => setSwapSearch(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-[16px] lg-input text-xs font-semibold"
          />
          <div className="flex-1 overflow-y-auto no-scrollbar space-y-1.5">
            {swapFilteredCustomers.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedCustomerId(c.id);
                  setCustMode('existing');
                  setShowCustomerSwapSheet(false);
                }}
                className="w-full p-3 rounded-[18px] lg-surface flex items-center justify-between text-left press-card"
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-ink truncate">{c.name}</div>
                  <div className="text-[10px] text-ink-muted truncate">{c.village}</div>
                </div>
                <span className={`text-xs font-extrabold tabular-nums ${c.balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {formatCurrency(c.balance)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </GlassSheet>

      {/* Optional Fast Multi-Add Sheet (Smart List / Tap Grid / Rapid Rows) */}
      <FastMultiAddSheet
        isOpen={fastAddOpen}
        onClose={() => setFastAddOpen(false)}
        catalog={catalog}
        initialMode={fastAddInitialMode}
        bulkMode={bulkMode}
        onSaveToCatalog={onAddCatalogItem}
        onOpenAddCatalogItem={() => setCatalogModal({ open: true, editing: null })}
        onAddMultipleItems={(newItems) => {
          setCart((prev) => [...prev, ...newItems]);
          showToast({
            message: `${newItems.length} ${isHi ? 'आइटम बिल में जुड़े!' : 'items added to bill!'}`,
            type: 'success'
          });
        }}
      />

      {/* Redesigned Minimal Big-QR Sale Receipt Studio v3 */}
      <SaleReceiptSheet
        isOpen={Boolean(activeSale)}
        onClose={() => setActiveSaleId(null)}
        sale={activeSale}
        shop={shop}
        onUpdateShop={onUpdateShop}
        onCollectPayment={onRecordSalePayment}
        onDeleteSale={handleDeleteSaleWithUndo}
        onNewSale={() => {
          resetEntireBill();
          setSubTab('pos');
        }}
      />

      <GlassDialog
        isOpen={Boolean(pendingDeleteItem)}
        onClose={() => setPendingDeleteItem(null)}
        onConfirm={() => {
          const id = pendingDeleteItem?.id;
          setPendingDeleteItem(null);
          if (id) handleDeleteItemWithUndo(id);
        }}
        type="danger"
        title={isHi ? 'आइटम डिलीट करें?' : 'Delete item?'}
        message={pendingDeleteItem ? (isHi ? `"${pendingDeleteItem.name}" डिलीट करें?` : `Delete "${pendingDeleteItem.name}"?`) : ''}
        confirmText={t.yesDelete}
        cancelText={t.cancel}
      />
    </div>
  );
};
