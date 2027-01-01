import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export const MONTH_NAMES = {
  hi: [
    'जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
    'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'
  ],
  en: [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ]
};

export const WEEKDAY_NAMES = {
  hi: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
};

/**
 * Natural, everyday spoken Hindi & casual English —
 * sounds like how real shopkeepers talk, never textbook-formal.
 */
const translations = {
  hi: {
    appTitle: 'AltumKhata',
    appSubtitle: 'डिजिटल बहीखाता',
    proBadge: 'PRO',
    heroBadge: 'दुकान चालू है',
    totalReceivables: 'कुल बाकी (लेना है)',
    totalPayables: 'कुल देना है',
    todayCollected: 'आज पैसे मिले',
    todayGiven: 'आज उधार दिया',
    netActiveCustomers: 'बाकी वाले लोग',
    quickActions: 'जल्दी एंट्री',
    giveCredit: 'उधार दिया',
    giveCreditSub: 'सामान उधार गया',
    receivePayment: 'पैसे मिले',
    receivePaymentSub: 'कैश / UPI आया',
    addNewCustomer: 'नया ग्राहक जोड़ें',
    addCustomerShort: 'ग्राहक',
    reports: 'रिपोर्ट',
    reportsTitle: 'बिज़नेस रिपोर्ट',
    reportsComingSoon: 'बढ़िया चार्ट, बाकी लिस्ट और रोज़नामचा बस आगे के बैच में आ रहा है।',
    cashbook: 'रोज़नामचा',
    searchPlaceholder: 'नाम, उर्फ़, गाँव या नंबर ढूँढें...',
    village: 'गाँव / एरिया',
    phone: 'फ़ोन नंबर',
    creditLimit: 'उधार लिमिट (₹)',
    openingBalance: 'पुराना बाकी (₹)',
    promiseDate: 'कब देंगे (तारीख)',
    selectDate: 'तारीख चुनें',
    today: 'आज',
    save: 'सेव करें',
    saved: 'सेव हो गया!',
    cancel: 'कैंसिल',
    close: 'बंद करें',
    clear: 'साफ़ करें',
    apply: 'डन',
    confirm: 'पक्का करें',
    delete: 'हटाएं',
    edit: 'एडिट',
    undo: 'वापस लाएं',
    ok: 'ठीक है',
    yesDelete: 'हाँ, हटा दो',
    skip: 'स्किप',
    amount: 'रकम (₹)',
    itemTag: 'सामान क्या था',
    addNote: 'नोट लिखें (अगर ज़रूरी हो)',
    quickChips: 'फटाफट रकम',
    confirmEntry: 'खाते में लिखें',
    updateEntry: 'अपडेट करें',
    whatsappReminder: 'WhatsApp रिमाइंडर',
    callNow: 'कॉल करें',
    sendBill: 'पर्ची / बिल',
    noCustomers: 'अभी कोई ग्राहक नहीं है',
    noCustomersDesc: 'ऊपर "ग्राहक" बटन दबाकर पहला खाता बना लो।',
    noMatchingCustomers: 'ऐसा कोई ग्राहक नहीं मिला।',
    noTransactions: 'अभी कोई हिसाब नहीं लिखा गया है।',
    noCustomerNoticeTitle: 'पहले ग्राहक जोड़ो',
    noCustomerNoticeMsg: 'हिसाब लिखने से पहले ऊपर से कम से कम एक ग्राहक जोड़ लें।',
    addFirstCustomer: 'पहला ग्राहक जोड़ें',
    recentTransactions: 'अभी के लेन-देन',
    entries: 'एंट्री',
    customerDirectory: 'खाता बुक',
    openDirectory: 'देखें',
    allRegistered: (n) => `कुल ${n} लोग जुड़े हैं`,
    accountsCount: (n) => `${n} खाते`,
    dueCountText: (n) => `${n} लोगों का बाकी`,
    filterAll: 'सभी',
    filterDue: 'बाकी वाले',
    filterSettled: 'क्लियर',
    filterOverdue: 'डेट निकल गई',
    filterFavorites: 'स्टार वाले',
    sortLabel: 'कैसे दिखाएं',
    sortHighDue: 'ज़्यादा बाकी पहले',
    sortLowDue: 'कम बाकी पहले',
    sortRecent: 'नया लेन-देन पहले',
    sortName: 'नाम से (A–Z)',
    allVillages: 'सब गाँव',
    customersTab: 'ग्राहक',
    suppliersTab: 'सप्लायर',
    dockHome: 'होम',
    dockLedger: 'खाता',
    dockAdd: 'नया',
    dockReports: 'रिपोर्ट',
    dockSettings: 'सेटिंग्स',
    dukaanProfile: 'दुकान की डिटेल',
    shopName: 'दुकान का नाम',
    ownerName: 'आपका नाम',
    address: 'दुकान का पता',
    upiId: 'UPI ID (QR के लिए)',
    appearance: 'लुक / थीम',
    lightGlass: 'लाइट ग्लास',
    darkGlass: 'डार्क ग्लास',
    systemTheme: 'फ़ोन जैसा',
    reduceBlur: 'बैटरी सेवर (कम ब्लर)',
    hideBalances: 'रकम छुपाएं',
    showBalances: 'रकम दिखाएं',
    languageLabel: 'भाषा / Language',
    backupData: 'बैकअप निकालें (JSON)',
    restoreData: 'बैकअप वापस डालें',
    allSettledNotice: 'बढ़िया! किसी का बाकी नहीं है।',
    date: 'तारीख',
    totalBalance: 'कुल बाकी',
    paidInFull: 'सब क्लियर',
    dueWarning: 'लिमिट क्रॉस',
    deleteCustomer: 'खाता हटाएं',
    confirmDeleteCust: 'पक्का इस ग्राहक का खाता और सारा पुराना हिसाब हटाना है?',
    dueDeleteWarning: 'ध्यान दें: इन पर अभी भी पैसे बाकी हैं!',
    clearSampleData: 'सब डेटा रीसेट करें',
    clearSampleTitle: 'सब डेटा हटा दें?',
    clearSampleMsg: 'सारे ग्राहक और हिसाब साफ़ हो जाएंगे। वापस नहीं आएगा।',
    clearSampleSuccess: 'सब साफ़ हो गया! अब एकदम नया खाता है।',
    pickDateTitle: 'तारीख चुनें',
    pickPromiseTitle: 'पेमेंट की तारीख चुनें',
    smartPresets: 'जल्दी चुनें',
    presetTomorrow: 'कल',
    preset7d: '+7 दिन',
    preset15d: '+15 दिन',
    presetNext1st: 'अगली 1 तारीख',
    preset30d: '+30 दिन',
    getHelp: 'मदद चाहिए?',
    storageError: 'फ़ोन में जगह कम है। बैकअप लेकर पुरानी फोटो हटाएं।',
    splashTagline: 'आसान • तेज़ • 100% ऑफ़लाइन खाता',
    splashBadge: 'डिजिटल बहीखाता',
    madeWithLove: 'Made by Karan with love',
    noPhone: 'नंबर नहीं है',
    noUpiConfigured: 'सेटिंग्स में UPI ID डालो, तो यहाँ QR कोड आ जाएगा।',
    billTitle: 'हिसाब पर्ची',
    billSharePhoto: 'फोटो बिल भेजें',
    billPdf: 'PDF बिल',
    billDirectWa: 'WhatsApp पर बिल भेजें',
    billCreating: 'बन रहा है...',
    reminderLabel: 'याद दिलाएं',
    overdueAlertsTitle: 'इनसे पैसे लेने हैं',
    limitLabel: 'लिमिट',
    overLimitLabel: 'लिमिट क्रॉस',
    promiseLabel: 'तारीख',
    justNow: 'अभी-अभी',
    yesterday: 'कल',
    daysAgo: 'दिन पहले',
    hoursAgo: 'घंटे पहले',
    minutesAgo: 'मिनट पहले',
    pressBackAgain: 'बंद करने के लिए फिर से Back दबाएं',
    success: 'हो गया!',
    error: 'गड़बड़ हो गई'
  },
  en: {
    appTitle: 'AltumKhata',
    appSubtitle: 'Everyday Shop Ledger',
    proBadge: 'PRO',
    heroBadge: 'SHOP OPEN',
    totalReceivables: "Total to Get",
    totalPayables: "Total to Pay",
    todayCollected: "Got Paid Today",
    todayGiven: "Gave Credit Today",
    netActiveCustomers: 'People Due',
    quickActions: 'Quick Entry',
    giveCredit: 'Gave Credit',
    giveCreditSub: 'Item went on credit',
    receivePayment: 'Got Paid',
    receivePaymentSub: 'Cash / UPI came in',
    addNewCustomer: 'Add Customer',
    addCustomerShort: 'Add',
    reports: 'Reports',
    reportsTitle: 'Shop Reports',
    reportsComingSoon: 'Charts, overdue list & daily cashbook are coming right up in Batch 7.',
    cashbook: 'Cashbook',
    searchPlaceholder: 'Search name, nickname, area or phone...',
    village: 'Area / Village',
    phone: 'Phone Number',
    creditLimit: 'Credit Limit (₹)',
    openingBalance: 'Old Balance (₹)',
    promiseDate: 'Pay Date',
    selectDate: 'Pick a date',
    today: 'Today',
    save: 'Save',
    saved: 'Saved!',
    cancel: 'Cancel',
    close: 'Close',
    clear: 'Clear',
    apply: 'Done',
    confirm: 'Confirm',
    delete: 'Delete',
    edit: 'Edit',
    undo: 'Undo',
    ok: 'Got it',
    yesDelete: 'Yes, Delete',
    skip: 'Skip',
    amount: 'Amount (₹)',
    itemTag: 'What was it for?',
    addNote: 'Add a note (optional)',
    quickChips: 'Quick amounts',
    confirmEntry: 'Add to Khata',
    updateEntry: 'Save Changes',
    whatsappReminder: 'WhatsApp Remind',
    callNow: 'Call',
    sendBill: 'Bill / Slip',
    noCustomers: 'No customers yet',
    noCustomersDesc: 'Tap the "Add" button up top to add your first customer.',
    noMatchingCustomers: 'No one matches that search.',
    noTransactions: 'Nothing logged yet.',
    noCustomerNoticeTitle: 'Add a customer first',
    noCustomerNoticeMsg: 'Add at least one customer before logging an entry.',
    addFirstCustomer: 'Add First Customer',
    recentTransactions: 'Recent Activity',
    entries: 'entries',
    customerDirectory: 'Khata Book',
    openDirectory: 'See all',
    allRegistered: (n) => `${n} people added`,
    accountsCount: (n) => `${n} people`,
    dueCountText: (n) => `${n} still due`,
    filterAll: 'All',
    filterDue: 'Due',
    filterSettled: 'Cleared',
    filterOverdue: 'Overdue',
    filterFavorites: 'Starred',
    sortLabel: 'Sort by',
    sortHighDue: 'Highest due first',
    sortLowDue: 'Lowest due first',
    sortRecent: 'Most recent',
    sortName: 'Name (A–Z)',
    allVillages: 'All areas',
    customersTab: 'Customers',
    suppliersTab: 'Suppliers',
    dockHome: 'Home',
    dockLedger: 'Khata',
    dockAdd: 'New',
    dockReports: 'Reports',
    dockSettings: 'Settings',
    dukaanProfile: 'Shop Details',
    shopName: 'Shop Name',
    ownerName: 'Your Name',
    address: 'Shop Address',
    upiId: 'UPI ID (for QR)',
    appearance: 'Look & Theme',
    lightGlass: 'Light Glass',
    darkGlass: 'Dark Glass',
    systemTheme: 'Match phone',
    reduceBlur: 'Battery Saver (Less blur)',
    hideBalances: 'Hide amounts',
    showBalances: 'Show amounts',
    languageLabel: 'Language / भाषा',
    backupData: 'Save Backup (JSON)',
    restoreData: 'Restore Backup',
    allSettledNotice: 'Nice! Everyone is cleared up.',
    date: 'Date',
    totalBalance: 'Due',
    paidInFull: 'Cleared',
    dueWarning: 'Over limit',
    deleteCustomer: 'Delete Account',
    confirmDeleteCust: 'Sure you want to delete this account and all its history?',
    dueDeleteWarning: 'Heads up: they still owe you money!',
    clearSampleData: 'Reset All Data',
    clearSampleTitle: 'Reset everything?',
    clearSampleMsg: 'All customers and entries will be wiped for good.',
    clearSampleSuccess: 'All cleared! Your khata is fresh.',
    pickDateTitle: 'Pick a date',
    pickPromiseTitle: 'When will they pay?',
    smartPresets: 'Quick picks',
    presetTomorrow: 'Tomorrow',
    preset7d: '+7 days',
    preset15d: '+15 days',
    presetNext1st: 'Next 1st',
    preset30d: '+30 days',
    getHelp: 'Need help?',
    storageError: 'Storage is almost full. Take a backup and remove old photos.',
    splashTagline: 'Simple • Fast • 100% Offline Khata',
    splashBadge: 'Digital Khata',
    madeWithLove: 'Made by Karan with love',
    noPhone: 'No number',
    noUpiConfigured: 'Add your UPI ID in Settings to show a payment QR.',
    billTitle: 'Bill Slip',
    billSharePhoto: 'Share Image',
    billPdf: 'PDF Bill',
    billDirectWa: 'Send on WhatsApp',
    billCreating: 'Making...',
    reminderLabel: 'Remind',
    overdueAlertsTitle: 'Follow up soon',
    limitLabel: 'Limit',
    overLimitLabel: 'Over limit',
    promiseLabel: 'Due',
    justNow: 'Just now',
    yesterday: 'Yesterday',
    daysAgo: 'd ago',
    hoursAgo: 'h ago',
    minutesAgo: 'm ago',
    pressBackAgain: 'Press back again to exit',
    success: 'Done!',
    error: 'Oops!'
  }
};

