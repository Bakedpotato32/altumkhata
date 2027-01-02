import { formatCurrency } from './whatsapp';

/**
 * Permanent AltumKhata watermark — always included on every receipt style.
 */
export const PERMANENT_WATERMARK = 'AltumKhata • Made by Karan with love';
export const PERMANENT_WATERMARK_EMOJI = 'AltumKhata • Made by Karan with love 💕';

/**
 * 8 Minimal, Boutique-Quality Receipt Types
 */
export const RECEIPT_STYLES = [
  {
    id: 'minimal',
    labelHi: 'प्योर व्हाइट',
    labelEn: 'Pure White',
    descHi: 'साफ़ बुटीक व्हाइट & बड़ा QR',
    descEn: 'Clean Stripe-style white',
    supportsAccent: true,
    swatch: '#ffffff'
  },
  {
    id: 'glass',
    labelHi: 'सॉफ्ट ग्लास',
    labelEn: 'Soft Glass',
    descHi: 'हल्का पेस्टल ग्लो & फ़्रॉस्टेड कार्ड',
    descEn: 'Airy frosted pastel glow',
    supportsAccent: true,
    swatch: 'linear-gradient(135deg,#dbeafe,#ede9fe,#fce7f3)'
  },
  {
    id: 'editorial',
    labelHi: 'वॉर्म आइवरी',
    labelEn: 'Warm Ivory',
    descHi: 'क्रीम पेपर & प्रीमियम सेरिफ़ लुक',
    descEn: 'Luxury warm cream paper',
    supportsAccent: true,
    swatch: '#fbf7ee'
  },
  {
    id: 'mint',
    labelHi: 'फ़्रेश मिंट',
    labelEn: 'Fresh Mint',
    descHi: 'साफ़ ग्रीन टिंट & शांत लुक',
    descEn: 'Calm botanical ledger',
    supportsAccent: false,
    swatch: 'linear-gradient(135deg,#ecfdf5,#d1fae5)'
  },
  {
    id: 'midnight',
    labelHi: 'मिडनाइट डार्क',
    labelEn: 'Midnight',
    descHi: 'स्लीक डार्क OLED & ब्राइट QR',
    descEn: 'Sleek obsidian dark card',
    supportsAccent: true,
    swatch: 'linear-gradient(135deg,#0f172a,#1e1b4b)'
  },
  {
    id: 'classic',
    labelHi: 'क्लासिक स्ट्राइप',
    labelEn: 'Accent Stripe',
    descHi: 'टॉप कलर पट्टी & फ़ॉर्मल बिल',
    descEn: 'Crisp top accent bar',
    supportsAccent: true,
    swatch: 'linear-gradient(180deg,#4f46e5 0%,#4f46e5 24%,#ffffff 24%)'
  },
  {
    id: 'thermal',
    labelHi: 'थर्मल पर्ची',
    labelEn: 'POS Slip',
    descHi: 'दुकान की कटिंग टेप पर्ची',
    descEn: 'Warm dashed paper tape',
    supportsAccent: false,
    swatch: '#fffdf4'
  },
  {
    id: 'mono',
    labelHi: 'इंक प्रिंट B&W',
    labelEn: 'Ink Print',
    descHi: 'शार्प ब्लैक & व्हाइट प्रिंट',
    descEn: 'Crisp B&W print ready',
    supportsAccent: false,
    swatch: 'linear-gradient(135deg,#ffffff 50%,#18181b 50%)'
  }
];

/**
 * 6 Rich Accent Palettes
 */
