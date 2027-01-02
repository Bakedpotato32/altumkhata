import { formatCurrency } from './whatsapp';

/**
 * Permanent AltumKhata watermark — always included on every receipt style.
 */
export const PERMANENT_WATERMARK = 'AltumKhata • Made by Karan with love';
export const PERMANENT_WATERMARK_EMOJI = 'AltumKhata • Made by Karan with love 💕';

export const RECEIPT_STYLES = [
  {
    id: 'glass',
    labelHi: 'लिक्विड ग्लास',
    labelEn: 'Liquid Glass',
    descHi: 'चमकता ग्लास + आसान नंबर पिल्स',
    descEn: 'Frosted aurora glass & crisp pills',
    supportsAccent: true
  },
  {
    id: 'mono',
    labelHi: 'मोनोक्रोम',
    labelEn: 'Monochrome',
    descHi: 'साफ़ ब्लैक & व्हाइट प्रिंट लुक',
    descEn: 'Crisp B&W minimal print look',
    supportsAccent: false
  },
  {
    id: 'classic',
    labelHi: 'क्लासिक बिल',
    labelEn: 'Classic Invoice',
    descHi: 'फ़ॉर्मल बिज़नेस बिल और टेबल',
    descEn: 'Clean formal business invoice',
    supportsAccent: true
  },
  {
    id: 'thermal',
    labelHi: 'थर्मल पर्ची',
    labelEn: 'Thermal Slip',
    descHi: 'दुकान की कटिंग प्रिंट पर्ची',
    descEn: 'Compact POS receipt tape',
    supportsAccent: false
  },
  {
    id: 'royal',
    labelHi: 'रॉयल इंडिगो',
    labelEn: 'Royal Indigo',
    descHi: 'डार्क प्रीमियम हेडर और बोल्ड टोटल',
    descEn: 'Premium dark header & bold total',
    supportsAccent: true
  }
];

