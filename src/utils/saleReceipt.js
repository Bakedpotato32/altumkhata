import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { jsPDF } from 'jspdf';
import { getUpiUri, openExternalUrl, normalizeWhatsAppPhone } from './whatsapp';
import { formatQtyNumber, formatWeightSummary, getUnitLabel } from './units';
import {
  PERMANENT_WATERMARK,
  PERMANENT_WATERMARK_EMOJI,
  DEFAULT_RECEIPT_PREFS,
  mergeReceiptPrefs,
  resolveReceiptTheme,
  formatReceiptMoney,
  getQrSizeSpec,
  resolveStampText
} from './receiptModel';
import { sanitizeFilename, isUserCancelError } from './receiptGenerator';

const LOGICAL_WIDTH = 840;

const roundRect = (ctx, x, y, w, h, r) => {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
};

const drawLine = (ctx, x1, x2, y, color, dash = false) => {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  if (dash) ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
};

const drawBox = (ctx, x, y, w, h, r, fill, stroke, lw = 1, dash = false) => {
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    if (dash) ctx.setLineDash([6, 4]);
    ctx.stroke();
  }
  ctx.restore();
};

const drawScanCorners = (ctx, x, y, w, h, len, color) => {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y + len); ctx.lineTo(x, y); ctx.lineTo(x + len, y);
  ctx.moveTo(x + w - len, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + len);
  ctx.moveTo(x, y + h - len); ctx.lineTo(x, y + h); ctx.lineTo(x + len, y + h);
  ctx.moveTo(x + w - len, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - len);
  ctx.stroke();
  ctx.restore();
};

const drawStampBadge = (ctx, text, cx, cy, isDark, isMono, font) => {
  if (!text) return;
  const isPaid = text === 'PAID' || text === 'VERIFIED';
  const color = isMono ? '#09090b' : isPaid ? (isDark ? '#34d399' : '#059669') : isDark ? '#fb7185' : '#e11d48';
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.11);
  ctx.font = `900 14px ${font}`;
  const tw = ctx.measureText(text).width + 26;
  drawBox(ctx, -tw / 2, -14, tw, 28, 6, null, color, 2.5);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 1);
  ctx.restore();
};

const loadImg = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const t = setTimeout(() => resolve(null), 1500);
    img.onload = () => { clearTimeout(t); resolve(img); };
    img.onerror = () => { clearTimeout(t); resolve(null); };
    img.src = src;
  });

const dataUrlToBlob = (dataUrl) => {
  const [header, base64] = String(dataUrl).split(',');
  const mime = (header.match(/data:([^;]+)/) || [])[1] || 'image/png';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
};

/**
 * Minimal, human-friendly WhatsApp bill text.
 */