export const RECEIPT_ACCENTS = [
  {
    id: 'ocean',
    labelHi: 'ओशन',
    labelEn: 'Ocean',
    swatch: 'linear-gradient(135deg, #06b6d4 0%, #2563eb 55%, #4f46e5 100%)',
    primary: '#2563eb',
    primaryDark: '#1d4ed8',
    soft: 'rgba(37,99,235,0.10)',
    softBorder: 'rgba(37,99,235,0.28)',
    pageStops: ['#e0f2fe', '#e0e7ff', '#f3e8ff'],
    darkAccent: '#38bdf8'
  },
  {
    id: 'emerald',
    labelHi: 'एमरल्ड',
    labelEn: 'Emerald',
    swatch: 'linear-gradient(135deg, #10b981 0%, #059669 55%, #0d9488 100%)',
    primary: '#059669',
    primaryDark: '#047857',
    soft: 'rgba(5,150,105,0.10)',
    softBorder: 'rgba(5,150,105,0.28)',
    pageStops: ['#d1fae5', '#ccfbf1', '#e0f2fe'],
    darkAccent: '#34d399'
  },
  {
    id: 'sunset',
    labelHi: 'सनसेट',
    labelEn: 'Sunset',
    swatch: 'linear-gradient(135deg, #f97316 0%, #f43f5e 55%, #c026d3 100%)',
    primary: '#ea580c',
    primaryDark: '#c2410c',
    soft: 'rgba(234,88,12,0.10)',
    softBorder: 'rgba(234,88,12,0.28)',
    pageStops: ['#ffedd5', '#ffe4e6', '#fae8ff'],
    darkAccent: '#fb923c'
  },
  {
    id: 'violet',
    labelHi: 'वॉयलेट',
    labelEn: 'Violet',
    swatch: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 55%, #c026d3 100%)',
    primary: '#7c3aed',
    primaryDark: '#6d28d9',
    soft: 'rgba(124,58,237,0.10)',
    softBorder: 'rgba(124,58,237,0.28)',
    pageStops: ['#ede9fe', '#fae8ff', '#e0e7ff'],
    darkAccent: '#c084fc'
  },
  {
    id: 'rose',
    labelHi: 'रोज़',
    labelEn: 'Rose',
    swatch: 'linear-gradient(135deg, #fb7185 0%, #e11d48 55%, #be123c 100%)',
    primary: '#e11d48',
    primaryDark: '#be123c',
    soft: 'rgba(225,29,72,0.10)',
    softBorder: 'rgba(225,29,72,0.28)',
    pageStops: ['#ffe4e6', '#fce7f3', '#fff1f2'],
    darkAccent: '#fb7185'
  },
  {
    id: 'slate',
    labelHi: 'ग्रेफाइट',
    labelEn: 'Slate',
    swatch: 'linear-gradient(135deg, #334155 0%, #0f172a 100%)',
    primary: '#0f172a',
    primaryDark: '#020617',
    soft: 'rgba(15,23,42,0.08)',
    softBorder: 'rgba(15,23,42,0.22)',
    pageStops: ['#e2e8f0', '#f1f5f9', '#e2e8f0'],
    darkAccent: '#cbd5e1'
  }
];

export const BADGE_PRESETS = {
  hi: ['', 'कैश मेमो', 'टैक्स इनवॉइस', 'एस्टीमेट बिल', 'खाता पर्ची', 'थोक बिल'],
  en: ['', 'CASH MEMO', 'TAX INVOICE', 'ESTIMATE', 'STATEMENT', 'WHOLESALE']
};

export const STAMP_OPTIONS = [
  { id: 'none', labelHi: 'कोई नहीं', labelEn: 'None' },
  { id: 'auto', labelHi: 'ऑटो', labelEn: 'Auto' },
  { id: 'paid', labelHi: 'PAID', labelEn: 'PAID' },
  { id: 'due', labelHi: 'DUE', labelEn: 'DUE' },
  { id: 'original', labelHi: 'ORIGINAL', labelEn: 'ORIGINAL' },
  { id: 'verified', labelHi: 'VERIFIED', labelEn: 'VERIFIED' }
];

export const QR_SIZES = [
  { id: 'compact', labelHi: 'छोटा', labelEn: 'Compact', previewPx: 148, canvasPx: 230 },
  { id: 'large', labelHi: 'बड़ा', labelEn: 'Large', previewPx: 212, canvasPx: 336 },
  { id: 'xl', labelHi: 'बहुत बड़ा', labelEn: 'XL Poster', previewPx: 248, canvasPx: 420 }
];

