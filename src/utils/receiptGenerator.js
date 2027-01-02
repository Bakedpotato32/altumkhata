import { registerPlugin, Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { jsPDF } from 'jspdf';
import { formatCurrency, getUpiUri, sendDirectWhatsAppInvoice } from './whatsapp';
import { renderReceiptToDataUrl } from './receiptCanvas';

const DirectWhatsApp = registerPlugin('DirectWhatsApp');

/**
 * Sanitizes filenames so Android Filesystem & FileProvider never fail on
 * slashes, spaces, or percent-encoded Devanagari characters.
 */
export const sanitizeFilename = (name, suffix) => {
  const safeBase = String(name || 'customer')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 32);
  return `${safeBase || 'customer'}_${Date.now()}${suffix}`;
};

export const isUserCancelError = (err) => {
  const msg = String(err?.message || err || '').toLowerCase();
  return msg.includes('cancel') || msg.includes('abort') || msg.includes('dismiss');
};

const dataUrlToBlob = (dataUrl) => {
  const [header, base64] = String(dataUrl).split(',');
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
};

/**
 * Builds a clean WhatsApp caption that accurately reflects cleared, advance,
 * due, and latest-entry-slip states in the chosen receipt language.
 */
export const buildReceiptCaption = ({ model, customer, shop, lang = 'hi' }) => {
  const rLang = model?.rLang || lang || 'hi';
  const cName = model?.customer?.name || customer?.name || 'Customer';
  const cNick = model?.customer?.nickname || customer?.nickname || '';
  const greeting = cNick ? `${cName} (${cNick})` : cName;
  const shopName = model?.shop?.shopName || shop?.shopName || (rLang === 'hi' ? 'किराना स्टोर' : 'Store');
  const ownerName = model?.shop?.ownerName || shop?.ownerName || '';
  const shopPhone = model?.shop?.phone || shop?.phone || '';
  const upiId = model?.shop?.upiId || shop?.upiId || '';
  const due = model ? model.totals.due : Number(customer?.balance) || 0;
  const isCleared = due === 0;
  const isAdvance = due < 0;
  const dueAbs = formatCurrency(Math.abs(due));
  const upiLink = upiId && due > 0 ? getUpiUri({ upiId, shopName, amount: due }) : '';
  const note = model?.customNote || '';

  if (rLang === 'hi') {
    let statusLine = `💰 *कुल बाकी हिसाब: ${dueAbs}*`;
    if (isCleared) statusLine = `✅ *पूरा हिसाब क्लियर (₹0)*`;
    if (isAdvance) statusLine = `🟢 *एडवांस जमा: ${dueAbs}*`;

    let slipLine = '';
    if (model?.isLatestMode && model.latestSlip?.tx) {
      const ltx = model.latestSlip.tx;
      const dir = ltx.type === 'diya' ? 'उधार +' : 'जमा −';
      slipLine = `\n📝 *ताज़ा एंट्री:* ${ltx.tag} (${dir}${formatCurrency(ltx.amount)})`;
    }

    return (
      `🙏 *नमस्ते ${greeting} जी!*\n\n` +
      `🏪 *${shopName}* की ${model?.isLatestMode ? 'ताज़ा एंट्री स्लिप' : 'उधार खाता पर्ची'} संलग्न है।` +
      (model?.receiptNo ? ` (#${model.receiptNo})` : '') +
      slipLine +
      `\n${statusLine}\n` +
      (note ? `\n📌 _${note}_\n` : '') +
      (upiLink ? `\n💳 *ऑनलाइन UPI से तुरंत पे करें:*\n${upiLink}\n` : '') +
      `\nधन्यवाद! 🙏\n_${ownerName || shopName}${shopPhone ? ` (${shopPhone})` : ''}_`
    );
  }

  let statusLine = `💰 *Total Pending Due: ${dueAbs}*`;
  if (isCleared) statusLine = `✅ *All Settled (₹0 due)*`;
  if (isAdvance) statusLine = `🟢 *Advance Credit: ${dueAbs}*`;

  let slipLine = '';
  if (model?.isLatestMode && model.latestSlip?.tx) {
    const ltx = model.latestSlip.tx;
    const dir = ltx.type === 'diya' ? 'Credit +' : 'Paid −';
    slipLine = `\n📝 *Latest Entry:* ${ltx.tag} (${dir}${formatCurrency(ltx.amount)})`;
  }

  return (
    `🙏 *Hello ${greeting} ji!*\n\n` +
    `🏪 Attached is your ${model?.isLatestMode ? 'latest entry slip' : 'account statement'} from *${shopName}*.` +
    (model?.receiptNo ? ` (#${model.receiptNo})` : '') +
    slipLine +
    `\n${statusLine}\n` +
    (note ? `\n📌 _${note}_\n` : '') +
    (upiLink ? `\n💳 *Pay instantly via UPI:*\n${upiLink}\n` : '') +
    `\nThank you! 🙏\n_${ownerName || shopName}${shopPhone ? ` (${shopPhone})` : ''}_`
  );
};

