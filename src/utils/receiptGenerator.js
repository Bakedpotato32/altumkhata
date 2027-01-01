import { registerPlugin, Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { domToPng } from 'modern-screenshot';
import { jsPDF } from 'jspdf';
import { formatCurrency, getUpiUri, sendDirectWhatsAppInvoice } from './whatsapp';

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

export const buildReceiptCaption = ({ customer, shop, lang = 'hi' }) => {
  if (!customer) return 'AltumKhata Digital Receipt';
  const balance = Number(customer.balance) || 0;
  const greeting = customer.nickname ? `${customer.name} (${customer.nickname})` : customer.name;
  const upiLink =
    shop?.upiId && balance > 0
      ? getUpiUri({ upiId: shop.upiId, shopName: shop.shopName, amount: balance })
      : '';

  if (lang === 'hi') {
    return (
      `🙏 *नमस्ते ${greeting} जी!*\n\n` +
      `🏪 *${shop?.shopName || 'किराना स्टोर'}* की उधार खाता पर्ची संलग्न है।\n` +
      `💰 *कुल बाकी हिसाब: ${formatCurrency(balance)}*\n` +
      (upiLink ? `\n💳 *ऑनलाइन UPI से तुरंत पे करें:*\n${upiLink}\n` : '') +
      `\nधन्यवाद! 🙏\n_दुकानदार: ${shop?.ownerName || ''}${shop?.phone ? ` (${shop.phone})` : ''}_`
    );
  }

  return (
    `🙏 *Hello ${greeting} ji!*\n\n` +
    `🏪 Attached is your credit receipt slip from *${shop?.shopName || 'Store'}*.\n` +
    `💰 *Total Pending Due: ${formatCurrency(balance)}*\n` +
    (upiLink ? `\n💳 *Pay instantly via UPI:*\n${upiLink}\n` : '') +
    `\nThank you! 🙏\n_Store Owner: ${shop?.ownerName || ''}${shop?.phone ? ` (${shop.phone})` : ''}_`
  );
};

export const captureCanvasToDataUrl = async (canvasElementId) => {
  const node = document.getElementById(canvasElementId);
  if (!node) throw new Error('Receipt canvas element not found');

  const dataUrl = await domToPng(node, {
    scale: 2,
    backgroundColor: '#ffffff',
    quality: 0.95,
    font: false,
    timeout: 5000
  });

  if (!dataUrl || !dataUrl.startsWith('data:image/')) {
    throw new Error('Could not render receipt image');
  }
  return dataUrl;
};

/**
 * Direct WhatsApp Image Dispatch with Safe Fallbacks
 */
export const exportReceiptImageAttachment = async ({
  canvasElementId = 'virtual-receipt-canvas',
  filename,
  customer,
  shop,
  transactions = [],
  lang = 'hi'
}) => {
  const dataUrl = await captureCanvasToDataUrl(canvasElementId);
  const caption = buildReceiptCaption({ customer, shop, lang });
  const rawBase64 = dataUrl.split(',')[1];
  const safeFilename = sanitizeFilename(customer?.name || filename, '_Khata_Slip.png');

  if (Capacitor.isNativePlatform()) {
    const writeResult = await Filesystem.writeFile({
      path: safeFilename,
      data: rawBase64,
      directory: Directory.Cache
    });

    try {
      await DirectWhatsApp.shareImageToNumber({
        phone: customer?.phone || '',
        filePath: writeResult.uri,
        message: caption
      });
      return true;
    } catch (pluginErr) {
      console.warn('DirectWhatsApp plugin fallback:', pluginErr);
      try {
        await Share.share({
          title: `${customer?.name || 'Customer'} - Khata Slip`,
          text: caption,
          files: [writeResult.uri],
          dialogTitle: lang === 'hi' ? 'WhatsApp पर रसीद भेजें' : 'Share Receipt'
        });
        return true;
      } catch (shareErr) {
        if (isUserCancelError(shareErr)) {
          return false;
        }
        sendDirectWhatsAppInvoice({ customer, shop, transactions, lang });
        return true;
      }
    }
  }

  const blob = dataUrlToBlob(dataUrl);
  const file = new File([blob], safeFilename, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: `${customer?.name || 'Customer'} - Khata Slip`,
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

export const exportReceiptPdf = async ({
  canvasElementId = 'virtual-receipt-canvas',
  filename,
  customer,
  shop,
  lang = 'hi'
}) => {
  const dataUrl = await captureCanvasToDataUrl(canvasElementId);
  const caption = buildReceiptCaption({ customer, shop, lang });
  const safeFilename = sanitizeFilename(customer?.name || filename, '_Khata_Bill.pdf');

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to decode receipt image for PDF'));
    el.src = dataUrl;
  });

  const width = Math.max(200, img.width / 2);
  const height = Math.max(200, img.height / 2);

  const pdf = new jsPDF({
    orientation: height >= width ? 'portrait' : 'landscape',
    unit: 'px',
    format: [width, height]
  });

  pdf.addImage(dataUrl, 'PNG', 0, 0, width, height);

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
        title: `${customer?.name || 'Customer'} - PDF Receipt`,
        text: caption,
        files: [writeResult.uri],
        dialogTitle: lang === 'hi' ? 'PDF रसीद शेयर करें' : 'Share PDF Receipt'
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