export const QR_FRAMES = [
  { id: 'clean', labelHi: 'क्लीन', labelEn: 'Clean' },
  { id: 'halo', labelHi: 'सॉफ्ट कार्ड', labelEn: 'Soft Card' },
  { id: 'corners', labelHi: 'स्कैन कॉर्नर', labelEn: 'Scan Corners' }
];

export const FONT_VIBES = [
  { id: 'sans', labelHi: 'मॉडर्न', labelEn: 'Modern' },
  { id: 'serif', labelHi: 'क्लासिक', labelEn: 'Serif' },
  { id: 'mono', labelHi: 'स्लिप', labelEn: 'Mono' }
];

export const FOOTER_PRESETS = {
  hi: [
    'थैंक यू, फिर आना!',
    'टाइम पर पेमेंट कर देना जी',
    'सामान वापस नहीं होगा',
    'कोई भी डाउट हो तो कॉल करें'
  ],
  en: [
    'Thank you, visit again!',
    'Kindly pay on time',
    'No returns after 3 days',
    'Call us for any query'
  ]
};

export const QR_CAPTION_PRESETS = {
  hi: [
    'स्कैन करके Pay करें',
    'GPay / PhonePe से तुरंत पे करें',
    'कृपया QR स्कैन कर हिसाब क्लियर करें'
  ],
  en: [
    'Scan & Pay',
    'Instant UPI Payment',
    'Scan to clear balance easily'
  ]
};

export const DEFAULT_RECEIPT_PREFS = {
  mode: 'full', // 'full' | 'latest'
  periodLimit: 10, // 5 | 10 | 20 | 0 (all)
  density: 'comfortable', // 'comfortable' | 'compact'
  accent: 'ocean', // ocean | emerald | sunset | violet | rose | slate
  langOverride: 'auto', // 'auto' | 'hi' | 'en'
  headerAlign: 'split', // 'split' | 'centered'
  fontVibe: 'sans', // 'sans' | 'serif' | 'mono'
  corners: 'rounded', // 'rounded' | 'sharp'
  currencyStyle: 'symbol', // 'symbol' (₹) | 'rs' (Rs.)
  badgeText: '', // optional custom badge e.g. 'CASH MEMO'
  stamp: 'none', // 'none' | 'auto' | 'paid' | 'due' | 'original' | 'verified'
  qrSize: 'large', // 'compact' | 'large' | 'xl'
  qrFrame: 'corners', // 'clean' | 'halo' | 'corners'
  qrCaption: '',
  showCustomerPhoto: true,
  showShopLogo: true,
  showShopInfo: true,
  showMathBar: true,
  showRunningBal: true,
  showItems: true,
  showNotes: true,
  showPaymentMode: true,
  showEarlierSummary: true,
  showLegend: false,
  showQr: true,
  showUpiId: true,
  showAppsLine: true,
  showDueDate: true,
  showCreditBar: false,
  showReceiptNo: true,
  showTime: false,
  showSignature: false,
  showWeightSummary: true,
  showDiscountBreakdown: true
};

export const mergeReceiptPrefs = (saved = {}) => ({
  ...DEFAULT_RECEIPT_PREFS,
  ...(saved && typeof saved === 'object' ? saved : {})
});

export const formatReceiptMoney = (amount, currencyStyle = 'symbol') => {
  const num = Number(amount) || 0;
  if (currencyStyle === 'rs') {
    return `Rs. ${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(num)}`;
  }
  return formatCurrency(num);
};

export const getFontFamilyForVibe = (fontVibe = 'sans', isThermal = false) => {
  if (isThermal || fontVibe === 'mono') {
    return "ui-monospace, 'SFMono-Regular', Menlo, Monaco, Consolas, 'Noto Sans Devanagari', monospace";
  }
  if (fontVibe === 'serif') {
    return "Georgia, 'Times New Roman', 'Noto Sans Devanagari', serif";
  }
  return "'Plus Jakarta Sans', 'Noto Sans Devanagari', -apple-system, BlinkMacSystemFont, sans-serif";
};