export const generateReceiptImage = async ({ model, theme, qrCodeDataUrl = '' }) => {
  return renderReceiptToDataUrl({ model, theme, qrCodeDataUrl });
};

/**
 * Direct WhatsApp Image Dispatch with Safe Fallbacks
 */
export const exportReceiptImageAttachment = async ({
  model,
  theme,
  qrCodeDataUrl = '',
  filename,
  customer,
  shop,
  transactions = [],
  lang = 'hi'
}) => {
  const { dataUrl } = await generateReceiptImage({ model, theme, qrCodeDataUrl });
  const rLang = model?.rLang || lang;
  const caption = buildReceiptCaption({ model, customer, shop, lang: rLang });
  const rawBase64 = dataUrl.split(',')[1];
  const safeFilename = sanitizeFilename(model?.customer?.name || customer?.name || filename, '_Khata_Slip.png');

  if (Capacitor.isNativePlatform()) {
    const writeResult = await Filesystem.writeFile({
      path: safeFilename,
      data: rawBase64,
      directory: Directory.Cache
    });

    try {
      await DirectWhatsApp.shareImageToNumber({
        phone: model?.customer?.phone || customer?.phone || '',
        filePath: writeResult.uri,
        message: caption
      });
      return true;
    } catch (pluginErr) {
      console.warn('DirectWhatsApp plugin fallback:', pluginErr);
      try {
        await Share.share({
          title: `${model?.customer?.name || customer?.name || 'Customer'} - Khata Slip`,
          text: caption,
          files: [writeResult.uri],
          dialogTitle: rLang === 'hi' ? 'WhatsApp पर रसीद भेजें' : 'Share Receipt'
        });
        return true;
      } catch (shareErr) {
        if (isUserCancelError(shareErr)) return false;
        sendDirectWhatsAppInvoice({ customer, shop, transactions, lang: rLang });
        return true;
      }
    }
  }

  const blob = dataUrlToBlob(dataUrl);
  const file = new File([blob], safeFilename, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: `${model?.customer?.name || customer?.name || 'Customer'} - Khata Slip`,
        text: caption,
        files: [file]
      });
      return true;
    } catch (shareErr) {
      if (isUserCancelError(shareErr)) return false;
      throw shareErr;
    }
  }

  const link = document.createElement('a');
  link.download = safeFilename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
};

/**
 * Opens the system share sheet (Telegram, Email, Print, Save to Photos, etc.)
 */