export const buildSaleWhatsAppText = ({ sale, shop = {}, lang = 'hi', qrAmountOverride = null, prefs = DEFAULT_RECEIPT_PREFS }) => {
  const p = mergeReceiptPrefs(prefs);
  const isHi = lang === 'hi';
  const fmt = (v) => formatReceiptMoney(v, p.currencyStyle);
  const dateStr = new Date(sale.date || Date.now()).toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  const totalW = p.showWeightSummary ? formatWeightSummary(sale.totalWeightKg || 0, lang) : '';
  const customerLabel = sale.customerName || (isHi ? 'कैश ग्राहक' : 'Walk-in Customer');
  const payTarget = qrAmountOverride != null ? qrAmountOverride : (sale.dueAmount > 0 ? sale.dueAmount : 0);
  const upiLink = shop.upiId && payTarget > 0
    ? getUpiUri({ upiId: shop.upiId, shopName: shop.shopName, amount: payTarget })
    : '';

  let msg = `*${shop.shopName || (isHi ? 'मेरी दुकान' : 'My Store')}*\n`;
  if (p.badgeText) msg += `_${p.badgeText}_\n`;
  if (shop.phone && p.showShopInfo) msg += `${shop.phone}\n`;
  msg += `${sale.invoiceNo} • ${dateStr}\n`;
  msg += `${customerLabel}\n\n`;

  (sale.items || []).forEach((it) => {
    const u = getUnitLabel(it.unit || 'pcs', lang);
    const pu = getUnitLabel(it.priceUnit || it.unit || 'pcs', lang);
    const qv = it.netQty != null ? it.netQty : it.qty;
    msg += `• ${it.name} (${formatQtyNumber(qv)} ${u}) — *${fmt(it.total)}*\n`;
    if (it.priceMode !== 'total') {
      msg += `  ${fmt(it.rate)}/${pu}\n`;
    }
    if (p.showDiscountBreakdown && it.discountAmt > 0) msg += `  ${isHi ? 'छूट' : 'Disc'}: −${fmt(it.discountAmt)}\n`;
  });

  msg += `\n`;
  if (totalW) msg += `${isHi ? 'कुल वज़न' : 'Total Weight'}: ${totalW}\n`;
  if (p.showDiscountBreakdown && sale.discountAmt > 0) msg += `${isHi ? 'बिल छूट' : 'Discount'}: −${fmt(sale.discountAmt)}\n`;
  if (sale.taxAmount > 0) msg += `GST (${sale.taxPct}%): +${fmt(sale.taxAmount)}\n`;
  if (sale.extraCharges > 0) msg += `${isHi ? 'अन्य चार्ज' : 'Extra'}: +${fmt(sale.extraCharges)}\n`;
  msg += `*${isHi ? 'कुल बिल' : 'Total'}: ${fmt(sale.grandTotal)}*\n`;

  if (sale.paidAmount > 0) msg += `${isHi ? 'मिला' : 'Paid'} (${String(sale.paymentMode || 'cash').toUpperCase()}): ${fmt(sale.paidAmount)}\n`;
  if (sale.dueAmount > 0) msg += `*${isHi ? 'उधारी (बाकी)' : 'Balance Due'}: ${fmt(sale.dueAmount)}*\n`;
  if (sale.customerId && typeof sale.newBalance === 'number') {
    msg += `${isHi ? 'खाता बैलेंस' : 'Account Balance'}: ${fmt(sale.previousBalance || 0)} → *${fmt(sale.newBalance)}*\n`;
  }
  if (upiLink) msg += `\n${p.qrCaption || (isHi ? 'UPI से पे करें' : 'Pay via UPI')} (${fmt(payTarget)}):\n${upiLink}\n`;
  msg += `\n${shop.billFooter || (isHi ? 'थैंक यू, फिर आना!' : 'Thank you!')}\n_${PERMANENT_WATERMARK_EMOJI}_`;
  return msg;
};

export const shareSaleWhatsAppText = ({ sale, shop, lang = 'hi', qrAmountOverride = null, prefs = DEFAULT_RECEIPT_PREFS }) => {
  const phone = normalizeWhatsAppPhone(sale.customerPhone);
  const text = encodeURIComponent(buildSaleWhatsAppText({ sale, shop, lang, qrAmountOverride, prefs }));
  const url = phone
    ? `https://api.whatsapp.com/send?phone=${phone}&text=${text}`
    : `https://api.whatsapp.com/send?text=${text}`;
  openExternalUrl(url);
};

/**
 * Sale Receipt Studio v3 — Renders all 8 minimal styles, 6 accents,
 * 3 QR sizes (Compact/Large/XL Poster), 3 QR frames, Header Align, Font Vibe,
 * Stamp Seal, Custom Badge, Currency Style, Signature, and more.
 */