export const getQrSizeSpec = (qrSizeId = 'large') =>
  QR_SIZES.find((s) => s.id === qrSizeId) || QR_SIZES[1];

export const resolveReceiptTheme = (styleId = 'minimal', accentId = 'ocean', prefs = {}) => {
  const accent = RECEIPT_ACCENTS.find((a) => a.id === accentId) || RECEIPT_ACCENTS[0];
  const isMono = styleId === 'mono';
  const isThermal = styleId === 'thermal';
  const isGlass = styleId === 'glass';
  const isEditorial = styleId === 'editorial';
  const isMint = styleId === 'mint';
  const isMidnight = styleId === 'midnight';
  const isClassic = styleId === 'classic';
  const isMinimal = !isMono && !isThermal && !isGlass && !isEditorial && !isMint && !isMidnight && !isClassic;

  const fontFamily = getFontFamilyForVibe(
    isEditorial && (!prefs.fontVibe || prefs.fontVibe === 'sans') ? 'serif' : prefs.fontVibe || 'sans',
    isThermal
  );

  if (isMidnight) {
    return {
      id: 'midnight',
      isDark: true,
      isMono: false,
      isThermal: false,
      isGlass: false,
      isClassic: false,
      isEditorial: false,
      isMint: false,
      isMinimal: false,
      photoGrayscale: false,
      fontFamily,
      outerBg: 'linear-gradient(155deg, #020617 0%, #0f172a 60%, #1e1b4b 100%)',
      pageStops: ['#020617', '#0f172a', '#1e1b4b'],
      cardBg: '#0f172a',
      cardBorder: 'rgba(255,255,255,0.14)',
      cardBorderWidth: 1.4,
      ink: '#f8fafc',
      muted: '#94a3b8',
      hairline: 'rgba(255,255,255,0.12)',
      accent: accent.darkAccent,
      accentSoft: 'rgba(255,255,255,0.08)',
      dueColor: '#fb7185',
      paidColor: '#34d399',
      topBar: `linear-gradient(90deg, ${accent.darkAccent}, #a78bfa)`,
      qrHaloBg: 'rgba(255,255,255,0.08)',
      watermarkColor: '#64748b'
    };
  }

  if (isMono) {
    return {
      id: 'mono',
      isDark: false,
      isMono: true,
      isThermal: false,
      isGlass: false,
      isClassic: false,
      isEditorial: false,
      isMint: false,
      isMinimal: false,
      photoGrayscale: true,
      fontFamily,
      outerBg: '#f4f4f5',
      pageStops: ['#f4f4f5', '#f4f4f5'],
      cardBg: '#ffffff',
      cardBorder: '#09090b',
      cardBorderWidth: 2,
      ink: '#09090b',
      muted: '#52525b',
      hairline: 'rgba(9,9,11,0.16)',
      accent: '#09090b',
      accentSoft: '#f4f4f5',
      dueColor: '#09090b',
      paidColor: '#09090b',
      topBar: null,
      qrHaloBg: '#f4f4f5',
      watermarkColor: '#52525b'
    };
  }

  if (isThermal) {
    return {
      id: 'thermal',
      isDark: false,
      isMono: false,
      isThermal: true,
      isGlass: false,
      isClassic: false,
      isEditorial: false,
      isMint: false,
      isMinimal: false,
      photoGrayscale: true,
      fontFamily,
      outerBg: '#efeadd',
      pageStops: ['#f7f1de', '#efeadd'],
      cardBg: '#fffdf4',
      cardBorder: '#a8a29e',
      cardBorderWidth: 1.2,
      ink: '#1c1917',
      muted: '#78716c',
      hairline: 'rgba(120,113,108,0.36)',
      accent: '#1c1917',
      accentSoft: '#f5f0db',
      dueColor: '#1c1917',
      paidColor: '#365314',
      topBar: null,
      qrHaloBg: '#f5f0db',
      watermarkColor: '#78716c'
    };
  }

  if (isEditorial) {
    return {
      id: 'editorial',
      isDark: false,
      isMono: false,
      isThermal: false,
      isGlass: false,
      isClassic: false,
      isEditorial: true,
      isMint: false,
      isMinimal: false,
      photoGrayscale: false,
      fontFamily,
      outerBg: 'linear-gradient(155deg, #f3ece0 0%, #eae0cf 100%)',
      pageStops: ['#f3ece0', '#eae0cf'],
      cardBg: '#fcf9f2',
      cardBorder: '#d6c7ae',
      cardBorderWidth: 1.4,
      ink: '#292218',
      muted: '#786852',
      hairline: 'rgba(120,104,82,0.22)',
      accent: '#9a6b2f',
      accentSoft: 'rgba(154,107,47,0.10)',
      dueColor: '#9f1239',
      paidColor: '#166534',
      topBar: 'linear-gradient(90deg, #b48341, #d6b274, #b48341)',
      qrHaloBg: '#f5efe2',
      watermarkColor: '#8c7b65'
    };
  }

  if (isMint) {
    return {
      id: 'mint',
      isDark: false,
      isMono: false,
      isThermal: false,
      isGlass: false,
      isClassic: false,
      isEditorial: false,
      isMint: true,
      isMinimal: false,
      photoGrayscale: false,
      fontFamily,
      outerBg: 'linear-gradient(155deg, #d1fae5 0%, #ecfdf5 55%, #e0f2fe 100%)',
      pageStops: ['#d1fae5', '#ecfdf5', '#e0f2fe'],
      cardBg: '#fbfffd',
      cardBorder: 'rgba(16,185,129,0.28)',
      cardBorderWidth: 1.4,
      ink: '#062c22',
      muted: '#4d776a',
      hairline: 'rgba(6,78,59,0.12)',
      accent: '#059669',
      accentSoft: 'rgba(16,185,129,0.10)',
      dueColor: '#be123c',
      paidColor: '#047857',
      topBar: 'linear-gradient(90deg, #10b981, #0d9488)',
      qrHaloBg: '#ecfdf5',
      watermarkColor: '#5c8577'
    };
  }

  if (isGlass) {
    return {
      id: 'glass',
      isDark: false,
      isMono: false,
      isThermal: false,
      isGlass: true,
      isClassic: false,
      isEditorial: false,
      isMint: false,
      isMinimal: false,
      photoGrayscale: false,
      fontFamily,
      outerBg: `linear-gradient(155deg, ${accent.pageStops.join(', ')})`,
      pageStops: accent.pageStops,
      cardBg: 'rgba(255,255,255,0.88)',
      cardBorder: 'rgba(255,255,255,0.96)',
      cardBorderWidth: 1.6,
      ink: '#0f172a',
      muted: '#64748b',
      hairline: 'rgba(15,23,42,0.09)',
      accent: accent.primary,
      accentSoft: accent.soft,
      dueColor: '#e11d48',
      paidColor: '#059669',
      topBar: null,
      qrHaloBg: accent.soft,
      watermarkColor: '#64748b'
    };
  }

  if (isClassic) {
    return {
      id: 'classic',
      isDark: false,
      isMono: false,
      isThermal: false,
      isGlass: false,
      isClassic: true,
      isEditorial: false,
      isMint: false,
      isMinimal: false,
      photoGrayscale: false,
      fontFamily,
      outerBg: '#eef2f6',
      pageStops: ['#eef2f6', '#e2e8f0'],
      cardBg: '#ffffff',
      cardBorder: 'rgba(15,23,42,0.10)',
      cardBorderWidth: 1.2,
      ink: '#0f172a',
      muted: '#64748b',
      hairline: 'rgba(15,23,42,0.10)',
      accent: accent.primary,
      accentSoft: accent.soft,
      dueColor: '#e11d48',
      paidColor: '#059669',
      topBar: `linear-gradient(90deg, ${accent.primaryDark}, ${accent.primary})`,
      qrHaloBg: accent.soft,
      watermarkColor: '#64748b'
    };
  }

  // Default: Pure Minimal White
  return {
    id: 'minimal',
    isDark: false,
    isMono: false,
    isThermal: false,
    isGlass: false,
    isClassic: false,
    isEditorial: false,
    isMint: false,
    isMinimal: true,
    photoGrayscale: false,
    fontFamily,
    outerBg: '#f1f5f9',
    pageStops: ['#f1f5f9', '#f1f5f9'],
    cardBg: '#ffffff',
    cardBorder: 'rgba(15,23,42,0.08)',
    cardBorderWidth: 1.2,
    ink: '#0f172a',
    muted: '#64748b',
    hairline: 'rgba(15,23,42,0.09)',
    accent: accent.primary,
    accentSoft: accent.soft,
    dueColor: '#e11d48',
    paidColor: '#059669',
    topBar: null,
    qrHaloBg: '#f8fafc',
    watermarkColor: '#94a3b8'
  };
};

