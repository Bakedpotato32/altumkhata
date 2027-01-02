/**
 * Generates realistic Indian shopkeeper mock data to test every feature of AltumKhata:
 * - Overdue promise dates, over-limit customers, settled accounts, starred favorites
 * - Suppliers (Payables)
 * - 7-day transaction spread (for today metrics + animated cashflow sparkline)
 * - Archived account
 * - Cashbook entries (cash/UPI sales + shop expenses)
 */
const daysAgoIso = (days, hour = 11) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, Math.floor(Math.random() * 50), 0, 0);
  return d.toISOString();
};

const daysFromNowYMD = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const buildMockTestData = (lang = 'hi') => {
  const isHi = lang === 'hi';
  const stamp = Date.now().toString(36);

  const c = (idx) => `mock-c-${stamp}-${idx}`;
  const t = (idx) => `mock-t-${stamp}-${idx}`;
  const cb = (idx) => `mock-cb-${stamp}-${idx}`;

  const customers = [
    {
      id: c(1),
      name: isHi ? 'रमेश पटेल' : 'Ramesh Patel',
      nickname: isHi ? 'ट्रैक्टर वाले' : 'Tractor Ji',
      phone: '9876543210',
      village: isHi ? 'मेन रोड' : 'Main Road',
      creditLimit: 3000,
      openingBalance: 1200,
      accountType: 'customer',
      promiseDate: daysFromNowYMD(-3), // Overdue by 3 days!
      favorite: true,
      notes: isHi ? 'हर महीने की 5 तारीख को देते हैं' : 'Usually pays on the 5th',
      createdAt: daysAgoIso(25)
    },
    {
      id: c(2),
      name: isHi ? 'सुनीता शर्मा' : 'Sunita Sharma',
      nickname: isHi ? 'दीदी' : 'Didi',
      phone: '9826012345',
      village: isHi ? 'गाँधी नगर' : 'Gandhi Nagar',
      creditLimit: 2500,
      openingBalance: 0,
      accountType: 'customer',
      promiseDate: daysFromNowYMD(0), // Due today!
      favorite: true,
      notes: '',
      createdAt: daysAgoIso(18)
    },
    {
      id: c(3),
      name: isHi ? 'महेश वर्मा' : 'Mahesh Verma',
      nickname: isHi ? 'मिस्त्री जी' : 'Mistri Ji',
      phone: '9754098765',
      village: isHi ? 'स्टेशन चौक' : 'Station Chowk',
      creditLimit: 2000,
      openingBalance: 500,
      accountType: 'customer',
      promiseDate: daysFromNowYMD(5),
      favorite: false,
      notes: '',
      createdAt: daysAgoIso(14)
    },
    {
      id: c(4),
      name: isHi ? 'अमित गुप्ता' : 'Amit Gupta',
      nickname: '',
      phone: '9988776655',
      village: isHi ? 'मेन रोड' : 'Main Road',
      creditLimit: 5000,
      openingBalance: 0,
      accountType: 'customer',
      promiseDate: '',
      favorite: false,
      notes: '',
      createdAt: daysAgoIso(10)
    },
    {
      id: c(5),
      name: isHi ? 'प्रिया यादव' : 'Priya Yadav',
      nickname: isHi ? 'टीचर मैम' : 'Teacher',
      phone: '9123456789',
      village: isHi ? 'गाँधी नगर' : 'Gandhi Nagar',
      creditLimit: 3000,
      openingBalance: 0,
      accountType: 'customer',
      promiseDate: '',
      favorite: false,
      notes: '',
      createdAt: daysAgoIso(20) // Settled!
    },
    {
      id: c(6),
      name: isHi ? 'दीपक कुशवाहा' : 'Deepak Kushwaha',
      nickname: isHi ? 'डेयरी वाले' : 'Dairy',
      phone: '9654321098',
      village: isHi ? 'नई बस्ती' : 'New Colony',
      creditLimit: 4000,
      openingBalance: 800,
      accountType: 'customer',
      promiseDate: daysFromNowYMD(-1), // Overdue by 1 day
      favorite: false,
      notes: '',
      createdAt: daysAgoIso(12)
    },
    {
      id: c(7),
      name: isHi ? 'पुराना खाता (राजू)' : 'Raju (Old Account)',
      nickname: '',
      phone: '9000011111',
      village: isHi ? 'नई बस्ती' : 'New Colony',
      creditLimit: 2000,
      openingBalance: 0,
      accountType: 'customer',
      archived: true,
      createdAt: daysAgoIso(60)
    },
    // Suppliers (Payables)
    {
      id: c(8),
      name: isHi ? 'महावीर होलसेल' : 'Mahaveer Wholesale',
      nickname: isHi ? 'थोक डीलर' : 'Distributor',
      phone: '9811122233',
      village: isHi ? 'मंडी रोड' : 'Mandi Road',
      creditLimit: 25000,
      openingBalance: 0,
      accountType: 'supplier',
      promiseDate: daysFromNowYMD(4),
      favorite: true,
      notes: isHi ? 'हर मंगलवार माल आता है' : 'Tuesday delivery',
      createdAt: daysAgoIso(30)
    },
    {
      id: c(9),
      name: isHi ? 'अन्नपूर्णा ऑयल मिल' : 'Annapurna Oil Mill',
      nickname: '',
      phone: '9822233344',
      village: isHi ? 'मंडी रोड' : 'Mandi Road',
      creditLimit: 15000,
      openingBalance: 0,
      accountType: 'supplier',
      promiseDate: '',
      favorite: false,
      notes: '',
      createdAt: daysAgoIso(22)
    }
  ];

  const transactions = [
    // Today entries (live todayCollected & todayGiven)
    {
      id: t(1), customerId: c(1), type: 'liya', amount: 800,
      tag: isHi ? 'हिसाब क्लियर' : 'Payment', paymentMode: 'upi',
      note: isHi ? 'PhonePe से मिले' : 'Received via PhonePe',
      date: daysAgoIso(0, 10)
    },
    {
      id: t(2), customerId: c(2), type: 'diya', amount: 650,
      tag: isHi ? 'राशन' : 'Groceries', paymentMode: 'credit',
      note: isHi ? 'आटा, तेल और चीनी' : 'Flour, oil & sugar',
      date: daysAgoIso(0, 9)
    },
    {
      id: t(3), customerId: c(4), type: 'liya', amount: 450,
      tag: isHi ? 'हिसाब क्लियर' : 'Payment', paymentMode: 'cash',
      note: isHi ? 'नकद मिले' : 'Paid cash',
      date: daysAgoIso(0, 12)
    },
    // Yesterday
    {
      id: t(4), customerId: c(1), type: 'diya', amount: 1850,
      tag: isHi ? 'तेल / मसाला' : 'Oil / Spices', paymentMode: 'credit',
      note: isHi ? 'शादी का सामान' : 'Function supplies',
      date: daysAgoIso(1, 16)
    },
    {
      id: t(5), customerId: c(6), type: 'liya', amount: 600,
      tag: isHi ? 'हिसाब क्लियर' : 'Payment', paymentMode: 'upi',
      note: 'GPay',
      date: daysAgoIso(1, 13)
    },
    // 2 days ago
    {
      id: t(6), customerId: c(3), type: 'diya', amount: 1950,
      tag: isHi ? 'दाल / चावल' : 'Rice / Dal', paymentMode: 'credit',
      note: isHi ? '10kg चावल + दाल' : '10kg rice + dal',
      date: daysAgoIso(2, 11)
    },
    {
      id: t(7), customerId: c(2), type: 'liya', amount: 500,
      tag: isHi ? 'हिसाब क्लियर' : 'Payment', paymentMode: 'cash',
      note: '',
      date: daysAgoIso(2, 18)
    },
    // 3 days ago
    {
      id: t(8), customerId: c(1), type: 'diya', amount: 1450,
      tag: isHi ? 'राशन' : 'Groceries', paymentMode: 'credit',
      note: isHi ? 'महीने का राशन' : 'Monthly groceries',
      date: daysAgoIso(3, 14)
    },
    {
      id: t(9), customerId: c(5), type: 'liya', amount: 900,
      tag: isHi ? 'पूरा क्लियर' : 'Settled', paymentMode: 'upi',
      note: isHi ? 'पूरा हिसाब चुकता' : 'Paid in full',
      date: daysAgoIso(3, 10)
    },
    // 4 days ago
    {
      id: t(10), customerId: c(6), type: 'diya', amount: 2200,
      tag: isHi ? 'दूध / दही' : 'Milk / Dairy', paymentMode: 'credit',
      note: isHi ? 'घी + मक्खन' : 'Ghee & butter',
      date: daysAgoIso(4, 15)
    },
    {
      id: t(11), customerId: c(4), type: 'diya', amount: 1350,
      tag: isHi ? 'राशन' : 'Groceries', paymentMode: 'credit',
      note: '',
      date: daysAgoIso(4, 12)
    },
    // 5 days ago
    {
      id: t(12), customerId: c(2), type: 'diya', amount: 2950,
      tag: isHi ? 'राशन' : 'Groceries', paymentMode: 'credit',
      note: isHi ? 'घर का बड़ा ऑर्डर' : 'Bulk home order',
      date: daysAgoIso(5, 17)
    },
    {
      id: t(13), customerId: c(3), type: 'liya', amount: 300,
      tag: isHi ? 'हिसाब क्लियर' : 'Payment', paymentMode: 'cash',
      note: '',
      date: daysAgoIso(5, 11)
    },
    // 6 days ago
    {
      id: t(14), customerId: c(5), type: 'diya', amount: 900,
      tag: isHi ? 'सब्ज़ी / फल' : 'Veggies', paymentMode: 'credit',
      note: '',
      date: daysAgoIso(6, 13)
    },
    {
      id: t(15), customerId: c(1), type: 'liya', amount: 500,
      tag: isHi ? 'हिसाब क्लियर' : 'Payment', paymentMode: 'cash',
      note: '',
      date: daysAgoIso(6, 10)
    },
    // Supplier entries
    {
      id: t(16), customerId: c(8), type: 'diya', amount: 12400,
      tag: isHi ? 'थोक माल' : 'Stock Purchase', paymentMode: 'credit',
      note: isHi ? '20 बोरी आटा व तेल' : 'Bulk flour & oil',
      date: daysAgoIso(2, 9)
    },
    {
      id: t(17), customerId: c(8), type: 'liya', amount: 5000,
      tag: isHi ? 'पेमेंट दिया' : 'Paid Supplier', paymentMode: 'bank',
      note: 'IMPS',
      date: daysAgoIso(1, 15)
    },
    {
      id: t(18), customerId: c(9), type: 'diya', amount: 4200,
      tag: isHi ? 'तेल / मसाला' : 'Oil / Spices', paymentMode: 'credit',
      note: '',
      date: daysAgoIso(4, 10)
    }
  ];

  const cashbook = [
    {
      id: cb(1), type: 'sale', amount: 3450,
      category: isHi ? 'नकद बिक्री' : 'Cash Sale', paymentMode: 'cash',
      note: isHi ? 'सुबह का गल्ला' : 'Morning counter sales',
      date: daysAgoIso(0, 12)
    },
    {
      id: cb(2), type: 'sale', amount: 1890,
      category: isHi ? 'UPI बिक्री' : 'UPI Sale', paymentMode: 'upi',
      note: 'QR payments',
      date: daysAgoIso(0, 14)
    },
    {
      id: cb(3), type: 'expense', amount: 450,
      category: isHi ? 'बिजली / चाय' : 'Utilities', paymentMode: 'cash',
      note: isHi ? 'चाय-नाश्ता + पानी' : 'Tea & snacks',
      date: daysAgoIso(0, 11)
    },
    {
      id: cb(4), type: 'sale', amount: 5200,
      category: isHi ? 'नकद बिक्री' : 'Cash Sale', paymentMode: 'cash',
      note: '',
      date: daysAgoIso(1, 19)
    },
    {
      id: cb(5), type: 'expense', amount: 1200,
      category: isHi ? 'किराया / ट्रांसपोर्ट' : 'Transport', paymentMode: 'cash',
      note: isHi ? 'ऑटो भाड़ा' : 'Auto delivery charge',
      date: daysAgoIso(1, 16)
    }
  ];

  const catalog = [
    {
      id: `mock-cat-${stamp}-1`,
      name: isHi ? 'गेहूँ (Wheat)' : 'Wheat',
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
      id: `mock-cat-${stamp}-2`,
      name: isHi ? 'बासमती चावल' : 'Basmati Rice',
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
      stockQty: 2600,
      lowStockAlert: 400,
      trackStock: true,
      favorite: true
    },
    {
      id: `mock-cat-${stamp}-3`,
      name: isHi ? 'चीनी (Sugar)' : 'Sugar',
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
      stockQty: 1400,
      lowStockAlert: 250,
      trackStock: true,
      favorite: true
    },
    {
      id: `mock-cat-${stamp}-4`,
      name: isHi ? 'चक्की आटा' : 'Chakki Atta',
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
      lowStockAlert: 250,
      trackStock: true,
      favorite: false
    }
  ];

  const sales = [
    {
      id: `mock-sale-${stamp}-1`,
      invoiceNo: 'INV-1001',
      date: daysAgoIso(0, 11),
      customerId: c(1),
      customerName: isHi ? 'रमेश पटेल' : 'Ramesh Patel',
      customerPhone: '9876543210',
      isBulk: true,
      items: [
        {
          id: `si-${stamp}-1`,
          catalogId: `mock-cat-${stamp}-1`,
          name: isHi ? 'गेहूँ (Wheat)' : 'Wheat',
          rawQty: 500,
          qty: 500,
          netQty: 500,
          unit: 'kg',
          priceUnit: 'kg',
          bagWeightKg: 50,
          tareWeightKg: 0,
          weightKg: 500,
          rate: 28,
          costPrice: 25,
          isBulk: true,
          discountType: 'none',
          discountValue: 0,
          discountAmt: 0,
          total: 14000,
          profit: 1500
        }
      ],
      totalWeightKg: 500,
      subtotal: 14000,
      discountType: 'none',
      discountValue: 0,
      discountAmt: 0,
      taxPct: 0,
      taxAmount: 0,
      extraCharges: 200,
      roundOff: 0,
      grandTotal: 14200,
      paidAmount: 6000,
      dueAmount: 8200,
      estimatedProfit: 1500,
      paymentStatus: 'partial',
      paymentMode: 'upi',
      note: isHi ? '10 बोरी (50kg) गेहूँ लोड' : '10 bags (50kg) wheat loaded',
      linkedTxIds: [],
      linkedCashbookId: null
    },
    {
      id: `mock-sale-${stamp}-2`,
      invoiceNo: 'INV-1002',
      date: daysAgoIso(0, 13),
      customerId: null,
      customerName: isHi ? 'कैश ग्राहक' : 'Walk-in Customer',
      customerPhone: '',
      isBulk: true,
      items: [
        {
          id: `si-${stamp}-2`,
          catalogId: `mock-cat-${stamp}-2`,
          name: isHi ? 'बासमती चावल' : 'Basmati Rice',
          rawQty: 1000,
          qty: 1000,
          netQty: 1000,
          unit: 'kg',
          priceUnit: 'kg',
          bagWeightKg: 50,
          tareWeightKg: 0,
          weightKg: 1000,
          rate: 60,
          costPrice: 54,
          isBulk: true,
          discountType: 'none',
          discountValue: 0,
          discountAmt: 0,
          total: 60000,
          profit: 6000
        }
      ],
      totalWeightKg: 1000,
      subtotal: 60000,
      discountType: 'flat',
      discountValue: 500,
      discountAmt: 500,
      taxPct: 0,
      taxAmount: 0,
      extraCharges: 400,
      roundOff: 0,
      grandTotal: 59900,
      paidAmount: 59900,
      dueAmount: 0,
      estimatedProfit: 5500,
      paymentStatus: 'paid',
      paymentMode: 'bank',
      note: isHi ? '1 टन होलसेल ऑर्डर' : '1 Ton wholesale order',
      linkedTxIds: [],
      linkedCashbookId: null
    }
  ];

  return {
    shop: null, // keep user's own shop profile intact!
    customers,
    transactions,
    cashbook,
    catalog,
    sales,
    counts: {
      customers: customers.length,
      transactions: transactions.length,
      cashbook: cashbook.length,
      catalog: catalog.length,
      sales: sales.length
    }
  };
};