export const renderSaleReceiptDataUrl = async ({
  sale,
  shop = {},
  qrCodeDataUrl = '',
  qrTargetAmount = null,
  lang = 'hi',
  style = 'minimal',
  prefs = DEFAULT_RECEIPT_PREFS,
  customFooter = '',
  customNote = ''
}) => {
  const p = mergeReceiptPrefs(prefs);
  const theme = resolveReceiptTheme(style, p.accent, p);
  const isHi = lang === 'hi';
  const isSharp = p.corners === 'sharp';
  const isCentered = p.headerAlign === 'centered';
  const dash = Boolean(theme.isThermal);
  const font = theme.fontFamily;
  const fmt = (v) => formatReceiptMoney(v, p.currencyStyle);
  const qrSpec = getQrSizeSpec(p.qrSize);

  const items = Array.isArray(sale.items) ? sale.items : [];
  const totalW = p.showWeightSummary ? formatWeightSummary(sale.totalWeightKg || 0, lang) : '';
  const qrImg = p.showQr && qrCodeDataUrl ? await loadImg(qrCodeDataUrl) : null;
  const logoImg = p.showShopLogo && shop?.logo ? await loadImg(shop.logo) : null;

  const displayQrAmt = qrTargetAmount != null ? qrTargetAmount : sale.dueAmount;
  const showQr = Boolean(qrImg) && displayQrAmt > 0;
  const hasPrevNew = Boolean(sale.customerId && typeof sale.newBalance === 'number' && sale.previousBalance > 0);
  const stampText = resolveStampText(p.stamp, sale.dueAmount > 0);
  const noteText = (customNote || '').trim() || sale.note || '';
  const footerText = (customFooter || '').trim() || shop.billFooter || (isHi ? 'थैंक यू, फिर आना!' : 'Thank you for your business!');
  const qrCaption = (p.qrCaption || '').trim() || (isHi ? 'स्कैन करके Pay करें' : 'Scan & Pay');

  const pad = 34;
  const inner = p.density === 'compact' ? 32 : 44;
  const sheetW = LOGICAL_WIDTH - pad * 2;
  const contentW = sheetW - inner * 2;

  const hasBadge = Boolean(p.badgeText);
  const topH = isCentered
    ? (logoImg ? 64 : 0) + (hasBadge ? 26 : 0) + 56 + 26
    : Math.max(logoImg ? 60 : 52, hasBadge ? 74 : 58) + 14;
  const heroH = 148;
  const itemHeights = items.map((it) => ((p.showDiscountBreakdown && it.discountAmt > 0) || it.tareWeightKg > 0 ? 78 : 60));
  const itemsH = 34 + itemHeights.reduce((a, b) => a + b, 0);
  const extraRowCount =
    (totalW ? 1 : 0) +
    (p.showDiscountBreakdown && sale.discountAmt > 0 ? 1 : 0) +
    (sale.taxAmount > 0 ? 1 : 0) +
    (sale.extraCharges > 0 ? 1 : 0) +
    (sale.roundOff ? 1 : 0) +
    (sale.paidAmount > 0 && sale.dueAmount > 0 ? 1 : 0) +
    (hasPrevNew ? 1 : 0);
  const totalsH = 44 + extraRowCount * 30 + 24;
  const noteH = noteText ? 44 : 0;
  const framePad = p.qrFrame === 'clean' ? 0 : 18;
  const qrBoxSize = qrSpec.canvasPx + framePad * 2;
  const qrBlockH = showQr ? 30 + qrBoxSize + 24 + 32 + (p.showUpiId ? 24 : 0) + (p.showAppsLine ? 22 : 0) + 12 : 76;
  const sigH = p.showSignature ? 72 : 0;
  const footerH = 74;

  const totalH = pad * 2 + (theme.topBar ? 14 : 0) + inner * 2 + topH + heroH + itemsH + totalsH + noteH + qrBlockH + sigH + footerH;

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = LOGICAL_WIDTH * scale;
  canvas.height = totalH * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  const bg = ctx.createLinearGradient(0, 0, LOGICAL_WIDTH, totalH);
  theme.pageStops.forEach((c, i) => bg.addColorStop(i / Math.max(1, theme.pageStops.length - 1), c));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, totalH);

  const radius = theme.isThermal ? 10 : isSharp ? 12 : 30;
  ctx.save();
  if (!theme.isMono) {
    ctx.shadowColor = theme.isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.09)';
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 12;
  }
  drawBox(ctx, pad, pad, sheetW, totalH - pad * 2, radius, theme.cardBg, theme.cardBorder, theme.cardBorderWidth, dash);
  ctx.restore();

  if (theme.topBar) {
    ctx.save();
    roundRect(ctx, pad, pad, sheetW, totalH - pad * 2, radius);
    ctx.clip();
    const tb = ctx.createLinearGradient(pad, 0, pad + sheetW, 0);
    tb.addColorStop(0, theme.isEditorial ? '#b48341' : theme.accent);
    tb.addColorStop(1, theme.isEditorial ? '#d6b274' : theme.isMint ? '#0d9488' : theme.isDark ? '#a78bfa' : theme.accent);
    ctx.fillStyle = tb;
    ctx.fillRect(pad, pad, sheetW, 9);
    ctx.restore();
  }

  const x = pad + inner;
  let y = pad + (theme.topBar ? 14 : 0) + inner;

  const dateObj = new Date(sale.date || Date.now());
  const dateStr = dateObj.toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = dateObj.toLocaleTimeString(isHi ? 'hi-IN' : 'en-IN', { hour: '2-digit', minute: '2-digit' });
  const metaRight = `${dateStr}${p.showTime ? ` • ${timeStr}` : ''}`;

  // 1. Header
  if (isCentered) {
    let hy = y;
    if (logoImg) {
      ctx.save();
      roundRect(ctx, x + contentW / 2 - 28, hy, 56, 56, isSharp ? 8 : 14);
      ctx.clip();
      ctx.drawImage(logoImg, x + contentW / 2 - 28, hy, 56, 56);
      ctx.restore();
      hy += 66;
    }
    if (hasBadge) {
      ctx.font = `800 11.5px ${font}`;
      const bw = ctx.measureText(p.badgeText).width + 24;
      drawBox(ctx, x + (contentW - bw) / 2, hy, bw, 22, 999, theme.accentSoft);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = theme.accent;
      ctx.fillText(p.badgeText.toUpperCase(), x + contentW / 2, hy + 11);
      hy += 30;
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = theme.ink;
    ctx.font = `800 24px ${font}`;
    ctx.fillText(shop.shopName || (isHi ? 'मेरी दुकान' : 'My Store'), x + contentW / 2, hy);
    hy += 30;
    if (p.showShopInfo && (shop.phone || shop.address)) {
      ctx.fillStyle = theme.muted; ctx.font = `600 13px ${font}`;
      ctx.fillText([shop.phone, shop.address].filter(Boolean).join(' • '), x + contentW / 2, hy);
      hy += 22;
    }
    ctx.fillStyle = theme.muted; ctx.font = `600 12.5px ${font}`;
    ctx.fillText([p.showReceiptNo ? sale.invoiceNo : '', metaRight].filter(Boolean).join('  •  '), x + contentW / 2, hy);
  } else {
    let tx = x;
    let ty = y;
    if (logoImg) {
      ctx.save();
      roundRect(ctx, x, y + 2, 54, 54, isSharp ? 8 : 14);
      ctx.clip();
      ctx.drawImage(logoImg, x, y + 2, 54, 54);
      ctx.restore();
      tx += 68;
    }
    if (hasBadge) {
      ctx.font = `800 11px ${font}`;
      const bw = ctx.measureText(p.badgeText).width + 20;
      drawBox(ctx, tx, ty, bw, 20, 999, theme.accentSoft);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = theme.accent;
      ctx.fillText(p.badgeText.toUpperCase(), tx + bw / 2, ty + 10);
      ty += 25;
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = theme.ink;
    ctx.font = `800 22px ${font}`;
    ctx.fillText(shop.shopName || (isHi ? 'मेरी दुकान' : 'My Store'), tx, ty + 2);
    if (p.showShopInfo && (shop.phone || shop.address)) {
      ctx.fillStyle = theme.muted; ctx.font = `600 13px ${font}`;
      ctx.fillText([shop.phone, shop.address].filter(Boolean).join(' • '), tx, ty + 30);
    }
    ctx.textAlign = 'right';
    if (p.showReceiptNo) {
      ctx.fillStyle = theme.ink; ctx.font = `800 14px ${font}`;
      ctx.fillText(sale.invoiceNo || 'INV-0001', x + contentW, y + 6);
    }
    ctx.fillStyle = theme.muted; ctx.font = `600 12.5px ${font}`;
    ctx.fillText(metaRight, x + contentW, y + 29);
  }
  y += topH;
  drawLine(ctx, x, x + contentW, y, theme.hairline, dash);
  y += 22;

  // 2. Hero Amount + Optional Stamp
  if (stampText) {
    drawStampBadge(ctx, stampText, x + contentW - 64, y + 24, theme.isDark, theme.isMono, font);
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillStyle = sale.dueAmount > 0 ? theme.dueColor : theme.paidColor;
  ctx.font = `800 13px ${font}`;
  ctx.fillText((sale.dueAmount > 0 ? (isHi ? 'बाकी देना है' : 'BALANCE DUE') : (isHi ? 'पूरा भुगतान प्राप्त' : 'PAID IN FULL')).toUpperCase(), x + contentW / 2, y + 4);
  ctx.fillStyle = theme.ink; ctx.font = `900 58px ${font}`;
  ctx.fillText(fmt(sale.dueAmount > 0 ? sale.dueAmount : sale.grandTotal), x + contentW / 2, y + 26);
  ctx.fillStyle = theme.muted; ctx.font = `600 15px ${font}`;
  ctx.fillText(`${sale.customerName || (isHi ? 'कैश ग्राहक' : 'Walk-in Customer')}${sale.customerPhone ? ` • ${sale.customerPhone}` : ''}`, x + contentW / 2, y + 100);
  y += heroH - 22;
  drawLine(ctx, x, x + contentW, y, theme.hairline, dash);
  y += 22;

  // 3. Items
  ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = theme.muted; ctx.font = `700 11.5px ${font}`;
  ctx.fillText(isHi ? 'सामान' : 'ITEM', x, y);
  ctx.textAlign = 'right'; ctx.fillText(isHi ? 'कीमत' : 'AMOUNT', x + contentW, y);
  y += 24;

  items.forEach((it, idx) => {
    const rh = itemHeights[idx];
    const u = getUnitLabel(it.unit || 'pcs', lang);
    const pu = getUnitLabel(it.priceUnit || it.unit || 'pcs', lang);
    const qv = it.netQty != null ? it.netQty : it.qty;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = theme.ink; ctx.font = `700 17px ${font}`;
    ctx.fillText(it.name, x, y + 8);
    ctx.fillStyle = theme.muted; ctx.font = `500 13.5px ${font}`;
    ctx.fillText(it.priceMode === 'total' ? `${formatQtyNumber(qv)} ${u}` : `${formatQtyNumber(qv)} ${u} × ${fmt(it.rate)}/${pu}`, x, y + 32);
    if ((p.showDiscountBreakdown && it.discountAmt > 0) || it.tareWeightKg > 0) {
      ctx.fillStyle = it.discountAmt > 0 ? theme.paidColor : '#b45309';
      ctx.font = `600 12px ${font}`;
      const bits = [];
      if (it.tareWeightKg > 0) bits.push(`Tare −${formatQtyNumber(it.tareWeightKg)}kg`);
      if (p.showDiscountBreakdown && it.discountAmt > 0) bits.push(`${isHi ? 'छूट' : 'Disc'} −${fmt(it.discountAmt)}`);
      ctx.fillText(bits.join(' • '), x, y + 52);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = theme.ink; ctx.font = `800 19px ${font}`;
    ctx.fillText(fmt(it.total), x + contentW, y + rh / 2 - 4);
    y += rh;
    if (idx < items.length - 1) drawLine(ctx, x, x + contentW, y, theme.hairline, dash);
  });

  y += 12; drawLine(ctx, x, x + contentW, y, theme.hairline, dash); y += 18;

  // 4. Totals
  const addRow = (lbl, val, col = theme.muted, bold = false) => {
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = bold ? theme.ink : col;
    ctx.font = `${bold ? '800' : '600'} 14.5px ${font}`; ctx.fillText(lbl, x, y + 10);
    ctx.textAlign = 'right'; ctx.fillStyle = col; ctx.font = `${bold ? '800' : '700'} 15px ${font}`;
    ctx.fillText(val, x + contentW, y + 10); y += 30;
  };
  if (totalW) addRow(isHi ? 'कुल वज़न' : 'Total Weight', totalW, theme.ink);
  if (p.showDiscountBreakdown && sale.discountAmt > 0) addRow(isHi ? 'बिल छूट' : 'Discount', `−${fmt(sale.discountAmt)}`, theme.paidColor);
  if (sale.taxAmount > 0) addRow(`GST (${sale.taxPct}%)`, `+${fmt(sale.taxAmount)}`);
  if (sale.extraCharges > 0) addRow(isHi ? 'अन्य चार्ज' : 'Extra Charges', `+${fmt(sale.extraCharges)}`);
  if (sale.roundOff) addRow(isHi ? 'राउंड ऑफ' : 'Round Off', `${sale.roundOff > 0 ? '+' : ''}${fmt(sale.roundOff)}`);
  addRow(isHi ? 'कुल बिल' : 'Total Bill', fmt(sale.grandTotal), theme.ink, true);
  if (sale.paidAmount > 0 && sale.dueAmount > 0) {
    addRow(isHi ? `मिला (${String(sale.paymentMode || 'cash').toUpperCase()})` : `Paid (${String(sale.paymentMode || 'cash').toUpperCase()})`, `−${fmt(sale.paidAmount)}`, theme.paidColor, true);
  }
  if (hasPrevNew) {
    addRow(isHi ? 'खाता बैलेंस (पुराना → नया)' : 'Udhari (Old → New)', `${fmt(sale.previousBalance || 0)} → ${fmt(sale.newBalance)}`, theme.accent);
  }

  y += 14;
  if (noteText) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = theme.muted; ctx.font = `600 13.5px ${font}`;
    ctx.fillText(`“${noteText}”`, x + contentW / 2, y + 14);
    y += noteH;
  }

  // 5. Big Customizable QR
  if (showQr) {
    drawLine(ctx, x, x + contentW, y, theme.hairline, true); y += 28;
    const qx = x + (contentW - qrBoxSize) / 2;
    if (p.qrFrame === 'halo') drawBox(ctx, qx, y, qrBoxSize, qrBoxSize, isSharp ? 12 : 34, theme.qrHaloBg);
    const ix = qx + framePad; const iy = y + framePad;
    drawBox(ctx, ix, iy, qrSpec.canvasPx, qrSpec.canvasPx, isSharp ? 8 : 24, '#ffffff', p.qrFrame === 'clean' ? (theme.isMono ? '#09090b' : 'rgba(15,23,42,0.14)') : null, theme.isMono ? 2.5 : 1.5);
    ctx.drawImage(qrImg, ix + 16, iy + 16, qrSpec.canvasPx - 32, qrSpec.canvasPx - 32);
    if (p.qrFrame === 'corners') drawScanCorners(ctx, qx + 2, y + 2, qrBoxSize - 4, qrBoxSize - 4, 28, theme.isMono ? '#09090b' : theme.accent);
    y += qrBoxSize + 24;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = theme.ink; ctx.font = `800 22px ${font}`;
    ctx.fillText(`${qrCaption}  ${fmt(displayQrAmt)}`, x + contentW / 2, y);
    let cy = y + 32;
    if (p.showUpiId && shop.upiId) {
      ctx.fillStyle = theme.isMono ? '#09090b' : theme.accent; ctx.font = `700 14px ${font}`;
      ctx.fillText(shop.upiId, x + contentW / 2, cy); cy += 24;
    }
    if (p.showAppsLine) {
      ctx.fillStyle = theme.muted; ctx.font = `600 12px ${font}`;
      ctx.fillText('GPay • PhonePe • Paytm • BHIM', x + contentW / 2, cy);
    }
    y += 32 + (p.showUpiId ? 24 : 0) + (p.showAppsLine ? 22 : 0) + 12;
  } else {
    drawLine(ctx, x, x + contentW, y, theme.hairline, true); y += 22;
    drawBox(ctx, x + contentW / 2 - 132, y, 264, 44, 999, theme.isMono ? '#f4f4f5' : theme.isDark ? 'rgba(16,185,129,0.16)' : '#ecfdf5', theme.paidColor, 1.5);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = theme.paidColor; ctx.font = `800 15px ${font}`;
    ctx.fillText(isHi ? '✓ पूरा भुगतान प्राप्त' : '✓ PAID IN FULL', x + contentW / 2, y + 22);
    y += 54;
  }

  if (p.showSignature) {
    drawLine(ctx, x + contentW - 220, x + contentW, y + 36, theme.muted);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = theme.muted; ctx.font = `600 12px ${font}`;
    ctx.fillText(isHi ? 'दुकानदार हस्ताक्षर' : 'Authorized Signature', x + contentW - 110, y + 44);
    y += 72;
  }

  // 6. Footer
  ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = theme.ink; ctx.font = `700 14px ${font}`;
  ctx.fillText(footerText, x + contentW / 2, y + 12);
  ctx.fillStyle = theme.watermarkColor; ctx.font = `600 12px ${font}`;
  ctx.fillText(PERMANENT_WATERMARK, x + contentW / 2, y + 38);

  return { dataUrl: canvas.toDataURL('image/png'), width: LOGICAL_WIDTH, height: totalH };
};

export const shareSaleReceiptPng = async (opts) => {
  const { dataUrl } = await renderSaleReceiptDataUrl(opts);
  const text = buildSaleWhatsAppText({ sale: opts.sale, shop: opts.shop, lang: opts.lang, qrAmountOverride: opts.qrTargetAmount, prefs: opts.prefs });
  const safeName = sanitizeFilename(opts.sale.invoiceNo || opts.sale.customerName || 'Bill', '_Bill.png');

  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({ path: safeName, data: dataUrl.split(',')[1], directory: Directory.Cache });
    try {
      await Share.share({ title: opts.sale.invoiceNo, text, files: [written.uri], dialogTitle: opts.lang === 'hi' ? 'बिल शेयर करें' : 'Share Bill' });
      return true;
    } catch (err) {
      if (isUserCancelError(err)) return false;
      throw err;
    }
  }
  const blob = dataUrlToBlob(dataUrl);
  const file = new File([blob], safeName, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ title: opts.sale.invoiceNo, text, files: [file] });
      return true;
    } catch (err) {
      if (isUserCancelError(err)) return false;
      throw err;
    }
  }
  const a = document.createElement('a'); a.download = safeName; a.href = dataUrl;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  return true;
};

export const exportSaleReceiptPdf = async (opts) => {
  const { dataUrl, width, height } = await renderSaleReceiptDataUrl(opts);
  const safeName = sanitizeFilename(opts.sale.invoiceNo || 'Bill', '_Invoice.pdf');
  const pdf = new jsPDF({ orientation: height >= width ? 'portrait' : 'landscape', unit: 'px', format: [width, height] });
  pdf.addImage(dataUrl, 'PNG', 0, 0, width, height);
  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({ path: safeName, data: pdf.output('datauristring').split(',')[1], directory: Directory.Cache });
    try {
      await Share.share({ title: opts.sale.invoiceNo, files: [written.uri], dialogTitle: opts.lang === 'hi' ? 'PDF बिल शेयर करें' : 'Share PDF Bill' });
      return true;
    } catch (err) {
      if (isUserCancelError(err)) return false;
      throw err;
    }
  }
  pdf.save(safeName);
  return true;
};
