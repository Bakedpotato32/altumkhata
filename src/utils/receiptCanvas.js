import { formatReceiptMoney, getQrSizeSpec } from './receiptModel';

const LOGICAL_WIDTH = 840;
const MAX_CANVAS_DIM = 7600;

const waitFontsReady = () =>
  new Promise((resolve) => {
    if (typeof document === 'undefined' || !document.fonts?.ready) return resolve();
    const timer = setTimeout(resolve, 450);
    document.fonts.ready.then(() => { clearTimeout(timer); resolve(); }).catch(() => { clearTimeout(timer); resolve(); });
  });

const loadImageSafe = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 1500);
    img.onload = () => { clearTimeout(timer); resolve(img); };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = src;
  });

const toGrayscaleCanvas = (img, contrast = 1.12) => {
  try {
    const w = Math.min(320, Math.max(1, img.naturalWidth || img.width || 128));
    const h = Math.min(320, Math.max(1, img.naturalHeight || img.height || 128));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const gctx = c.getContext('2d');
    gctx.drawImage(img, 0, 0, w, h);
    const data = gctx.getImageData(0, 0, w, h);
    const px = data.data;
    for (let i = 0; i < px.length; i += 4) {
      const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      const adj = Math.max(0, Math.min(255, (lum - 128) * contrast + 128));
      px[i] = adj;
      px[i + 1] = adj;
      px[i + 2] = adj;
    }
    gctx.putImageData(data, 0, 0);
    return c;
  } catch {
    return img;
  }
};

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

const drawBox = (ctx, x, y, w, h, r, fill, stroke, lw = 1, dash = false) => {
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke && lw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    if (dash) ctx.setLineDash([6, 5]);
    ctx.stroke();
  }
  ctx.restore();
};