const shortHash = (input) => {
  const s = String(input || 'AK');
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).toUpperCase().slice(0, 4).padStart(4, '0');
};

const formatLocalDateShort = (value, rLang) => {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(rLang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const formatLocalTimeShort = (value, rLang) => {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(rLang === 'hi' ? 'hi-IN' : 'en-IN', {
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatEntryDate = (value, rLang) => {
  const d = value ? new Date(value) : null;
  if (!d || Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(rLang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short'
  });
};

const parseYmdLocal = (ymd) => {
  const m = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
};

export const resolveStampText = (stamp = 'none', isDue = false) => {
  if (!stamp || stamp === 'none') return '';
  if (stamp === 'auto') return isDue ? 'DUE' : 'PAID';
  return stamp.toUpperCase();
};

export const buildReceiptLabels = (rLang, isSupplier = false) => {
  if (rLang === 'hi') {
    return {
      billBadge: isSupplier ? 'सप्लायर पर्ची' : 'खाता पर्ची',
      latestBadge: 'ताज़ा एंट्री स्लिप',
      customerLabel: isSupplier ? 'सप्लायर' : 'कस्टमर',
      statusDue: isSupplier ? 'देना बाकी' : 'बाकी है',
      statusClear: 'हिसाब क्लियर',
      statusAdvance: 'एडवांस जमा',
      heroDueTitle: isSupplier ? 'आपको कुल देना है' : 'बाकी देना है',
      heroClearTitle: 'पूरा हिसाब क्लियर!',
      heroAdvanceTitle: 'एडवांस जमा है',
      heroDueSub: 'कृपया सुविधा अनुसार पेमेंट करें',
      heroClearSub: 'कोई बाकी नहीं • धन्यवाद!',
      heroAdvanceSub: 'अगले सामान में एडजस्ट हो जाएगा',
      summaryGave: isSupplier ? 'माल लिया' : 'कुल उधार',
      summaryPaid: isSupplier ? 'पेमेंट दिया' : 'कुल जमा',
      summaryDue: isSupplier ? 'देना बाकी' : 'बाकी',
      summaryClear: 'क्लियर',
      summaryAdv: 'एडवांस',
      entriesTitle: 'लेन-देन',
      prevBalLabel: 'पुराना बाकी',
      newBalLabel: 'अब कुल बाकी',
      earlierLabel: (count) => `पुरानी ${count} एंट्री का बैलेंस`,
      openingLabel: 'शुरुआती बैलेंस',
      noEntries: 'अभी कोई एंट्री नहीं है।',
      overdueLabel: (d) => (d === 0 ? 'आज देय' : `${d} दिन लेट`),
      limitLabel: 'लिमिट',
      scanToPay: 'स्कैन करके Pay करें',
      upiApps: 'GPay • PhonePe • Paytm • BHIM',
      allClearedStamp: 'पूरा भुगतान प्राप्त',
      allClearedSub: 'धन्यवाद!',
      signatureLabel: 'दुकानदार हस्ताक्षर',
      defaultFooter: 'थैंक यू, फिर आना!'
    };
  }

  return {
    billBadge: isSupplier ? 'Supplier Statement' : 'Statement',
    latestBadge: 'Entry Slip',
    customerLabel: isSupplier ? 'Supplier' : 'Customer',
    statusDue: isSupplier ? 'TO PAY' : 'DUE',
    statusClear: 'PAID',
    statusAdvance: 'ADVANCE',
    heroDueTitle: isSupplier ? 'Total Payable' : 'Balance Due',
    heroClearTitle: 'Paid in Full',
    heroAdvanceTitle: 'Advance Credit',
    heroDueSub: 'Pay conveniently via UPI',
    heroClearSub: 'Zero balance • Thank you!',
    heroAdvanceSub: 'Adjusts against next bill',
    summaryGave: isSupplier ? 'Billed' : 'Credit',
    summaryPaid: 'Paid',
    summaryDue: isSupplier ? 'To Pay' : 'Balance',
    summaryClear: 'Cleared',
    summaryAdv: 'Advance',
    entriesTitle: 'Activity',
    prevBalLabel: 'Previous Balance',
    newBalLabel: 'New Balance',
    earlierLabel: (count) => `Earlier (${count} entries)`,
    openingLabel: 'Opening Balance',
    noEntries: 'No transactions yet.',
    overdueLabel: (d) => (d === 0 ? 'Due today' : `${d}d overdue`),
    limitLabel: 'Limit',
    scanToPay: 'Scan & Pay',
    upiApps: 'GPay • PhonePe • Paytm • BHIM',
    allClearedStamp: 'Paid in Full',
    allClearedSub: 'Thank you!',
    signatureLabel: 'Authorized Signature',
    defaultFooter: 'Thank you, visit again!'
  };
};

export const buildReceiptModel = ({
  customer,
  shop = {},
  transactions = [],
  prefs = DEFAULT_RECEIPT_PREFS,
  customNote = '',
  customFooter = '',
  appLang = 'hi'
}) => {
  if (!customer) return null;

  const p = mergeReceiptPrefs(prefs);
  const rLang = p.langOverride === 'hi' || p.langOverride === 'en' ? p.langOverride : appLang === 'en' ? 'en' : 'hi';
  const isSupplier = customer.accountType === 'supplier';
  const labels = buildReceiptLabels(rLang, isSupplier);

  const opening = Number(customer.openingBalance) || 0;
  const chronological = transactions
    .filter((tx) => tx.customerId === customer.id)
    .sort((a, b) => (new Date(a.date).getTime() || 0) - (new Date(b.date).getTime() || 0));

  let running = opening;
  let txGiven = 0;
  let txPaid = 0;

  const withBal = chronological.map((tx) => {
    const amt = Math.abs(Number(tx.amount) || 0);
    if (tx.type === 'diya') {
      running += amt;
      txGiven += amt;
    } else {
      running -= amt;
      txPaid += amt;
    }
    return {
      ...tx,
      amount: amt,
      runningBalance: running,
      dateShort: formatEntryDate(tx.date, rLang)
    };
  });

  const given = txGiven + (opening > 0 ? opening : 0);
  const paid = txPaid + (opening < 0 ? Math.abs(opening) : 0);
  const due = given - paid;
  const isCleared = due === 0;
  const isAdvance = due < 0;

  const newestFirst = [...withBal].reverse();
  const limit = Number(p.periodLimit) || 0;
  const isLatestMode = p.mode === 'latest' && withBal.length > 0;

  const visibleTxs = isLatestMode
    ? [withBal[withBal.length - 1]]
    : limit > 0
    ? newestFirst.slice(0, limit)
    : newestFirst;

  let earlierSummary = null;
  if (!isLatestMode) {
    const hiddenCount = Math.max(0, withBal.length - visibleTxs.length);
    if (hiddenCount > 0) {
      const oldestShown = visibleTxs[visibleTxs.length - 1];
      const delta = oldestShown.type === 'diya' ? oldestShown.amount : -oldestShown.amount;
      earlierSummary = {
        label: labels.earlierLabel(hiddenCount),
        balance: oldestShown.runningBalance - delta,
        hiddenCount
      };
    } else if (opening !== 0) {
      earlierSummary = {
        label: labels.openingLabel,
        balance: opening,
        hiddenCount: 0
      };
    }
  }

  let latestSlip = null;
  if (isLatestMode) {
    const latestTx = withBal[withBal.length - 1];
    const delta = latestTx.type === 'diya' ? latestTx.amount : -latestTx.amount;
    latestSlip = {
      prevBalance: latestTx.runningBalance - delta,
      tx: latestTx,
      nextBalance: latestTx.runningBalance
    };
  }

  const creditLimit = Number(customer.creditLimit) || 0;
  const usedPct = creditLimit > 0 ? Math.min(100, Math.round((Math.max(0, due) / creditLimit) * 100)) : 0;
  const isOverLimit = due > 0 && creditLimit > 0 && due > creditLimit;

  let isOverdue = false;
  let daysLate = 0;
  let promiseDateLabel = '';
  if (customer.promiseDate && due > 0) {
    const pd = parseYmdLocal(customer.promiseDate);
    if (pd) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      promiseDateLabel = formatEntryDate(pd, rLang);
      if (pd <= today) {
        isOverdue = true;
        daysLate = Math.floor((today - pd) / 86400000);
      }
    }
  }

  const now = new Date();
  const stamp = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const lastRef = withBal.length > 0 ? withBal[withBal.length - 1].id : customer.id;
  const receiptNo = `AK-${stamp}-${shortHash(`${customer.id}_${lastRef}_${Math.round(due)}`)}`;

  const hasUpi = Boolean(shop?.upiId && shop.upiId.trim());
  const footerText = (customFooter || '').trim() || (shop?.billFooter || '').trim() || labels.defaultFooter;
  const fmt = (v) => formatReceiptMoney(v, p.currencyStyle);
  const formattedDueAbs = fmt(Math.abs(due));
  const formattedDueSigned = isAdvance ? `+${formattedDueAbs}` : isCleared ? fmt(0) : formattedDueAbs;

  return {
    rLang,
    isHi: rLang === 'hi',
    isSupplier,
    prefs: p,
    labels,
    receiptNo,
    dateFull: formatLocalDateShort(now, rLang),
    timeShort: formatLocalTimeShort(now, rLang),
    shop: {
      shopName: (shop?.shopName || '').trim() || (rLang === 'hi' ? 'मेरी दुकान' : 'My Store'),
      ownerName: (shop?.ownerName || '').trim(),
      phone: (shop?.phone || '').trim(),
      address: (shop?.address || '').trim(),
      upiId: (shop?.upiId || '').trim(),
      logo: shop?.logo || null
    },
    customer: {
      id: customer.id,
      name: (customer.name || '').trim() || (rLang === 'hi' ? 'कस्टमर' : 'Customer'),
      nickname: (customer.nickname || '').trim(),
      village: (customer.village || '').trim(),
      phone: (customer.phone || '').trim(),
      photo: customer.photo || null
    },
    totals: {
      opening,
      given,
      paid,
      due,
      totalCount: withBal.length,
      isCleared,
      isAdvance,
      statusText: isAdvance ? labels.statusAdvance : isCleared ? labels.statusClear : labels.statusDue,
      heroTitle: isAdvance ? labels.heroAdvanceTitle : isCleared ? labels.heroClearTitle : labels.heroDueTitle,
      heroSub: isAdvance ? labels.heroAdvanceSub : isCleared ? labels.heroClearSub : labels.heroDueSub,
      formattedDueAbs,
      formattedDueSigned
    },
    credit: {
      limit: creditLimit,
      usedPct,
      isOverLimit,
      promiseDateLabel,
      isOverdue,
      daysLate
    },
    visibleTxs,
    earlierSummary,
    latestSlip,
    isLatestMode,
    hasUpi,
    customNote: (customNote || '').trim(),
    footerText,
    stampText: resolveStampText(p.stamp, due > 0),
    qrCaptionText: (p.qrCaption || '').trim() || labels.scanToPay,
    watermark: PERMANENT_WATERMARK,
    watermarkEmoji: PERMANENT_WATERMARK_EMOJI
  };
};
