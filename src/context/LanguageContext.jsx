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
 * Super natural, daily-life spoken Hindi (with everyday English words in Devanagari)
 * + crisp casual English. Sounds like real shopkeepers talking, never textbook Hindi!
 */
const translations = {
  hi: {
    appTitle: 'AltumKhata',
    appSubtitle: 'डिजिटल बहीखाता',
    proBadge: 'PRO',
    heroBadge: 'दुकान ओपन है',
    totalReceivables: 'कुल बाकी (लेना है)',
    totalPayables: 'कुल देना है',
    todayCollected: 'आज कैश/UPI मिला',
    todayGiven: 'आज उधार दिया',
    netActiveCustomers: 'कस्टमर बाकी',
    quickActions: 'फटाफट एंट्री',
    giveCredit: 'उधार दिया',
    giveCreditSub: 'सामान उधार गया',
    receivePayment: 'पैसे मिले',
    receivePaymentSub: 'कैश / UPI आया',
    addNewCustomer: 'नया कस्टमर',
    addCustomerShort: 'ऐड',
    reports: 'रिपोर्ट',
    reportsTitle: 'शॉप रिपोर्ट',
    reportsComingSoon: 'चार्ट, बाकी लिस्ट और कैशबुक सब यहाँ है।',
    cashbook: 'कैशबुक',
    historyTitle: 'अपडेट हिस्ट्री',
    historySubtitle: 'सारे बदलाव यहाँ देखो — कभी भी Undo या डिलीट करो',
    historyEmpty: 'अभी कोई अपडेट नहीं हुआ है',
    historyEmptyDesc: 'कस्टमर, एंट्री, कैशबुक या सेटिंग्स में जो भी करोगे, सब यहाँ सेव दिखेगा।',
    historySearchPlaceholder: 'हिस्ट्री सर्च करो (नाम, रकम, काम)...',
    historyAll: 'सब',
    historyEntries: 'एंट्री',
    historyCustomers: 'कस्टमर',
    historyCashbook: 'कैशबुक',
    historySettings: 'सेटिंग्स',
    historyDeleted: 'डिलीट किए',
    clearHistory: 'हिस्ट्री क्लियर',
    undoneBadge: 'Undo किया',
    searchPlaceholder: 'नाम, निकनेम, एरिया या फ़ोन सर्च करो...',
    village: 'गाँव / एरिया',
    phone: 'फ़ोन नंबर',
    creditLimit: 'उधार लिमिट (₹)',
    openingBalance: 'पुराना बैलेंस (₹)',
    promiseDate: 'पेमेंट डेट',
    selectDate: 'डेट सिलेक्ट करो',
    today: 'आज',
    save: 'सेव करो',
    saved: 'सेव हो गया!',
    cancel: 'कैंसिल',
    close: 'बंद करो',
    clear: 'क्लियर',
    apply: 'डन',
    confirm: 'कन्फर्म',
    delete: 'डिलीट',
    edit: 'एडिट',
    undo: 'Undo',
    ok: 'ठीक है',
    yesDelete: 'हाँ, डिलीट करो',
    skip: 'स्किप',
    amount: 'अमाउंट (₹)',
    itemTag: 'क्या सामान था',
    addNote: 'नोट लिखो (ऑप्शनल)',
    quickChips: 'फटाफट अमाउंट',
    confirmEntry: 'एंट्री सेव करो',
    updateEntry: 'अपडेट सेव करो',
    whatsappReminder: 'WhatsApp रिमाइंडर',
    callNow: 'कॉल',
    sendBill: 'बिल / पर्ची',
    noCustomers: 'अभी कोई कस्टमर नहीं है',
    noCustomersDesc: 'ऊपर "ऐड" बटन दबाकर पहला कस्टमर जोड़ लो।',
    noMatchingCustomers: 'कोई मैचिंग कस्टमर नहीं मिला।',
    noTransactions: 'अभी कोई एंट्री नहीं है।',
    noCustomerNoticeTitle: 'पहले कस्टमर ऐड करो',
    noCustomerNoticeMsg: 'एंट्री करने से पहले कम से कम एक कस्टमर जोड़ लो।',
    addFirstCustomer: 'पहला कस्टमर जोड़ो',
    recentTransactions: 'रीसेंट एंट्री',
    entries: 'एंट्री',
    customerDirectory: 'खाता बुक',
    openDirectory: 'सब देखो',
    allRegistered: (n) => `टोटल ${n} लोग ऐड हैं`,
    accountsCount: (n) => `${n} अकाउंट`,
    dueCountText: (n) => `${n} लोगों का बाकी`,
    filterAll: 'सब',
    filterDue: 'बाकी',
    filterSettled: 'क्लियर',
    filterOverdue: 'डेट निकल गई',
    filterFavorites: 'स्टार',
    sortLabel: 'सॉर्ट करो',
    sortHighDue: 'ज़्यादा बाकी ऊपर',
    sortLowDue: 'कम बाकी ऊपर',
    sortRecent: 'नया पहले',
    sortName: 'नाम से (A–Z)',
    allVillages: 'सब एरिया',
    customersTab: 'कस्टमर',
    suppliersTab: 'सप्लायर',
    dockHome: 'होम',
    dockSell: 'बिक्री',
    dockLedger: 'खाता',
    dockHistory: 'हिस्ट्री',
    dockAdd: 'नया',
    dockReports: 'रिपोर्ट',
    dockSettings: 'सेटिंग',
    sellItem: 'माल बेचें',
    sellItemSub: 'वज़न / बिल / कैश',
    bulkSell: 'थोक बिक्री',
    bulkSellSub: '500kg / 1000kg+',
    historySales: 'सेल बिल',
    historyItems: 'आइटम्स',
    dukaanProfile: 'शॉप डिटेल',
    shopName: 'दुकान का नाम',
    ownerName: 'आपका नाम',
    address: 'एड्रेस',
    upiId: 'UPI ID (QR के लिए)',
    appearance: 'लुक / थीम',
    lightGlass: 'लाइट ग्लास',
    darkGlass: 'डार्क ग्लास',
    systemTheme: 'फ़ोन जैसा',
    reduceBlur: 'बैटरी सेवर (कम ब्लर)',
    hideBalances: 'अमाउंट छुपाओ',
    showBalances: 'अमाउंट दिखाओ',
    languageLabel: 'लैंग्वेज / Language',
    backupData: 'बैकअप लो (JSON)',
    restoreData: 'बैकअप रिस्टोर करो',
    allSettledNotice: 'बढ़िया! किसी का भी बाकी नहीं है।',
    date: 'डेट',
    totalBalance: 'बाकी',
    paidInFull: 'क्लियर',
    dueWarning: 'लिमिट पार',
    deleteCustomer: 'अकाउंट डिलीट करो',
    confirmDeleteCust: 'पक्का इस कस्टमर का अकाउंट और सारी पुरानी हिस्ट्री डिलीट करनी है?',
    dueDeleteWarning: 'ध्यान दो: इन पर अभी भी पैसे बाकी हैं!',
    clearSampleData: 'सब डेटा रीसेट करो',
    clearSampleTitle: 'सारा डेटा डिलीट करें?',
    clearSampleMsg: 'सारे कस्टमर, एंट्री और कैशबुक हमेशा के लिए डिलीट हो जाएंगे।',
    clearSampleSuccess: 'सब रीसेट हो गया! अब एकदम फ्रेश खाता है।',
    pickDateTitle: 'डेट चुनें',
    pickPromiseTitle: 'पेमेंट कब मिलेगी?',
    smartPresets: 'क्विक डेट',
    presetTomorrow: 'कल',
    preset7d: '+7 दिन',
    preset15d: '+15 दिन',
    presetNext1st: 'अगली 1 तारीख',
    preset30d: '+30 दिन',
    getHelp: 'हेल्प चाहिए?',
    storageError: 'फ़ोन में स्टोरेज कम है। बैकअप लेकर पुरानी फ़ोटो डिलीट करो।',
    splashTagline: 'सिंपल • फ़ास्ट • 100% ऑफ़लाइन खाता',
    splashBadge: 'डिजिटल बहीखाता',
    madeWithLove: 'Made by Karan with love',
    noPhone: 'नंबर नहीं है',
    noUpiConfigured: 'सेटिंग्स में UPI ID डालो, तो यहाँ QR कोड आ जाएगा।',
    billTitle: 'बिल / पर्ची',
    billSharePhoto: 'फ़ोटो बिल भेजो',
    billPdf: 'PDF बिल',
    billDirectWa: 'WhatsApp पर बिल भेजो',
    billCreating: 'बन रहा है...',
    reminderLabel: 'रिमाइंडर',
    overdueAlertsTitle: 'इनसे पेमेंट लेनी है',
    limitLabel: 'लिमिट',
    overLimitLabel: 'लिमिट पार',
    promiseLabel: 'डेट',
    justNow: 'अभी-अभी',
    yesterday: 'कल',
    daysAgo: 'दिन पहले',
    hoursAgo: 'घंटे पहले',
    minutesAgo: 'मिनट पहले',
    pressBackAgain: 'बंद करने के लिए फिर से Back दबाओ',
    success: 'हो गया!',
    error: 'प्रॉब्लम हो गई'
  },
  en: {
    appTitle: 'AltumKhata',
    appSubtitle: 'Everyday Shop Ledger',
    proBadge: 'PRO',
    heroBadge: 'SHOP OPEN',
    totalReceivables: 'Total to Get',
    totalPayables: 'Total to Pay',
    todayCollected: 'Got Paid Today',
    todayGiven: 'Gave Credit Today',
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
    reportsComingSoon: 'Charts, overdue list & daily cashbook live right here.',
    cashbook: 'Cashbook',
    historyTitle: 'Activity History',
    historySubtitle: 'Track every change in your shop — Undo or delete anytime',
    historyEmpty: 'No updates yet',
    historyEmptyDesc: 'Every customer, entry, cashbook & settings change shows up here.',
    historySearchPlaceholder: 'Search history (name, amount, action)...',
    historyAll: 'All',
    historyEntries: 'Entries',
    historyCustomers: 'Customers',
    historyCashbook: 'Cashbook',
    historySettings: 'Settings',
    historyDeleted: 'Deleted',
    clearHistory: 'Clear History',
    undoneBadge: 'Undone',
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
    dockSell: 'Sell',
    dockLedger: 'Khata',
    dockHistory: 'History',
    dockAdd: 'New',
    dockReports: 'Reports',
    dockSettings: 'Settings',
    sellItem: 'Sell Item',
    sellItemSub: 'Weight / Bill / Cash',
    bulkSell: 'Bulk Sale',
    bulkSellSub: '500kg / 1000kg+',
    historySales: 'Sales',
    historyItems: 'Items',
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
    clearSampleMsg: 'All customers, entries and cashbook will be wiped for good.',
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