export const shareReceiptAnyApp = async ({
  model,
  theme,
  qrCodeDataUrl = '',
  customer,
  shop,
  lang = 'hi'
}) => {
  const { dataUrl } = await generateReceiptImage({ model, theme, qrCodeDataUrl });
  const rLang = model?.rLang || lang;
  const caption = buildReceiptCaption({ model, customer, shop, lang: rLang });
  const rawBase64 = dataUrl.split(',')[1];
  const safeFilename = sanitizeFilename(model?.customer?.name || customer?.name, '_Khata_Slip.png');

  if (Capacitor.isNativePlatform()) {
    const writeResult = await Filesystem.writeFile({
      path: safeFilename,
      data: rawBase64,
      directory: Directory.Cache
    });
    try {
      await Share.share({
        title: `${model?.customer?.name || customer?.name || 'Customer'} - Khata Slip`,
        text: caption,
        files: [writeResult.uri],
        dialogTitle: rLang === 'hi' ? 'रसीद शेयर करें' : 'Share Receipt'
      });
      return true;
    } catch (shareErr) {
      if (isUserCancelError(shareErr)) return false;
      throw shareErr;
    }
  }

  const blob = dataUrlToBlob(dataUrl);
  const file = new File([blob], safeFilename, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: `${model?.customer?.name || customer?.name || 'Customer'} - Khata Slip`,
        text: caption,
        files: [file]
      });
      return true;
    } catch (shareErr) {
      if (isUserCancelError(shareErr)) return false;
      throw shareErr;
    }
  }

  const link = document.createElement('a');
  link.download = safeFilename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
};

export const downloadReceiptPng = async ({
  model,
  theme,
  qrCodeDataUrl = '',
  customer,
  shop,
  lang = 'hi'
}) => {
  const { dataUrl } = await generateReceiptImage({ model, theme, qrCodeDataUrl });
  const safeFilename = sanitizeFilename(model?.customer?.name || customer?.name, '_Khata_Slip.png');

  if (Capacitor.isNativePlatform()) {
    const rawBase64 = dataUrl.split(',')[1];
    try {
      await Filesystem.writeFile({
        path: safeFilename,
        data: rawBase64,
        directory: Directory.Documents
      });
      return { savedTo: 'Documents', filename: safeFilename };
    } catch {
      const writeResult = await Filesystem.writeFile({
        path: safeFilename,
        data: rawBase64,
        directory: Directory.Cache
      });
      await Share.share({
        title: safeFilename,
        files: [writeResult.uri],
        dialogTitle: (model?.rLang || lang) === 'hi' ? 'PNG सेव करें' : 'Save PNG'
      });
      return { savedTo: 'Share', filename: safeFilename };
    }
  }

  const link = document.createElement('a');
  link.download = safeFilename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return { savedTo: 'Download', filename: safeFilename };
};

export const exportReceiptPdf = async ({
  model,
  theme,
  qrCodeDataUrl = '',
  filename,
  customer,
  shop,
  lang = 'hi'
}) => {
  const { dataUrl, width, height } = await generateReceiptImage({ model, theme, qrCodeDataUrl });
  const rLang = model?.rLang || lang;
  const caption = buildReceiptCaption({ model, customer, shop, lang: rLang });
  const safeFilename = sanitizeFilename(model?.customer?.name || customer?.name || filename, '_Khata_Bill.pdf');

  const pdfW = Math.max(200, width);
  const pdfH = Math.max(200, height);

  const pdf = new jsPDF({
    orientation: pdfH >= pdfW ? 'portrait' : 'landscape',
    unit: 'px',
    format: [pdfW, pdfH]
  });

  pdf.addImage(dataUrl, 'PNG', 0, 0, pdfW, pdfH);

  if (Capacitor.isNativePlatform()) {
    const pdfBase64 = pdf.output('datauristring');
    const rawBase64 = pdfBase64.split(',')[1];
    const writeResult = await Filesystem.writeFile({
      path: safeFilename,
      data: rawBase64,
      directory: Directory.Cache
    });

    try {
      await Share.share({
        title: `${model?.customer?.name || customer?.name || 'Customer'} - PDF Receipt`,
        text: caption,
        files: [writeResult.uri],
        dialogTitle: rLang === 'hi' ? 'PDF रसीद शेयर करें' : 'Share PDF Receipt'
      });
      return true;
    } catch (shareErr) {
      if (isUserCancelError(shareErr)) return false;
      throw shareErr;
    }
  }

  pdf.save(safeFilename);
  return true;
};
