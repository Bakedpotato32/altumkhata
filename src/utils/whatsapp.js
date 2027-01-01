import { Capacitor } from '@capacitor/core';

export const formatCurrency = (val) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(val || 0);
};

export const normalizeWhatsAppPhone = (phone) => {
  let digits = (phone || '').replace(/[^0-9]/g, '');
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits.length === 10 ? `91${digits}` : digits;
};

/**
 * Reliable external link opener:
 * - On Capacitor Android APK: navigates main WebView URL so Bridge.launchIntent()
 *   dispatches ACTION_VIEW natively (avoids Android WebView popup-blocker drops).
 * - On Web: opens in a safe new tab.
 */
export const openExternalUrl = (url) => {
  if (!url) return;
  if (Capacitor.isNativePlatform()) {
    window.location.href = url;
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
};

export const getUpiUri = ({ upiId, shopName, amount }) => {
  const cleanUpi = encodeURIComponent((upiId || '').trim()).replace(/%40/g, '@');
  const cleanName = encodeURIComponent((shopName || 'Kirana Store').trim());
  const validAmount = Number(amount) || 0;
  const amountParam = validAmount > 0 ? `&am=${Math.round(validAmount * 100) / 100}` : '';
  return `upi://pay?pa=${cleanUpi}&pn=${cleanName}${amountParam}&cu=INR`;
};

const safeFormatDate = (value, locale, opts) => {
  const d = value ? new Date(value) : null;
  if (!d || Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(locale, opts);
};

/**
 * 1-Tap Get Help to Karan's Direct WhatsApp (7054937918)
 */
export const openKaranSupportChat = () => {
  const message = encodeURIComponent(
    '🙏 नमस्ते करण जी!\nमुझे AltumKhata ऐप के संबंध में सहायता / जानकारी चाहिए।'
  );
  openExternalUrl(`https://api.whatsapp.com/send?phone=917054937918&text=${message}`);
};

/**
 * Builds formatted digital invoice for 1-tap direct chat delivery
 */
export const buildItemizedWhatsAppBill = ({ customer, shop = {}, transactions = [], lang = 'hi' }) => {
  const balance = Number(customer?.balance) || 0;
  const greeting = customer?.nickname ? `${customer.name} (${customer.nickname})` : (customer?.name || '');
  const custTxs = transactions
    .filter((t) => t.customerId === customer?.id)
    .sort((a, b) => (new Date(b.date).getTime() || 0) - (new Date(a.date).getTime() || 0))
    .slice(0, 5);

  const upiLink = shop.upiId && balance > 0
    ? getUpiUri({ upiId: shop.upiId, shopName: shop.shopName, amount: balance })
    : '';

  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const todayStr = new Date().toLocaleDateString(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  const balanceLineHi =
    balance > 0
      ? `🔴 *कुल देय बाकी (Balance): ${formatCurrency(balance)}*\n`
      : balance < 0
      ? `🟢 *आपका एडवांस जमा: ${formatCurrency(Math.abs(balance))}*\n`
      : `🟢 *पूरा हिसाब क्लियर (₹0)*\n`;

  const balanceLineEn =
    balance > 0
      ? `🔴 *Total Balance Due: ${formatCurrency(balance)}*\n`
      : balance < 0
      ? `🟢 *Advance Credit: ${formatCurrency(Math.abs(balance))}*\n`
      : `🟢 *All Settled (₹0)*\n`;

  if (lang === 'hi') {
    let bill = `🧾 *${shop.shopName || 'किराना स्टोर'}*\n`;
    if (shop.address) bill += `📍 ${shop.address}\n`;
    if (shop.phone) bill += `📞 ${shop.phone}\n`;
    bill += `─────────────────────\n`;
    bill += `👤 *ग्राहक:* ${greeting}\n`;
    bill += `📅 *दिनांक:* ${todayStr}\n`;
    bill += `─────────────────────\n`;
    bill += `*हालिया हिसाब विवरण:*\n`;

    if (custTxs.length === 0) {
      bill += `• पुराना बकाया हिसाब\n`;
    } else {
      custTxs.forEach((tx) => {
        const txDate = safeFormatDate(tx.date, 'hi-IN', { day: '2-digit', month: 'short' });
        const sign = tx.type === 'diya' ? '(-) ' : '(+) ';
        bill += `• ${txDate ? `${txDate}: ` : ''}${tx.tag} ${sign}${formatCurrency(tx.amount)}\n`;
        if (tx.note) bill += `   _${tx.note}_\n`;
      });
    }

    bill += `─────────────────────\n`;
    bill += balanceLineHi;
    bill += `─────────────────────\n`;

    if (upiLink) {
      bill += `\n💳 *ऑनलाइन UPI से तुरंत भुगतान करें:*\n${upiLink}\n`;
    }

    bill += `\n🙏 *समय पर भुगतान कर खाता व्यवस्थित रखें।*\n_दुकानदार: ${shop.ownerName || ''}_\n\n_AltumKhata • Made by Karan with love 💕_`;
    return bill;
  }

  let bill = `🧾 *${shop.shopName || 'Store Receipt'}*\n`;
  if (shop.address) bill += `📍 ${shop.address}\n`;
  if (shop.phone) bill += `📞 ${shop.phone}\n`;
  bill += `─────────────────────\n`;
  bill += `👤 *Customer:* ${greeting}\n`;
  bill += `📅 *Date:* ${todayStr}\n`;
  bill += `─────────────────────\n`;
  bill += `*Recent Transactions:*\n`;

  if (custTxs.length === 0) {
    bill += `• Opening Balance\n`;
  } else {
    custTxs.forEach((tx) => {
      const txDate = safeFormatDate(tx.date, 'en-IN', { day: '2-digit', month: 'short' });
      const sign = tx.type === 'diya' ? '(-) ' : '(+) ';
      bill += `• ${txDate ? `${txDate}: ` : ''}${tx.tag} ${sign}${formatCurrency(tx.amount)}\n`;
      if (tx.note) bill += `   _${tx.note}_\n`;
    });
  }

  bill += `─────────────────────\n`;
  bill += balanceLineEn;
  bill += `─────────────────────\n`;

  if (upiLink) {
    bill += `\n💳 *Pay instantly via UPI:*\n${upiLink}\n`;
  }

  bill += `\n🙏 *Kindly settle the dues at your earliest convenience.*\n_Owner: ${shop.ownerName || ''}_\n\n_AltumKhata • Made by Karan with love 💕_`;
  return bill;
};

export const sendDirectWhatsAppInvoice = ({ customer, shop, transactions = [], lang = 'hi' }) => {
  const formattedPhone = normalizeWhatsAppPhone(customer?.phone);
  const message = buildItemizedWhatsAppBill({ customer, shop, transactions, lang });
  const encodedMsg = encodeURIComponent(message);

  const waUrl = formattedPhone
    ? `https://api.whatsapp.com/send?phone=${formattedPhone}&text=${encodedMsg}`
    : `https://api.whatsapp.com/send?text=${encodedMsg}`;

  openExternalUrl(waUrl);
};

export const sendWhatsAppReminder = ({ customer, shop = {}, mode = 'polite', lang = 'hi' }) => {
  const balance = Number(customer?.balance) || 0;
  if (balance <= 0) return;

  const formattedPhone = normalizeWhatsAppPhone(customer?.phone);
  const greeting = customer.nickname ? `${customer.name} (${customer.nickname})` : customer.name;
  const shopLabel = shop.shopName || (lang === 'hi' ? 'किराना स्टोर' : 'Store');

  const upiLink = shop.upiId
    ? getUpiUri({ upiId: shop.upiId, shopName: shop.shopName, amount: balance })
    : '';

  let message = '';
  if (lang === 'en') {
    if (mode === 'firm') {
      message =
        `⚠️ *Important Payment Reminder*\n\n` +
        `Hello *${greeting} ji*,\n` +
        `Your pending balance of *${formatCurrency(balance)}* at *${shopLabel}* is overdue.\n\n` +
        `Please clear it today so your credit account stays active.\n` +
        (upiLink ? `\n💳 *Pay via UPI:*\n${upiLink}\n` : '') +
        (shop.phone ? `\nContact: ${shop.phone}\n` : '') +
        `\n_AltumKhata • Made by Karan with love 💕_`;
    } else if (mode === 'festive') {
      message =
        `🌸 *Hello ${greeting} ji!*\n\n` +
        `Hope you are doing well. Your current balance at *${shopLabel}* is *${formatCurrency(balance)}*.\n\n` +
        `Kindly settle this month's account when convenient.\n` +
        (upiLink ? `\n💳 *Pay via UPI:*\n${upiLink}\n` : '') +
        `\nThank you! 🙏\n_${shop.ownerName || ''}_\n\n_AltumKhata • Made by Karan with love 💕_`;
    } else {
      message =
        `🙏 *Hello ${greeting} ji!*\n\n` +
        `🏪 Your pending balance at *${shopLabel}* is *${formatCurrency(balance)}*.\n\n` +
        `📦 Please pay whenever convenient.\n` +
        (upiLink ? `\n💳 *Pay instantly via UPI:*\n${upiLink}\n` : '') +
        `\nThank you! 🙏\n_${shop.ownerName || ''}${shop.phone ? ` (${shop.phone})` : ''}_\n\n_AltumKhata • Made by Karan with love 💕_`;
    }
  } else if (mode === 'firm') {
    message =
      `⚠️ *महत्वपूर्ण सूचना - बकाया हिसाब*\n\n` +
      `श्रीमान *${greeting} जी*,\n` +
      `*${shopLabel}* पर आपका कुल बाकी *${formatCurrency(balance)}* काफी समय से लंबित है।\n\n` +
      `कृपया आज ही भुगतान कर खाता व्यवस्थित करें ताकि भविष्य की उधारी सेवा बाधित न हो।\n` +
      (upiLink ? `\n💳 *UPI भुगतान लिंक:* \n${upiLink}\n` : '') +
      `\nसंपर्क: ${shop.phone || ''}\n\n_AltumKhata • Made by Karan with love 💕_`;
  } else if (mode === 'festive') {
    message =
      `🌸 *नमस्ते ${greeting} जी!*\n\n` +
      `आशा है आप सकुशल हैं। *${shopLabel}* पर आपका चालू बाकी *${formatCurrency(balance)}* है।\n\n` +
      `महीने का हिसाब चुकता करने हेतु समय निकालें।\n` +
      (upiLink ? `\n💳 *UPI भुगतान:* \n${upiLink}\n` : '') +
      `\nधन्यवाद! 🙏\n_${shop.ownerName || ''}_\n\n_AltumKhata • Made by Karan with love 💕_`;
  } else {
    message =
      `🙏 *नमस्ते ${greeting} जी!*\n\n` +
      `🏪 *${shopLabel}* पर आपका कुल बाकी हिसाब *${formatCurrency(balance)}* है।\n\n` +
      `📦 कृपया सुविधानुसार भुगतान करने की कृपा करें।\n` +
      (upiLink ? `\n💳 *ऑनलाइन UPI से तुरंत पे करें:* \n${upiLink}\n` : '') +
      `\nधन्यवाद! 🙏\n_दुकानदार: ${shop.ownerName || ''}${shop.phone ? ` (${shop.phone})` : ''}_\n\n_AltumKhata • Made by Karan with love 💕_`;
  }

  const encodedMsg = encodeURIComponent(message);
  const waUrl = formattedPhone
    ? `https://api.whatsapp.com/send?phone=${formattedPhone}&text=${encodedMsg}`
    : `https://api.whatsapp.com/send?text=${encodedMsg}`;

  openExternalUrl(waUrl);
};

export const dialPhone = (phone) => {
  const clean = (phone || '').replace(/[^0-9+]/g, '');
  if (!clean) return;
  window.location.href = `tel:${clean}`;
};