export const RECEIPT_ACCENTS = [
  {
    id: 'ocean',
    labelHi: 'ओशन ब्लू',
    labelEn: 'Ocean',
    swatch: 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 52%, #6366f1 100%)',
    primary: '#2563eb',
    primaryDark: '#1d4ed8',
    primaryEnd: '#6366f1',
    headerStops: ['#1d4ed8', '#4338ca', '#7c3aed'],
    pageStops: ['#dbeafe', '#e0e7ff', '#f3e8ff', '#d1fae5'],
    blobs: [
      'rgba(14,165,233,0.42)',
      'rgba(99,102,241,0.38)',
      'rgba(236,72,153,0.22)',
      'rgba(16,185,129,0.26)'
    ],
    soft: 'rgba(37,99,235,0.12)',
    softBorder: 'rgba(37,99,235,0.28)',
    textOnSoft: '#1d4ed8',
    royalHeaderStops: ['#0f172a', '#1e1b4b', '#4338ca'],
    royalAccent: '#fbbf24'
  },
  {
    id: 'emerald',
    labelHi: 'एमरल्ड',
    labelEn: 'Emerald',
    swatch: 'linear-gradient(135deg, #10b981 0%, #059669 52%, #0d9488 100%)',
    primary: '#059669',
    primaryDark: '#047857',
    primaryEnd: '#0d9488',
    headerStops: ['#047857', '#0d9488', '#0284c7'],
    pageStops: ['#d1fae5', '#ccfbf1', '#e0f2fe', '#fef9c3'],
    blobs: [
      'rgba(16,185,129,0.38)',
      'rgba(20,184,166,0.34)',
      'rgba(14,165,233,0.24)',
      'rgba(250,204,21,0.18)'
    ],
    soft: 'rgba(5,150,105,0.12)',
    softBorder: 'rgba(5,150,105,0.28)',
    textOnSoft: '#047857',
    royalHeaderStops: ['#022c22', '#064e3b', '#0f766e'],
    royalAccent: '#fde047'
  },
  {
    id: 'sunset',
    labelHi: 'सनसेट',
    labelEn: 'Sunset',
    swatch: 'linear-gradient(135deg, #f43f5e 0%, #e11d48 52%, #ea580c 100%)',
    primary: '#e11d48',
    primaryDark: '#be123c',
    primaryEnd: '#ea580c',
    headerStops: ['#be123c', '#e11d48', '#ea580c'],
    pageStops: ['#ffe4e6', '#ffedd5', '#fce7f3', '#fef3c7'],
    blobs: [
      'rgba(244,63,94,0.34)',
      'rgba(249,115,22,0.28)',
      'rgba(236,72,153,0.24)',
      'rgba(251,191,36,0.22)'
    ],
    soft: 'rgba(225,29,72,0.11)',
    softBorder: 'rgba(225,29,72,0.26)',
    textOnSoft: '#be123c',
    royalHeaderStops: ['#1c1917', '#4c0519', '#9a3412'],
    royalAccent: '#fcd34d'
  },
  {
    id: 'violet',
    labelHi: 'वॉयलेट',
    labelEn: 'Violet',
    swatch: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 52%, #c026d3 100%)',
    primary: '#7c3aed',
    primaryDark: '#6d28d9',
    primaryEnd: '#c026d3',
    headerStops: ['#5b21b6', '#7c3aed', '#c026d3'],
    pageStops: ['#ede9fe', '#fae8ff', '#e0e7ff', '#dbeafe'],
    blobs: [
      'rgba(139,92,246,0.36)',
      'rgba(192,38,211,0.26)',
      'rgba(99,102,241,0.28)',
      'rgba(56,189,248,0.20)'
    ],
    soft: 'rgba(124,58,237,0.12)',
    softBorder: 'rgba(124,58,237,0.28)',
    textOnSoft: '#6d28d9',
    royalHeaderStops: ['#0f0a1f', '#2e1065', '#6b21a8'],
    royalAccent: '#f9a8d4'
  }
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

export const DEFAULT_RECEIPT_PREFS = {
  mode: 'full', // 'full' | 'latest'
  periodLimit: 10, // 5 | 10 | 20 | 0 (all)
  density: 'comfortable', // 'comfortable' | 'compact'
  accent: 'ocean', // 'ocean' | 'emerald' | 'sunset' | 'violet'
  langOverride: 'auto', // 'auto' | 'hi' | 'en'
  showCustomerPhoto: true,
  showShopLogo: true,
  showShopInfo: true,
  showMathBar: true,
  showRunningBal: true,
  showItems: true,
  showNotes: true,
  showPaymentMode: true,
  showEarlierSummary: true,
  showLegend: true,
  showQr: true,
  showDueDate: true,
  showCreditBar: false,
  showReceiptNo: true,
  showSignature: false
};

export const mergeReceiptPrefs = (saved = {}) => ({
  ...DEFAULT_RECEIPT_PREFS,
  ...(saved && typeof saved === 'object' ? saved : {})
});

export const resolveReceiptTheme = (styleId = 'glass', accentId = 'ocean') => {
  const accent = RECEIPT_ACCENTS.find((a) => a.id === accentId) || RECEIPT_ACCENTS[0];
  const baseFont = "'Plus Jakarta Sans', 'Noto Sans Devanagari', -apple-system, BlinkMacSystemFont, sans-serif";
  const monoFont = "ui-monospace, 'SFMono-Regular', Menlo, Monaco, Consolas, 'Noto Sans Devanagari', monospace";

  if (styleId === 'mono') {
    return {
      id: 'mono',
      isMono: true,
      isThermal: false,
      isGlass: false,
      isClassic: false,
      isRoyal: false,
      photoGrayscale: true,
      fontFamily: baseFont,
      pageBg: '#f4f4f5',
      pageStops: ['#ffffff', '#fafafa'],
      sheetBg: '#ffffff',
      sheetBorder: '#111111',
      sheetBorderWidth: 2,
      sheetRadius: 20,
      headerBg: '#ffffff',
      headerStops: ['#ffffff', '#ffffff'],
      headerInk: '#09090b',
      headerSub: '#52525b',
      headerBorder: '#111111',
      heroBg: '#09090b',
      heroInk: '#ffffff',
      heroSub: '#d4d4d8',
      heroBorder: '#09090b',
      heroClearedBg: '#f4f4f5',
      heroClearedInk: '#09090b',
      heroClearedBorder: '#111111',
      cardBg: '#fafafa',
      cardBorder: '#d4d4d8',
      cardSolidBg: '#ffffff',
      ink: '#09090b',
      inkSecondary: '#27272a',
      inkMuted: '#52525b',
      divider: '#d4d4d8',
      dividerDashed: false,
      accent: '#09090b',
      accentSoft: '#f4f4f5',
      accentBorder: '#a1a1aa',
      accentText: '#09090b',
      gaveBg: '#f4f4f5',
      gaveBorder: '#71717a',
      gaveText: '#09090b',
      gaveSolid: '#18181b',
      gaveSolidInk: '#ffffff',
      paidBg: '#ffffff',
      paidBorder: '#18181b',
      paidText: '#09090b',
      paidSolid: '#e4e4e7',
      paidSolidInk: '#09090b',
      dueBg: '#09090b',
      dueBorder: '#09090b',
      dueText: '#ffffff',
      rowGaveBg: '#fafafa',
      rowGaveBorder: '#d4d4d8',
      rowPaidBg: '#ffffff',
      rowPaidBorder: '#a1a1aa',
      balPillBg: '#f4f4f5',
      balPillBorder: '#a1a1aa',
      balPillText: '#09090b',
      badgeBg: '#09090b',
      badgeText: '#ffffff',
      qrBorder: '#09090b',
      watermarkColor: '#52525b',
      blobs: []
    };
  }

  if (styleId === 'thermal') {
    return {
      id: 'thermal',
      isMono: false,
      isThermal: true,
      isGlass: false,
      isClassic: false,
      isRoyal: false,
      photoGrayscale: true,
      fontFamily: monoFont,
      pageBg: '#fef9e7',
      pageStops: ['#fffdf4', '#fef7dc'],
      sheetBg: '#fffdf4',
      sheetBorder: '#a8a29e',
      sheetBorderWidth: 1.5,
      sheetRadius: 6,
      headerBg: '#fef3c7',
      headerStops: ['#fef3c7', '#fef3c7'],
      headerInk: '#1c1917',
      headerSub: '#57534e',
      headerBorder: '#78716c',
      heroBg: '#1c1917',
      heroInk: '#fffdf4',
      heroSub: '#d6d3d1',
      heroBorder: '#1c1917',
      heroClearedBg: '#ecfccb',
      heroClearedInk: '#1a2e05',
      heroClearedBorder: '#65a30d',
      cardBg: '#fdf8e6',
      cardBorder: '#a8a29e',
      cardSolidBg: '#fffef8',
      ink: '#1c1917',
      inkSecondary: '#292524',
      inkMuted: '#57534e',
      divider: '#78716c',
      dividerDashed: true,
      accent: '#1c1917',
      accentSoft: '#f5f0db',
      accentBorder: '#78716c',
      accentText: '#1c1917',
      gaveBg: '#fef2e8',
      gaveBorder: '#a8a29e',
      gaveText: '#1c1917',
      gaveSolid: '#1c1917',
      gaveSolidInk: '#fffdf4',
      paidBg: '#f5f7ec',
      paidBorder: '#a8a29e',
      paidText: '#1c1917',
      paidSolid: '#e7e5e4',
      paidSolidInk: '#1c1917',
      dueBg: '#1c1917',
      dueBorder: '#1c1917',
      dueText: '#fffdf4',
      rowGaveBg: '#fffef8',
      rowGaveBorder: '#d6d3d1',
      rowPaidBg: '#f7f5eb',
      rowPaidBorder: '#a8a29e',
      balPillBg: '#f5f0db',
      balPillBorder: '#a8a29e',
      balPillText: '#1c1917',
      badgeBg: '#1c1917',
      badgeText: '#fffdf4',
      qrBorder: '#78716c',
      watermarkColor: '#57534e',
      blobs: []
    };
  }

  if (styleId === 'classic') {
    return {
      id: 'classic',
      isMono: false,
      isThermal: false,
      isGlass: false,
      isClassic: true,
      isRoyal: false,
      photoGrayscale: false,
      fontFamily: baseFont,
      pageBg: '#f1f5f9',
      pageStops: ['#f8fafc', '#e2e8f0'],
      sheetBg: '#ffffff',
      sheetBorder: accent.primary,
      sheetBorderWidth: 2,
      sheetRadius: 20,
      headerBg: accent.primary,
      headerStops: [accent.primaryDark, accent.primary],
      headerInk: '#ffffff',
      headerSub: 'rgba(255,255,255,0.88)',
      headerBorder: accent.primaryDark,
      heroBg: accent.soft,
      heroInk: '#0f172a',
      heroSub: '#475569',
      heroBorder: accent.softBorder,
      heroClearedBg: '#ecfdf5',
      heroClearedInk: '#065f46',
      heroClearedBorder: '#6ee7b7',
      cardBg: '#f8fafc',
      cardBorder: '#cbd5e1',
      cardSolidBg: '#ffffff',
      ink: '#0f172a',
      inkSecondary: '#334155',
      inkMuted: '#64748b',
      divider: '#cbd5e1',
      dividerDashed: false,
      accent: accent.primary,
      accentSoft: accent.soft,
      accentBorder: accent.softBorder,
      accentText: accent.textOnSoft,
      gaveBg: '#fff1f2',
      gaveBorder: '#fda4af',
      gaveText: '#be123c',
      gaveSolid: '#e11d48',
      gaveSolidInk: '#ffffff',
      paidBg: '#ecfdf5',
      paidBorder: '#6ee7b7',
      paidText: '#047857',
      paidSolid: '#059669',
      paidSolidInk: '#ffffff',
      dueBg: accent.primary,
      dueBorder: accent.primaryDark,
      dueText: '#ffffff',
      rowGaveBg: '#ffffff',
      rowGaveBorder: '#e2e8f0',
      rowPaidBg: '#f0fdf4',
      rowPaidBorder: '#bbf7d0',
      balPillBg: '#f1f5f9',
      balPillBorder: '#cbd5e1',
      balPillText: '#0f172a',
      badgeBg: accent.primary,
      badgeText: '#ffffff',
      qrBorder: accent.primary,
      watermarkColor: '#64748b',
      blobs: []
    };
  }

  if (styleId === 'royal') {
    return {
      id: 'royal',
      isMono: false,
      isThermal: false,
      isGlass: false,
      isClassic: false,
      isRoyal: true,
      photoGrayscale: false,
      fontFamily: baseFont,
      pageBg: '#eef2ff',
      pageStops: ['#eef2ff', '#f5f3ff', '#e0e7ff'],
      sheetBg: '#ffffff',
      sheetBorder: '#c7d2fe',
      sheetBorderWidth: 1.5,
      sheetRadius: 24,
      headerBg: accent.royalHeaderStops[1],
      headerStops: accent.royalHeaderStops,
      headerInk: '#ffffff',
      headerSub: '#e0e7ff',
      headerBorder: 'rgba(255,255,255,0.18)',
      heroBg: accent.royalHeaderStops[0],
      heroInk: accent.royalAccent,
      heroSub: '#cbd5e1',
      heroBorder: accent.royalHeaderStops[2],
      heroClearedBg: '#064e3b',
      heroClearedInk: '#6ee7b7',
      heroClearedBorder: '#10b981',
      cardBg: '#f8fafc',
      cardBorder: '#e2e8f0',
      cardSolidBg: '#ffffff',
      ink: '#0f172a',
      inkSecondary: '#334155',
      inkMuted: '#64748b',
      divider: '#e2e8f0',
      dividerDashed: false,
      accent: accent.royalHeaderStops[2],
      accentSoft: accent.soft,
      accentBorder: accent.softBorder,
      accentText: accent.royalHeaderStops[1],
      gaveBg: '#fff1f2',
      gaveBorder: '#fecdd3',
      gaveText: '#be123c',
      gaveSolid: '#be123c',
      gaveSolidInk: '#ffffff',
      paidBg: '#ecfdf5',
      paidBorder: '#a7f3d0',
      paidText: '#047857',
      paidSolid: '#047857',
      paidSolidInk: '#ffffff',
      dueBg: accent.royalHeaderStops[1],
      dueBorder: accent.royalHeaderStops[2],
      dueText: accent.royalAccent,
      rowGaveBg: '#fffafb',
      rowGaveBorder: '#ffe4e6',
      rowPaidBg: '#f2fcf7',
      rowPaidBorder: '#d1fae5',
      balPillBg: '#eef2ff',
      balPillBorder: '#c7d2fe',
      balPillText: '#1e1b4b',
      badgeBg: accent.royalHeaderStops[1],
      badgeText: accent.royalAccent,
      qrBorder: accent.royalHeaderStops[1],
      watermarkColor: '#475569',
      blobs: []
    };
  }

  // Default: Liquid Glass (Vibrant aurora backdrop + frosted crystal cards)
  return {
    id: 'glass',
    isMono: false,
    isThermal: false,
    isGlass: true,
    isClassic: false,
    isRoyal: false,
    photoGrayscale: false,
    fontFamily: baseFont,
    pageBg: accent.pageStops[0],
    pageStops: accent.pageStops,
    sheetBg: 'rgba(255,255,255,0.52)',
    sheetBorder: 'rgba(255,255,255,0.78)',
    sheetBorderWidth: 1.5,
    sheetRadius: 28,
    headerBg: accent.primary,
    headerStops: accent.headerStops,
    headerInk: '#ffffff',
    headerSub: 'rgba(255,255,255,0.9)',
    headerBorder: 'rgba(255,255,255,0.42)',
    heroBg: accent.primary,
    heroStops: accent.headerStops,
    heroInk: '#ffffff',
    heroSub: 'rgba(255,255,255,0.88)',
    heroBorder: 'rgba(255,255,255,0.4)',
    heroClearedBg: '#059669',
    heroClearedStops: ['#059669', '#0d9488'],
    heroClearedInk: '#ffffff',
    heroClearedBorder: 'rgba(255,255,255,0.4)',
    cardBg: 'rgba(255,255,255,0.74)',
    cardBorder: 'rgba(255,255,255,0.88)',
    cardSolidBg: 'rgba(255,255,255,0.86)',
    ink: '#09111f',
    inkSecondary: '#26344a',
    inkMuted: '#475569',
    divider: 'rgba(15,23,42,0.12)',
    dividerDashed: false,
    accent: accent.primary,
    accentSoft: accent.soft,
    accentBorder: accent.softBorder,
    accentText: accent.textOnSoft,
    gaveBg: 'rgba(255,228,230,0.92)',
    gaveBorder: 'rgba(244,63,94,0.38)',
    gaveText: '#9f1239',
    gaveSolid: '#e11d48',
    gaveSolidInk: '#ffffff',
    paidBg: 'rgba(209,250,229,0.92)',
    paidBorder: 'rgba(16,185,129,0.40)',
    paidText: '#065f46',
    paidSolid: '#059669',
    paidSolidInk: '#ffffff',
    dueBg: accent.primary,
    dueBorder: 'rgba(255,255,255,0.45)',
    dueText: '#ffffff',
    rowGaveBg: 'rgba(255,241,242,0.88)',
    rowGaveBorder: 'rgba(244,63,94,0.24)',
    rowPaidBg: 'rgba(236,253,245,0.88)',
    rowPaidBorder: 'rgba(16,185,129,0.26)',
    balPillBg: 'rgba(255,255,255,0.92)',
    balPillBorder: 'rgba(148,163,184,0.42)',
    balPillText: '#0f172a',
    badgeBg: accent.primary,
    badgeText: '#ffffff',
    qrBorder: 'rgba(148,163,184,0.45)',
    watermarkColor: '#334155',
    blobs: accent.blobs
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

export const buildReceiptLabels = (rLang, isSupplier = false) => {
  if (rLang === 'hi') {
    return {
      billBadge: isSupplier ? 'सप्लायर हिसाब पर्ची' : 'खाता पर्ची',
      latestBadge: 'ताज़ा एंट्री स्लिप',
      customerLabel: isSupplier ? 'सप्लायर' : 'कस्टमर',
      statusDue: isSupplier ? 'देना बाकी' : 'बाकी है',
      statusClear: 'हिसाब क्लियर',
      statusAdvance: 'एडवांस जमा',
      heroDueTitle: isSupplier ? 'आपको कुल देना है' : 'आपका कुल बाकी (देना है)',
      heroClearTitle: 'पूरा हिसाब क्लियर है!',
      heroAdvanceTitle: 'आपका एडवांस जमा है',
      heroDueSub: 'कृपया सुविधा अनुसार पेमेंट करें',
      heroClearSub: 'कोई बाकी नहीं • धन्यवाद!',
      heroAdvanceSub: 'अगले सामान में एडजस्ट हो जाएगा',
      summaryGave: isSupplier ? 'माल लिया' : 'कुल उधार',
      summaryPaid: isSupplier ? 'पेमेंट दिया' : 'कुल जमा',
      summaryDue: isSupplier ? 'देना बाकी' : 'अब बाकी',
      summaryClear: 'क्लियर',
      summaryAdv: 'एडवांस',
      mathLabel: 'आसान हिसाब',
      legendGave: '+ उधार बढ़ा',
      legendPaid: '− जमा घटा',
      legendBal: 'नया बैलेंस',
      entriesTitle: 'लेन-देन की डिटेल',
      latestSectionTitle: 'इस एंट्री का आसान हिसाब',
      prevBalLabel: 'पुराना बाकी',
      todayCreditLabel: 'आज का उधार',
      todayPaidLabel: 'आज जमा किया',
      newBalLabel: 'अब कुल बाकी',
      earlierLabel: (count) => `इससे पहले का बैलेंस (${count} पुरानी एंट्री)`,
      openingLabel: 'शुरुआती बैलेंस',
      noEntries: 'अभी कोई एंट्री नहीं है।',
      dueDateLabel: 'पेमेंट डेट',
      overdueLabel: (d) => (d === 0 ? 'आज देय' : `${d} दिन लेट`),
      limitLabel: 'लिमिट',
      overLimitLabel: 'लिमिट पार',
      noteLabel: 'ज़रूरी नोट',
      scanToPay: 'स्कैन करके Pay करें',
      upiApps: 'GPay • PhonePe • Paytm • BHIM',
      allClearedStamp: 'पूरा भुगतान प्राप्त',
      allClearedSub: 'आपका भरोसा ही हमारी ताक़त है। धन्यवाद!',
      signatureLabel: 'दुकानदार के हस्ताक्षर',
      dateLabel: 'डेट',
      receiptNoLabel: 'पर्ची नं.',
      defaultFooter: 'थैंक यू, फिर आना!'
    };
  }

  return {
    billBadge: isSupplier ? 'Supplier Statement' : 'Account Statement',
    latestBadge: 'Latest Entry Slip',
    customerLabel: isSupplier ? 'Supplier' : 'Customer',
    statusDue: isSupplier ? 'TO PAY' : 'PENDING DUE',
    statusClear: 'ALL PAID',
    statusAdvance: 'ADVANCE',
    heroDueTitle: isSupplier ? 'Total Payable Amount' : 'Total Amount to Pay',
    heroClearTitle: 'Account Fully Settled!',
    heroAdvanceTitle: 'Advance Credit Available',
    heroDueSub: 'Please clear at your convenience',
    heroClearSub: 'Zero balance due • Thank you!',
    heroAdvanceSub: 'Will adjust against next bill',
    summaryGave: isSupplier ? 'Total Billed' : 'Total Credit',
    summaryPaid: 'Total Paid',
    summaryDue: isSupplier ? 'To Pay' : 'Balance Due',
    summaryClear: 'Settled',
    summaryAdv: 'Advance',
    mathLabel: 'Simple Summary',
    legendGave: '+ Added to due',
    legendPaid: '− Paid off',
    legendBal: 'Balance after',
    entriesTitle: 'Transaction History',
    latestSectionTitle: 'Simple 3-Step Slip',
    prevBalLabel: 'Previous Balance',
    todayCreditLabel: 'New Credit',
    todayPaidLabel: 'Payment Received',
    newBalLabel: 'New Total Balance',
    earlierLabel: (count) => `Balance before (${count} earlier entries)`,
    openingLabel: 'Opening Balance',
    noEntries: 'No transactions recorded yet.',
    dueDateLabel: 'Due Date',
    overdueLabel: (d) => (d === 0 ? 'Due today' : `${d}d overdue`),
    limitLabel: 'Credit Limit',
    overLimitLabel: 'Over Limit',
    noteLabel: 'Note',
    scanToPay: 'Scan & Pay via UPI',
    upiApps: 'GPay • PhonePe • Paytm • BHIM',
    allClearedStamp: 'PAID IN FULL',
    allClearedSub: 'Thank you for your timely payment!',
    signatureLabel: 'Authorized Signature',
    dateLabel: 'Date',
    receiptNoLabel: 'Receipt',
    defaultFooter: 'Thank you for shopping with us!'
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

  // Reconciliation balance right before the oldest displayed entry
  let earlierSummary = null;
  if (!isLatestMode) {
    const hiddenCount = Math.max(0, withBal.length - visibleTxs.length);
    if (hiddenCount > 0) {
      const oldestShown = visibleTxs[visibleTxs.length - 1];
      const delta = oldestShown.type === 'diya' ? oldestShown.amount : -oldestShown.amount;
      const beforeBalance = oldestShown.runningBalance - delta;
      earlierSummary = {
        label: labels.earlierLabel(hiddenCount),
        balance: beforeBalance,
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

  // Ultra-simple 3-step latest slip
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

  // Due date & credit bar info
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
  const stamp = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const lastRef = withBal.length > 0 ? withBal[withBal.length - 1].id : customer.id;
  const receiptNo = `AK-${stamp}-${shortHash(`${customer.id}_${lastRef}_${Math.round(due)}`)}`;

  const hasUpi = Boolean(shop?.upiId && shop.upiId.trim());
  const footerText =
    (customFooter || '').trim() ||
    (shop?.billFooter || '').trim() ||
    labels.defaultFooter;

  const statusText = isAdvance ? labels.statusAdvance : isCleared ? labels.statusClear : labels.statusDue;
  const heroTitle = isAdvance ? labels.heroAdvanceTitle : isCleared ? labels.heroClearTitle : labels.heroDueTitle;
  const heroSub = isAdvance ? labels.heroAdvanceSub : isCleared ? labels.heroClearSub : labels.heroDueSub;
  const formattedDueAbs = formatCurrency(Math.abs(due));
  const formattedDueSigned = isAdvance ? `+${formattedDueAbs}` : isCleared ? formatCurrency(0) : formattedDueAbs;

  return {
    rLang,
    isHi: rLang === 'hi',
    isSupplier,
    prefs: p,
    labels,
    receiptNo,
    dateFull: formatLocalDateShort(now, rLang),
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
      statusText,
      heroTitle,
      heroSub,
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
    watermark: PERMANENT_WATERMARK,
    watermarkEmoji: PERMANENT_WATERMARK_EMOJI
  };
};