const drawLine = (ctx, x1, x2, y, color, dash = false) => {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  if (dash) ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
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

const drawCircleImage = (ctx, img, cx, cy, r) => {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const scale = Math.max((r * 2) / iw, (r * 2) / ih);
  const sw = iw * scale;
  const sh = ih * scale;
  ctx.drawImage(img, cx - sw / 2, cy - sh / 2, sw, sh);
  ctx.restore();
};

const drawHeartIcon = (ctx, cx, cy, size, color) => {
  const s = size * 0.5;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.85);
  ctx.bezierCurveTo(cx - s * 1.4, cy + s * 0.05, cx - s * 1.15, cy - s * 0.95, cx, cy - s * 0.25);
  ctx.bezierCurveTo(cx + s * 1.15, cy - s * 0.95, cx + s * 1.4, cy + s * 0.05, cx, cy + s * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

const drawMinimalReceiptLayout = (ctx, { model, theme, images, qrVisible, measureOnly }) => {
  const { prefs, labels, shop, customer, totals, credit, visibleTxs, earlierSummary, latestSlip } = model;
  const font = theme.fontFamily;
  const isCompact = prefs.density === 'compact';
  const isSharp = prefs.corners === 'sharp';
  const isCentered = prefs.headerAlign === 'centered';
  const fmt = (v) => formatReceiptMoney(v, prefs.currencyStyle);
  const qrSpec = getQrSizeSpec(prefs.qrSize);
  const dash = Boolean(theme.isThermal);

  const pad = 34;
  const inner = isCompact ? 34 : 44;
  const sheetX = pad;
  const sheetY = pad;
  const sheetW = LOGICAL_WIDTH - pad * 2;
  const x = sheetX + inner;
  const contentW = sheetW - inner * 2;
  let y = sheetY + (theme.topBar ? 14 : 0) + inner;

  // 1. Header (Split or Centered)
  const hasLogo = prefs.showShopLogo && Boolean(images.shopLogo);
  const hasBadge = Boolean(prefs.badgeText);
  const headerH = isCentered
    ? (hasLogo ? 62 : 0) + (hasBadge ? 26 : 0) + 58 + 26
    : Math.max(hasLogo ? 62 : 52, hasBadge ? 74 : 58) + 12;

  if (!measureOnly) {
    if (isCentered) {
      let hy = y;
      if (hasLogo) {
        ctx.save();
        roundRect(ctx, x + contentW / 2 - 28, hy, 56, 56, isSharp ? 8 : 16);
        ctx.clip();
        ctx.drawImage(images.shopLogo, x + contentW / 2 - 28, hy, 56, 56);
        ctx.restore();
        hy += 66;
      }
      if (hasBadge) {
        ctx.font = `800 11.5px ${font}`;
        const bw = ctx.measureText(prefs.badgeText).width + 24;
        drawBox(ctx, x + (contentW - bw) / 2, hy, bw, 22, 999, theme.accentSoft);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = theme.accent;
        ctx.fillText(prefs.badgeText.toUpperCase(), x + contentW / 2, hy + 11);
        hy += 30;
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = theme.ink;
      ctx.font = `800 24px ${font}`;
      ctx.fillText(shop.shopName, x + contentW / 2, hy);
      hy += 30;
      if (prefs.showShopInfo && (shop.phone || shop.address)) {
        ctx.fillStyle = theme.muted;
        ctx.font = `600 13px ${font}`;
        ctx.fillText([shop.phone, shop.address].filter(Boolean).join(' • '), x + contentW / 2, hy);
        hy += 22;
      }
      ctx.fillStyle = theme.muted;
      ctx.font = `600 12.5px ${font}`;
      const metaLine = [
        `${model.dateFull}${prefs.showTime && model.timeShort ? ` • ${model.timeShort}` : ''}`,
        prefs.showReceiptNo ? `#${model.receiptNo}` : ''
      ].filter(Boolean).join('  •  ');
      ctx.fillText(metaLine, x + contentW / 2, hy + 2);
    } else {
      let tx = x;
      let ty = y;
      if (hasLogo) {
        ctx.save();
        roundRect(ctx, x, y + 4, 54, 54, isSharp ? 8 : 14);
        ctx.clip();
        ctx.drawImage(images.shopLogo, x, y + 4, 54, 54);
        ctx.restore();
        tx += 68;
      }
      if (hasBadge) {
        ctx.font = `800 11px ${font}`;
        const bw = ctx.measureText(prefs.badgeText).width + 20;
        drawBox(ctx, tx, ty, bw, 20, 999, theme.accentSoft);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = theme.accent;
        ctx.fillText(prefs.badgeText.toUpperCase(), tx + bw / 2, ty + 10);
        ty += 25;
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = theme.ink;
      ctx.font = `800 22px ${font}`;
      ctx.fillText(shop.shopName, tx, ty + 2);
      if (prefs.showShopInfo && (shop.phone || shop.address)) {
        ctx.fillStyle = theme.muted;
        ctx.font = `600 13px ${font}`;
        ctx.fillText([shop.phone, shop.address].filter(Boolean).join(' • '), tx, ty + 30);
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = theme.ink;
      ctx.font = `700 14px ${font}`;
      ctx.fillText(`${model.dateFull}${prefs.showTime && model.timeShort ? ` • ${model.timeShort}` : ''}`, x + contentW, y + 6);
      if (prefs.showReceiptNo) {
        ctx.fillStyle = theme.muted;
        ctx.font = `600 12px ${font}`;
        ctx.fillText(`#${model.receiptNo}`, x + contentW, y + 29);
      }
    }
  }
  y += headerH;
  if (!measureOnly) drawLine(ctx, x, x + contentW, y, theme.hairline, dash);
  y += 28;

  // 2. Customer Avatar + Stamp + Hero Amount
  if (!measureOnly && model.stampText) {
    drawStampBadge(ctx, model.stampText, x + contentW - 64, y + 22, theme.isDark, theme.isMono, font);
  }
  if (prefs.showCustomerPhoto) {
    if (!measureOnly) {
      const ar = 34;
      const acx = x + contentW / 2;
      const acy = y + ar;
      if (images.customerPhoto) {
        drawCircleImage(ctx, images.customerPhoto, acx, acy, ar);
        ctx.save();
        ctx.beginPath();
        ctx.arc(acx, acy, ar, 0, Math.PI * 2);
        ctx.strokeStyle = theme.isMono ? '#09090b' : theme.hairline;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.beginPath();
        ctx.arc(acx, acy, ar, 0, Math.PI * 2);
        ctx.fillStyle = theme.isMono ? '#18181b' : theme.isThermal ? '#292524' : theme.accent;
        ctx.fill();
        ctx.restore();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 28px ${font}`;
        ctx.fillText((Array.from(customer.name.trim())[0] || 'C').toUpperCase(), acx, acy + 1);
      }
    }
    y += 82;
  }

  if (!measureOnly) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = totals.isCleared || totals.isAdvance ? theme.paidColor : theme.accent;
    ctx.font = `800 13px ${font}`;
    ctx.fillText(
      (totals.isAdvance ? labels.statusAdvance : totals.isCleared ? labels.heroClearTitle : labels.heroDueTitle).toUpperCase(),
      x + contentW / 2,
      y
    );
    ctx.fillStyle = theme.ink;
    ctx.font = `900 58px ${font}`;
    ctx.fillText(totals.formattedDueSigned, x + contentW / 2, y + 22);
    ctx.fillStyle = theme.muted;
    ctx.font = `600 15.5px ${font}`;
    ctx.fillText(
      [customer.name + (customer.nickname ? ` (${customer.nickname})` : ''), customer.phone].filter(Boolean).join(' • '),
      x + contentW / 2,
      y + 96
    );
  }
  y += 128;

  if (prefs.showDueDate && credit.promiseDateLabel && totals.due > 0) {
    if (!measureOnly) {
      const txt = `${credit.promiseDateLabel}${credit.isOverdue ? ` • ${labels.overdueLabel(credit.daysLate)}` : ''}`;
      ctx.font = `700 12.5px ${font}`;
      const tw = ctx.measureText(txt).width + 28;
      drawBox(ctx, x + (contentW - tw) / 2, y, tw, 28, 999, theme.accentSoft);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = credit.isOverdue && !theme.isMono ? theme.dueColor : theme.ink;
      ctx.fillText(txt, x + contentW / 2, y + 14);
    }
    y += 40;
  }

  if (prefs.showCreditBar && credit.limit > 0 && totals.due > 0) {
    if (!measureOnly) {
      const bw = 360;
      const bx = x + (contentW - bw) / 2;
      drawBox(ctx, bx, y + 6, bw, 8, 999, theme.hairline);
      drawBox(ctx, bx, y + 6, Math.max(12, (bw * credit.usedPct) / 100), 8, 999, credit.usedPct >= 100 ? theme.dueColor : theme.accent);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = theme.muted;
      ctx.font = `600 11.5px ${font}`;
      ctx.fillText(`${labels.limitLabel}: ${fmt(credit.limit)} (${credit.usedPct}%)`, x + contentW / 2, y + 20);
    }
    y += 42;
  }

  y += 14;
  if (!measureOnly) drawLine(ctx, x, x + contentW, y, theme.hairline, dash);

  // 3. Summary Bar / Latest Entry Slip
  if (model.isLatestMode && latestSlip) {
    y += 20;
    if (!measureOnly) {
      const row = (lbl, val, col, bold = false) => {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = bold ? theme.ink : col;
        ctx.font = `${bold ? '800' : '600'} 16px ${font}`;
        ctx.fillText(lbl, x, y + 12);
        ctx.textAlign = 'right';
        ctx.fillStyle = col;
        ctx.font = `${bold ? '800' : '700'} 17px ${font}`;
        ctx.fillText(val, x + contentW, y + 12);
        y += 34;
      };
      row(labels.prevBalLabel, fmt(latestSlip.prevBalance), theme.muted);
      const isDiya = latestSlip.tx.type === 'diya';
      row(latestSlip.tx.tag, `${isDiya ? '+' : '−'}${fmt(latestSlip.tx.amount)}`, isDiya ? theme.dueColor : theme.paidColor, true);
      y += 4;
      drawLine(ctx, x, x + contentW, y, theme.hairline, true);
      y += 16;
      row(labels.newBalLabel, fmt(latestSlip.nextBalance), theme.ink, true);
    } else {
      y += 122;
    }
    y += 10;
    if (!measureOnly) drawLine(ctx, x, x + contentW, y, theme.hairline, dash);
  } else if (prefs.showMathBar) {
    const colW = contentW / 3;
    const sumH = 78;
    if (!measureOnly) {
      [
        { lbl: labels.summaryGave, val: fmt(totals.given), col: theme.dueColor },
        { lbl: labels.summaryPaid, val: fmt(totals.paid), col: theme.paidColor },
        { lbl: totals.isAdvance ? labels.summaryAdv : totals.isCleared ? labels.summaryClear : labels.summaryDue, val: totals.formattedDueAbs, col: theme.ink }
      ].forEach((c, i) => {
        const cx = x + colW * i + colW / 2;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = theme.muted;
        ctx.font = `600 12.5px ${font}`;
        ctx.fillText(c.lbl, cx, y + 16);
        ctx.fillStyle = c.col;
        ctx.font = `800 22px ${font}`;
        ctx.fillText(c.val, cx, y + 39);
        if (i > 0) {
          ctx.save();
          ctx.strokeStyle = theme.hairline;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x + colW * i, y + 16);
          ctx.lineTo(x + colW * i, y + sumH - 16);
          ctx.stroke();
          ctx.restore();
        }
      });
    }
    y += sumH;
    if (!measureOnly) drawLine(ctx, x, x + contentW, y, theme.hairline, dash);
  }

  if (model.customNote) {
    y += 22;
    if (!measureOnly) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = theme.muted;
      ctx.font = `600 14px ${font}`;
      ctx.fillText(`“${model.customNote}”`, x + contentW / 2, y + 8);
    }
    y += 26;
  }

  // 4. Hairline Entries List
  if (!model.isLatestMode && visibleTxs.length > 0) {
    y += 24;
    if (!measureOnly) {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = theme.muted;
      ctx.font = `700 12px ${font}`;
      ctx.fillText(labels.entriesTitle.toUpperCase(), x, y);
      ctx.textAlign = 'right';
      ctx.fillText(labels.summaryDue.toUpperCase(), x + contentW, y);
    }
    y += 26;

    visibleTxs.forEach((tx, idx) => {
      const isDiya = tx.type === 'diya';
      const hasItems = prefs.showItems && Array.isArray(tx.items) && tx.items.length > 0;
      const itemCount = hasItems ? Math.min(6, tx.items.length) : 0;
      const hasNote = prefs.showNotes && Boolean(tx.note);
      const rowH = (isCompact ? 50 : 60) + (hasNote ? 18 : 0) + itemCount * 17;

      if (!measureOnly) {
        let ly = y + 8;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = theme.ink;
        ctx.font = `700 16.5px ${font}`;
        ctx.fillText(tx.tag, x, ly);
        ly += 22;
        ctx.fillStyle = theme.muted;
        ctx.font = `500 12.5px ${font}`;
        ctx.fillText([tx.dateShort, prefs.showPaymentMode && !isDiya && tx.paymentMode ? String(tx.paymentMode).toUpperCase() : ''].filter(Boolean).join(' • '), x, ly);
        ly += 18;
        if (hasNote) {
          ctx.fillText(String(tx.note).slice(0, 62), x, ly);
          ly += 18;
        }
        if (hasItems) {
          tx.items.slice(0, 6).forEach((it) => {
            const qty = it.netQty ?? it.qty ?? 1;
            const u = it.unit ? ` ${it.unit}` : '';
            const pu = it.priceUnit || it.unit ? `/${it.priceUnit || it.unit}` : '';
            ctx.fillText(`• ${it.name || 'Item'}: ${qty}${u} × ${fmt(Number(it.rate) || 0)}${pu}`, x + 6, ly);
            ly += 17;
          });
        }
        ctx.textAlign = 'right';
        ctx.fillStyle = isDiya ? theme.dueColor : theme.paidColor;
        ctx.font = `800 18.5px ${font}`;
        ctx.fillText(`${isDiya ? '+' : '−'}${fmt(tx.amount)}`, x + contentW, y + 10);
        if (prefs.showRunningBal) {
          ctx.fillStyle = theme.muted;
          ctx.font = `600 12px ${font}`;
          ctx.fillText(fmt(tx.runningBalance), x + contentW, y + 34);
        }
      }
      y += rowH;
      if (!measureOnly && idx < visibleTxs.length - 1) drawLine(ctx, x, x + contentW, y, theme.hairline, dash);
    });

    if (prefs.showEarlierSummary && earlierSummary) {
      y += 14;
      if (!measureOnly) {
        drawLine(ctx, x, x + contentW, y, theme.hairline, true);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = theme.muted;
        ctx.font = `600 13px ${font}`;
        ctx.fillText(earlierSummary.label, x, y + 20);
        ctx.textAlign = 'right';
        ctx.fillStyle = theme.ink;
        ctx.font = `700 13.5px ${font}`;
        ctx.fillText(fmt(earlierSummary.balance), x + contentW, y + 20);
      }
      y += 38;
    }
    y += 14;
    if (!measureOnly) drawLine(ctx, x, x + contentW, y, theme.hairline, true);
  }

  // 5. CENTERPIECE CUSTOMIZABLE BIG QR CODE
  if (qrVisible && totals.due > 0 && images.qrCode) {
    y += 30;
    const qrOuter = qrSpec.canvasPx;
    const framePad = prefs.qrFrame === 'clean' ? 0 : 18;
    const boxSize = qrOuter + framePad * 2;
    const qx = x + (contentW - boxSize) / 2;
    if (!measureOnly) {
      if (prefs.qrFrame === 'halo') {
        drawBox(ctx, qx, y, boxSize, boxSize, isSharp ? 12 : 34, theme.qrHaloBg);
      }
      const imgBoxX = qx + framePad;
      const imgBoxY = y + framePad;
      drawBox(ctx, imgBoxX, imgBoxY, qrOuter, qrOuter, isSharp ? 8 : 24, '#ffffff', prefs.qrFrame === 'clean' ? (theme.isMono ? '#09090b' : 'rgba(15,23,42,0.14)') : null, theme.isMono ? 2.5 : 1.5);
      ctx.drawImage(images.qrCode, imgBoxX + 16, imgBoxY + 16, qrOuter - 32, qrOuter - 32);
      if (prefs.qrFrame === 'corners') {
        drawScanCorners(ctx, qx + 2, y + 2, boxSize - 4, boxSize - 4, 28, theme.isMono ? '#09090b' : theme.accent);
      }
    }
    y += boxSize + 24;

    if (!measureOnly) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = theme.ink;
      ctx.font = `800 22px ${font}`;
      ctx.fillText(`${model.qrCaptionText}  ${fmt(totals.due)}`, x + contentW / 2, y);
      let cy = y + 32;
      if (prefs.showUpiId && shop.upiId) {
        ctx.fillStyle = theme.isMono ? '#09090b' : theme.accent;
        ctx.font = `700 14.5px ${font}`;
        ctx.fillText(shop.upiId, x + contentW / 2, cy);
        cy += 24;
      }
      if (prefs.showAppsLine) {
        ctx.fillStyle = theme.muted;
        ctx.font = `600 12px ${font}`;
        ctx.fillText(labels.upiApps, x + contentW / 2, cy);
      }
    }
    y += 32 + (prefs.showUpiId ? 24 : 0) + (prefs.showAppsLine ? 22 : 0) + 12;
  } else if (totals.isCleared) {
    y += 26;
    if (!measureOnly) {
      drawBox(ctx, x + contentW / 2 - 140, y, 280, 46, 999, theme.isMono ? '#f4f4f5' : theme.isDark ? 'rgba(16,185,129,0.16)' : '#ecfdf5', theme.paidColor, 1.5);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = theme.paidColor;
      ctx.font = `800 15.5px ${font}`;
      ctx.fillText(`✓  ${labels.allClearedStamp}`, x + contentW / 2, y + 23);
    }
    y += 68;
  } else {
    y += 20;
  }

  if (prefs.showSignature) {
    if (!measureOnly) {
      drawLine(ctx, x + contentW - 220, x + contentW, y + 36, theme.muted, false);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = theme.muted;
      ctx.font = `600 12px ${font}`;
      ctx.fillText(labels.signatureLabel, x + contentW - 110, y + 44);
    }
    y += 72;
  }

  if (!measureOnly) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = theme.ink;
    ctx.font = `700 14.5px ${font}`;
    ctx.fillText(model.footerText, x + contentW / 2, y + 8);
    ctx.font = `600 12px ${font}`;
    const wmW = ctx.measureText(model.watermark).width;
    const wmStartX = x + contentW / 2 - (wmW + 16) / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.watermarkColor;
    ctx.fillText(model.watermark, wmStartX, y + 34);
    drawHeartIcon(ctx, wmStartX + wmW + 9, y + 40, 11, theme.isMono ? '#09090b' : '#f43f5e');
  }
  y += 60 + inner;

  return { totalHeight: y - sheetY + pad * 2, sheetX, sheetY, sheetW, sheetH: y - sheetY };
};

export const renderReceiptToDataUrl = async ({ model, theme, qrCodeDataUrl = '' }) => {
  await waitFontsReady();
  const [rawCustomerPhoto, rawShopLogo, rawQr] = await Promise.all([
    model.prefs.showCustomerPhoto && model.customer.photo ? loadImageSafe(model.customer.photo) : Promise.resolve(null),
    model.prefs.showShopLogo && model.shop.logo ? loadImageSafe(model.shop.logo) : Promise.resolve(null),
    model.prefs.showQr && model.hasUpi && qrCodeDataUrl ? loadImageSafe(qrCodeDataUrl) : Promise.resolve(null)
  ]);

  const images = {
    customerPhoto: rawCustomerPhoto && theme.photoGrayscale ? toGrayscaleCanvas(rawCustomerPhoto, 1.15) : rawCustomerPhoto,
    shopLogo: rawShopLogo && theme.photoGrayscale ? toGrayscaleCanvas(rawShopLogo, 1.12) : rawShopLogo,
    qrCode: rawQr
  };
  const qrVisible = model.prefs.showQr && model.hasUpi && Boolean(rawQr);

  const mCanvas = document.createElement('canvas');
  mCanvas.width = 16; mCanvas.height = 16;
  const dims = drawMinimalReceiptLayout(mCanvas.getContext('2d'), { model, theme, images, qrVisible, measureOnly: true });

  const scale = Math.min(2, Math.max(1, MAX_CANVAS_DIM / Math.max(dims.totalHeight, LOGICAL_WIDTH)));
  const outW = Math.round(LOGICAL_WIDTH * scale);
  const outH = Math.round(dims.totalHeight * scale);
  const canvas = document.createElement('canvas');
  canvas.width = outW; canvas.height = outH;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  const bg = ctx.createLinearGradient(0, 0, LOGICAL_WIDTH, dims.totalHeight);
  theme.pageStops.forEach((c, i) => bg.addColorStop(i / Math.max(1, theme.pageStops.length - 1), c));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, dims.totalHeight);

  const radius = theme.isThermal ? 10 : model.prefs.corners === 'sharp' ? 12 : 30;
  ctx.save();
  if (!theme.isMono) {
    ctx.shadowColor = theme.isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.09)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 10;
  }
  drawBox(ctx, dims.sheetX, dims.sheetY, dims.sheetW, dims.sheetH, radius, theme.cardBg, theme.cardBorder, theme.cardBorderWidth, theme.isThermal);
  ctx.restore();

  if (theme.topBar) {
    ctx.save();
    roundRect(ctx, dims.sheetX, dims.sheetY, dims.sheetW, dims.sheetH, radius);
    ctx.clip();
    const tb = ctx.createLinearGradient(dims.sheetX, 0, dims.sheetX + dims.sheetW, 0);
    tb.addColorStop(0, theme.isEditorial ? '#b48341' : theme.accent);
    tb.addColorStop(1, theme.isEditorial ? '#d6b274' : theme.isMint ? '#0d9488' : theme.isDark ? '#a78bfa' : theme.accent);
    ctx.fillStyle = tb;
    ctx.fillRect(dims.sheetX, dims.sheetY, dims.sheetW, 9);
    ctx.restore();
  }

  drawMinimalReceiptLayout(ctx, { model, theme, images, qrVisible, measureOnly: false });

  const dataUrl = canvas.toDataURL('image/png', 0.95);
  if (!dataUrl || !dataUrl.startsWith('data:image/png')) throw new Error('Could not generate receipt PNG');
  return { dataUrl, width: LOGICAL_WIDTH, height: dims.totalHeight, pixelWidth: outW, pixelHeight: outH, scale };
};