// Strictly parse YYYY-MM-DD in local timezone (no UTC day shift)
export const parseLocalDate = (ymd) => {
  if (!ymd) return null;
  if (ymd instanceof Date) return ymd;
  const match = String(ymd).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  const d = new Date(ymd);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const formatLocalYMD = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem('altum_lang') || 'hi';
    } catch {
      return 'hi';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('altum_lang', lang);
    } catch {
      // ignore
    }
    document.documentElement.lang = lang;
  }, [lang]);

  const toggleLanguage = useCallback(() => {
    setLang((prev) => (prev === 'hi' ? 'en' : 'hi'));
  }, []);

  const t = translations[lang] || translations.hi;

  const formatDate = useCallback(
    (value, opts = { day: '2-digit', month: 'short' }) => {
      const d = parseLocalDate(value);
      if (!d) return '';
      return d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', opts);
    },
    [lang]
  );

  const formatRelativeDate = useCallback(
    (value) => {
      const d = parseLocalDate(value);
      if (!d) return '';
      const diffMs = Date.now() - d.getTime();
      const diffMin = Math.floor(diffMs / 60000);
      if (diffMin < 1) return t.justNow;
      if (diffMin < 60) return `${diffMin}${lang === 'hi' ? ' ' : ''}${t.minutesAgo}`;
      const diffHr = Math.floor(diffMin / 60);
      if (diffHr < 24) return `${diffHr}${lang === 'hi' ? ' ' : ''}${t.hoursAgo}`;
      const diffDay = Math.floor(diffHr / 24);
      if (diffDay === 1) return t.yesterday;
      if (diffDay < 7) return `${diffDay}${lang === 'hi' ? ' ' : ''}${t.daysAgo}`;
      return formatDate(d);
    },
    [lang, t, formatDate]
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        toggleLanguage,
        t,
        formatDate,
        formatRelativeDate,
        monthNames: MONTH_NAMES[lang] || MONTH_NAMES.hi,
        weekdayNames: WEEKDAY_NAMES[lang] || WEEKDAY_NAMES.hi
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
