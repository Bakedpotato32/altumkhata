import { formatCurrency } from './whatsapp';

const LOGICAL_WIDTH = 840;
const MAX_CANVAS_DIM = 7600;

const waitFontsReady = () =>
  new Promise((resolve) => {
    if (typeof document === 'undefined' || !document.fonts?.ready) {
      resolve();
      return;
    }
    const timer = setTimeout(resolve, 450);
    document.fonts.ready
      .then(() => {
        clearTimeout(timer);
        resolve();
      })
      .catch(() => {
        clearTimeout(timer);
        resolve();
      });
  });

const loadImageSafe = (src) =>
  new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 1500);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });

/**
 * Pixel-level grayscale conversion so B&W photos work identically on all
 * Android WebViews (even older ones where ctx.filter is ignored).
 */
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

const makeFont = (weight, sizePx, family) => `${weight} ${Math.round(sizePx * 10) / 10}px ${family}`;

const roundRectPath = (ctx, x, y, w, h, r) => {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
};

const drawRoundedBox = (ctx, x, y, w, h, r, fill, stroke = null, strokeWidth = 1, dashed = false) => {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke && strokeWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    if (dashed) ctx.setLineDash([6, 5]);
    ctx.stroke();
  }
  ctx.restore();
};

const createLinearGrad = (ctx, x, y, w, h, stops) => {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  if (stops.length === 1) {
    g.addColorStop(0, stops[0]);
    g.addColorStop(1, stops[0]);
  } else {
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  }
  return g;
};

const fitFontSize = (ctx, text, maxWidth, startSize, minSize, weight, family) => {
  let size = startSize;
  while (size > minSize) {
    ctx.font = makeFont(weight, size, family);
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 0.8;
  }
  return minSize;
};

const truncateToWidth = (ctx, text, maxWidth) => {
  const s = String(text || '');
  if (!s) return '';
  if (ctx.measureText(s).width <= maxWidth) return s;
  const ellipsis = '…';
  let lo = 0;
  let hi = s.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (ctx.measureText(s.slice(0, mid) + ellipsis).width <= maxWidth) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return lo > 0 ? s.slice(0, lo) + ellipsis : ellipsis;
};

const wrapText = (ctx, text, maxWidth, font, maxLines = 10) => {
  const raw = String(text || '').trim();
  if (!raw) return [];
  ctx.font = font;
  const lines = [];
  const paragraphs = raw.split(/\r?\n/);

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
          if (lines.length >= maxLines) return lines;
        }
        if (ctx.measureText(word).width <= maxWidth) {
          current = word;
        } else {
          // Hard split very long unbroken strings (e.g. UPI IDs)
          let chunk = '';
          for (const ch of Array.from(word)) {
            if (ctx.measureText(chunk + ch).width <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              if (lines.length >= maxLines) return lines;
              chunk = ch;
            }
          }
          current = chunk;
        }
      }
    }
    if (current) {
      lines.push(current);
      if (lines.length >= maxLines) return lines;
    }
  }

  return lines;
};

/**
 * Draws text optically centered vertically inside [cy - h/2, cy + h/2].
 * Uses actualBoundingBoxAscent/Descent when available so digits, ₹, and
 * Devanagari matras sit dead-center inside pills.
 */
const drawCenteredText = (ctx, text, cx, cy, opts = {}) => {
  const { align = 'center', color = '#0f172a', font } = opts;
  ctx.save();
  if (font) ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText(text);
  let y = cy;
  if (
    typeof m.actualBoundingBoxAscent === 'number' &&
    typeof m.actualBoundingBoxDescent === 'number' &&
    (m.actualBoundingBoxAscent > 0 || m.actualBoundingBoxDescent > 0)
  ) {
    y = cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  } else {
    ctx.textBaseline = 'middle';
  }
  ctx.fillText(text, cx, y);
  ctx.restore();
};

const drawHorizontalRule = (ctx, x1, x2, y, color, dashed = false, lineWidth = 1.2) => {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  if (dashed) ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
};

const drawCoverImage = (ctx, img, x, y, w, h, radius) => {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.clip();
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const scale = Math.max(w / iw, h / ih);
  const sw = iw * scale;
  const sh = ih * scale;
  const sx = x + (w - sw) / 2;
  const sy = y + (h - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh);
  ctx.restore();
};

// Crisp Vector Icons (guaranteed zero font-glyph shift inside pills)
const drawArrowIcon = (ctx, cx, cy, size, dir, color, lineWidth = 2.6) => {
  const s = size * 0.42;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (dir === 'up') {
    ctx.moveTo(cx, cy + s);
    ctx.lineTo(cx, cy - s);
    ctx.moveTo(cx - s * 0.72, cy - s * 0.25);
    ctx.lineTo(cx, cy - s);
    ctx.lineTo(cx + s * 0.72, cy - s * 0.25);
  } else if (dir === 'down') {
    ctx.moveTo(cx, cy - s);
    ctx.lineTo(cx, cy + s);
    ctx.moveTo(cx - s * 0.72, cy + s * 0.25);
    ctx.lineTo(cx, cy + s);
    ctx.lineTo(cx + s * 0.72, cy + s * 0.25);
  } else if (dir === 'right') {
    ctx.moveTo(cx - s, cy);
    ctx.lineTo(cx + s, cy);
    ctx.moveTo(cx + s * 0.25, cy - s * 0.68);
    ctx.lineTo(cx + s, cy);
    ctx.lineTo(cx + s * 0.25, cy + s * 0.68);
  }
  ctx.stroke();
  ctx.restore();
};

const drawCheckIcon = (ctx, cx, cy, size, color, lineWidth = 2.6) => {
  const s = size * 0.4;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.85, cy + s * 0.05);
  ctx.lineTo(cx - s * 0.22, cy + s * 0.7);
  ctx.lineTo(cx + s * 0.9, cy - s * 0.65);
  ctx.stroke();
  ctx.restore();
};

const drawOperatorIcon = (ctx, cx, cy, size, op, color, lineWidth = 3) => {
  const s = size * 0.34;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (op === 'minus') {
    ctx.moveTo(cx - s, cy);
    ctx.lineTo(cx + s, cy);
  } else if (op === 'plus') {
    ctx.moveTo(cx - s, cy);
    ctx.lineTo(cx + s, cy);
    ctx.moveTo(cx, cy - s);
    ctx.lineTo(cx, cy + s);
  } else if (op === 'equals') {
    ctx.moveTo(cx - s, cy - s * 0.42);
    ctx.lineTo(cx + s, cy - s * 0.42);
    ctx.moveTo(cx - s, cy + s * 0.42);
    ctx.lineTo(cx + s, cy + s * 0.42);
  }
  ctx.stroke();
  ctx.restore();
};

const drawStoreIcon = (ctx, cx, cy, size, color) => {
  const s = size * 0.4;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - s, cy - s * 0.15);
  ctx.lineTo(cx - s * 0.72, cy - s * 0.8);
  ctx.lineTo(cx + s * 0.72, cy - s * 0.8);
  ctx.lineTo(cx + s, cy - s * 0.15);
  ctx.closePath();
  ctx.moveTo(cx - s * 0.75, cy - s * 0.15);
  ctx.lineTo(cx - s * 0.75, cy + s * 0.82);
  ctx.lineTo(cx + s * 0.75, cy + s * 0.82);
  ctx.lineTo(cx + s * 0.75, cy - s * 0.15);
  ctx.moveTo(cx - s * 0.25, cy + s * 0.82);
  ctx.lineTo(cx - s * 0.25, cy + s * 0.25);
  ctx.lineTo(cx + s * 0.25, cy + s * 0.25);
  ctx.lineTo(cx + s * 0.25, cy + s * 0.82);
  ctx.stroke();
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

const drawSerratedEdge = (ctx, x, y, w, toothW, toothH, pointingUp, fillColor, strokeColor) => {
  const count = Math.floor(w / toothW);
  const actualW = w / count;
  ctx.save();
  ctx.beginPath();
  if (pointingUp) {
    ctx.moveTo(x, y + toothH);
    for (let i = 0; i < count; i += 1) {
      ctx.lineTo(x + i * actualW + actualW / 2, y);
      ctx.lineTo(x + (i + 1) * actualW, y + toothH);
    }
    ctx.closePath();
  } else {
    ctx.moveTo(x, y);
    for (let i = 0; i < count; i += 1) {
      ctx.lineTo(x + i * actualW + actualW / 2, y + toothH);
      ctx.lineTo(x + (i + 1) * actualW, y);
    }
    ctx.closePath();
  }
  ctx.fillStyle = fillColor;
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (pointingUp) {
      ctx.moveTo(x, y + toothH);
      for (let i = 0; i < count; i += 1) {
        ctx.lineTo(x + i * actualW + actualW / 2, y);
        ctx.lineTo(x + (i + 1) * actualW, y + toothH);
      }
    } else {
      ctx.moveTo(x, y);
      for (let i = 0; i < count; i += 1) {
        ctx.lineTo(x + i * actualW + actualW / 2, y + toothH);
        ctx.lineTo(x + (i + 1) * actualW, y);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
};

/**
 * Helper: renders a guaranteed-safe rounded pill whose width is always
 * measured from actual rendered text (+ optional icon).
 */
const measurePill = (ctx, text, font, padX = 14, minW = 0, extraLeft = 0) => {
  ctx.font = font;
  const tw = ctx.measureText(text).width;
  return Math.max(minW, Math.ceil(tw + padX * 2 + extraLeft));
};

/**
 * Core layout & paint engine.
 * Pass `measureOnly = true` to compute the exact pixel height before allocating
 * the final high-DPI canvas.
 */
const runReceiptLayout = (ctx, { model, theme, images, qrVisible, measureOnly }) => {
  const { prefs, labels, shop, customer, totals, credit, visibleTxs, earlierSummary, latestSlip } = model;
  const font = theme.fontFamily;
  const isCompact = prefs.density === 'compact';

  const outerPad = theme.isThermal ? 22 : 28;
  const innerPad = theme.isThermal ? 22 : isCompact ? 24 : 28;
  const sheetX = outerPad;
  const sheetW = LOGICAL_WIDTH - outerPad * 2;
  const contentX = sheetX + innerPad;
  const contentW = sheetW - innerPad * 2;
  const gap = isCompact ? 12 : 16;

  const toothH = theme.isThermal ? 12 : 0;
  let y = outerPad + toothH + innerPad;

  // ── Pre-compute dynamic heights ──
  const hasUploadedLogo = prefs.showShopLogo && Boolean(images.shopLogo);
  const showLogoSlot = prefs.showShopLogo;
  const logoSize = 60;
  const badgeFont = makeFont(800, 11.5, font);
  const badgeLabel = model.isLatestMode ? labels.latestBadge : labels.billBadge;
  const badgeW = measurePill(ctx, badgeLabel, badgeFont, 12, 110);
  const rightHeaderW = Math.max(badgeW, 136);
  const headerInfoW = contentW - (theme.isMono ? 8 : 44) - (showLogoSlot ? logoSize + 16 : 0) - rightHeaderW - 22;
  const shopNameFont = makeFont(900, 25, font);
  const shopNameLines = wrapText(ctx, shop.shopName, Math.max(200, headerInfoW), shopNameFont, 2);
  const shopMetaParts = [];
  if (prefs.showShopInfo) {
    if (shop.ownerName) shopMetaParts.push(shop.ownerName);
    if (shop.phone) shopMetaParts.push(shop.phone);
  }
  const shopMetaFont = makeFont(600, 13, font);
  const shopAddrLines = prefs.showShopInfo && shop.address
    ? wrapText(ctx, shop.address, Math.max(200, headerInfoW), makeFont(500, 12.5, font), 2)
    : [];

  const headerTextH =
    shopNameLines.length * 31 +
    (shopMetaParts.length ? 20 : 0) +
    shopAddrLines.length * 18;
  const headerPadY = isCompact ? 18 : 22;
  const headerCardH = Math.max(showLogoSlot ? logoSize + headerPadY * 2 : 96, headerTextH + headerPadY * 2);

  // ── 1. HEADER BANNER ──
  if (!measureOnly) {
    const headerFill = createLinearGrad(ctx, contentX, y, contentW, headerCardH, theme.headerStops);
    if (theme.isGlass) {
      ctx.save();
      ctx.shadowColor = 'rgba(30,41,82,0.22)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
      drawRoundedBox(ctx, contentX, y, contentW, headerCardH, 24, headerFill, theme.headerBorder, 1.5);
      ctx.restore();
      // Subtle specular top kiss
      ctx.save();
      roundRectPath(ctx, contentX, y, contentW, headerCardH, 24);
      ctx.clip();
      const sheen = ctx.createLinearGradient(contentX, y, contentX + contentW, y + headerCardH);
      sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
      sheen.addColorStop(0.42, 'rgba(255,255,255,0.03)');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(contentX, y, contentW, headerCardH);
      ctx.restore();
    } else if (theme.isMono) {
      drawRoundedBox(ctx, contentX, y, contentW, headerCardH, 14, '#ffffff', null);
      drawHorizontalRule(ctx, contentX, contentX + contentW, y + headerCardH, '#09090b', false, 2.5);
    } else if (theme.isThermal) {
      drawRoundedBox(ctx, contentX, y, contentW, headerCardH, 6, theme.headerBg, theme.headerBorder, 1.4, true);
    } else {
      drawRoundedBox(ctx, contentX, y, contentW, headerCardH, 20, headerFill, theme.headerBorder, 1.5);
    }

    const innerLeft = contentX + (theme.isMono ? 4 : 22);
    const innerRight = contentX + contentW - (theme.isMono ? 4 : 22);
    let txStart = innerLeft;
    const centerY = y + headerCardH / 2;

    if (showLogoSlot) {
      const ly = centerY - logoSize / 2;
      if (hasUploadedLogo) {
        drawRoundedBox(ctx, txStart - 2, ly - 2, logoSize + 4, logoSize + 4, 18, '#ffffff', theme.isMono ? '#09090b' : 'rgba(255,255,255,0.6)', 1.5);
        drawCoverImage(ctx, images.shopLogo, txStart, ly, logoSize, logoSize, 16);
      } else {
        drawRoundedBox(
          ctx,
          txStart,
          ly,
          logoSize,
          logoSize,
          16,
          theme.isMono ? '#09090b' : theme.isThermal ? '#1c1917' : 'rgba(255,255,255,0.2)',
          theme.isMono || theme.isThermal ? null : 'rgba(255,255,255,0.38)',
          1.4
        );
        drawStoreIcon(ctx, txStart + logoSize / 2, ly + logoSize / 2, logoSize * 0.56, theme.isRoyal ? theme.badgeText : '#ffffff');
      }
      txStart += logoSize + 16;
    }

    let textY = centerY - headerTextH / 2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = theme.headerInk;
    ctx.font = shopNameFont;
    for (const line of shopNameLines) {
      ctx.fillText(line, txStart, textY + 2);
      textY += 31;
    }
    if (shopMetaParts.length) {
      ctx.font = shopMetaFont;
      ctx.fillStyle = theme.headerSub;
      ctx.fillText(truncateToWidth(ctx, shopMetaParts.join(' • '), Math.max(120, innerRight - txStart - rightHeaderW - 18)), txStart, textY + 3);
      textY += 20;
    }
    if (shopAddrLines.length) {
      ctx.font = makeFont(500, 12.5, font);
      ctx.fillStyle = theme.headerSub;
      for (const line of shopAddrLines) {
        ctx.fillText(line, txStart, textY + 2);
        textY += 18;
      }
    }

    // Right Receipt Badge & Date + Receipt No
    const badgeH = 26;
    const bx = innerRight - badgeW;
    const by = y + (headerCardH - (badgeH + (prefs.showReceiptNo ? 42 : 22))) / 2;
    drawRoundedBox(
      ctx,
      bx,
      by,
      badgeW,
      badgeH,
      999,
      theme.isMono ? '#09090b' : theme.isThermal ? '#1c1917' : 'rgba(255,255,255,0.22)',
      theme.isMono || theme.isThermal ? null : 'rgba(255,255,255,0.35)',
      1
    );
    drawCenteredText(ctx, badgeLabel, bx + badgeW / 2, by + badgeH / 2, {
      font: badgeFont,
      color: theme.isRoyal ? theme.badgeText : '#ffffff'
    });

    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.font = makeFont(700, 12.5, font);
    ctx.fillStyle = theme.headerInk;
    ctx.fillText(model.dateFull, innerRight, by + badgeH + 8);
    if (prefs.showReceiptNo) {
      ctx.font = makeFont(600, 11, font);
      ctx.fillStyle = theme.headerSub;
      ctx.fillText(`#${model.receiptNo}`, innerRight, by + badgeH + 26);
    }
  }
  y += headerCardH + gap;

  // ── 2. CUSTOMER SPOTLIGHT CARD (with Profile Photo if saved!) ──
  const avatarSize = isCompact ? 62 : 74;
  const showAvatarSlot = prefs.showCustomerPhoto;
  const statusFont = makeFont(900, 12.5, font);
  const statusW = measurePill(ctx, totals.statusText, statusFont, 14, 108, 16);
  const custTextW = contentW - 40 - (showAvatarSlot ? avatarSize + 18 : 0) - statusW - 14;
  const custNameFont = makeFont(900, isCompact ? 20 : 22, font);
  const custNameLines = wrapText(ctx, customer.name, Math.max(180, custTextW), custNameFont, 2);
  const custSubParts = [];
  if (customer.nickname) custSubParts.push(`(${customer.nickname})`);
  if (customer.village) custSubParts.push(customer.village);
  if (customer.phone) custSubParts.push(customer.phone);
  const custSubText = custSubParts.join(' • ');
  const custSubLines = custSubText ? wrapText(ctx, custSubText, Math.max(180, custTextW), makeFont(600, 12.5, font), 2) : [];

  const showDueBadge = prefs.showDueDate && Boolean(credit.promiseDateLabel) && totals.due > 0;
  const custTextH =
    16 +
    custNameLines.length * (isCompact ? 25 : 27) +
    custSubLines.length * 18 +
    (showDueBadge ? 30 : 0);
  const custCardH = Math.max(showAvatarSlot ? avatarSize + 32 : 84, custTextH + 30);

  if (!measureOnly) {
    drawRoundedBox(ctx, contentX, y, contentW, custCardH, theme.isThermal ? 8 : 22, theme.cardBg, theme.cardBorder, 1.5, theme.isThermal);
    const cy = y + custCardH / 2;
    let cxLeft = contentX + 20;

    if (showAvatarSlot) {
      const ay = cy - avatarSize / 2;
      const ringPad = 3;
      const ringColor = theme.isMono
        ? '#09090b'
        : theme.isThermal
        ? '#1c1917'
        : totals.isCleared || totals.isAdvance
        ? '#059669'
        : theme.accent;
      drawRoundedBox(
        ctx,
        cxLeft - ringPad,
        ay - ringPad,
        avatarSize + ringPad * 2,
        avatarSize + ringPad * 2,
        theme.isMono ? 18 : 22,
        '#ffffff',
        ringColor,
        2.5
      );
      if (images.customerPhoto) {
        drawCoverImage(ctx, images.customerPhoto, cxLeft, ay, avatarSize, avatarSize, theme.isMono ? 15 : 19);
      } else {
        const initBg = theme.isMono
          ? '#18181b'
          : theme.isThermal
          ? '#292524'
          : totals.isCleared || totals.isAdvance
          ? '#059669'
          : theme.accent;
        drawRoundedBox(ctx, cxLeft, ay, avatarSize, avatarSize, theme.isMono ? 15 : 19, initBg, null);
        const initial = Array.from(customer.name.trim())[0] || 'C';
        drawCenteredText(ctx, initial.toUpperCase(), cxLeft + avatarSize / 2, ay + avatarSize / 2, {
          font: makeFont(900, Math.round(avatarSize * 0.44), font),
          color: '#ffffff'
        });
      }
      cxLeft += avatarSize + 18;
    }

    let cty = cy - custTextH / 2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = makeFont(800, 10.5, font);
    ctx.fillStyle = theme.inkMuted;
    ctx.fillText(labels.customerLabel.toUpperCase(), cxLeft, cty);
    cty += 16;

    ctx.font = custNameFont;
    ctx.fillStyle = theme.ink;
    for (const line of custNameLines) {
      ctx.fillText(line, cxLeft, cty);
      cty += isCompact ? 25 : 27;
    }
    if (custSubLines.length) {
      ctx.font = makeFont(600, 12.5, font);
      ctx.fillStyle = theme.inkMuted;
      for (const line of custSubLines) {
        ctx.fillText(line, cxLeft, cty + 1);
        cty += 18;
      }
    }
    if (showDueBadge) {
      const dueStr = credit.isOverdue
        ? `${labels.dueDateLabel}: ${credit.promiseDateLabel} • ${labels.overdueLabel(credit.daysLate)}`
        : `${labels.dueDateLabel}: ${credit.promiseDateLabel}`;
      const df = makeFont(800, 11, font);
      const dw = Math.min(custTextW, measurePill(ctx, dueStr, df, 10, 90));
      const dh = 24;
      const dFill = theme.isMono
        ? credit.isOverdue ? '#09090b' : '#f4f4f5'
        : theme.isThermal
        ? '#f5f0db'
        : credit.isOverdue ? '#fef3c7' : theme.accentSoft;
      const dBorder = theme.isMono ? '#09090b' : credit.isOverdue ? '#f59e0b' : theme.accentBorder;
      const dInk = theme.isMono
        ? credit.isOverdue ? '#ffffff' : '#09090b'
        : credit.isThermal ? '#1c1917' : credit.isOverdue ? '#92400e' : theme.accentText;
      drawRoundedBox(ctx, cxLeft, cty + 5, dw, dh, 999, dFill, dBorder, 1.2);
      drawCenteredText(ctx, truncateToWidth(ctx, dueStr, dw - 16), cxLeft + dw / 2, cty + 5 + dh / 2, {
        font: df,
        color: dInk
      });
    }

    // Status Pill on Right
    const sx = contentX + contentW - 20 - statusW;
    const sh = 34;
    const sy = cy - sh / 2;
    const sFill = theme.isMono
      ? totals.isCleared || totals.isAdvance ? '#ffffff' : '#09090b'
      : theme.isThermal
      ? totals.isCleared || totals.isAdvance ? '#ecfccb' : '#1c1917'
      : totals.isCleared || totals.isAdvance ? '#059669' : '#e11d48';
    const sStroke = theme.isMono ? '#09090b' : theme.isThermal ? '#1c1917' : null;
    const sInk = theme.isMono
      ? totals.isCleared || totals.isAdvance ? '#09090b' : '#ffffff'
      : theme.isThermal
      ? totals.isCleared || totals.isAdvance ? '#1a2e05' : '#fffdf4'
      : '#ffffff';
    drawRoundedBox(ctx, sx, sy, statusW, sh, 999, sFill, sStroke, sStroke ? 1.8 : 0);
    if (totals.isCleared) {
      drawCheckIcon(ctx, sx + 17, sy + sh / 2, 13, sInk, 2.5);
    } else if (totals.isAdvance) {
      drawOperatorIcon(ctx, sx + 17, sy + sh / 2, 13, 'plus', sInk, 2.6);
    } else {
      ctx.save();
      ctx.fillStyle = sInk;
      ctx.beginPath();
      ctx.arc(sx + 16, sy + sh / 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawCenteredText(ctx, totals.statusText, sx + 26 + (statusW - 36) / 2, sy + sh / 2, {
      font: statusFont,
      color: sInk
    });
  }
  y += custCardH + gap;

  // ── 3. HERO "AMOUNT TO PAY" BLOCK ──
  const showCreditBar = prefs.showCreditBar && credit.limit > 0 && totals.due > 0;
  const heroH = isCompact ? (showCreditBar ? 124 : 98) : (showCreditBar ? 140 : 112);

  if (!measureOnly) {
    const isGood = totals.isCleared || totals.isAdvance;
    let hFill;
    if (theme.isGlass) {
      hFill = createLinearGrad(
        ctx,
        contentX,
        y,
        contentW,
        heroH,
        isGood ? theme.heroClearedStops : theme.heroStops
      );
    } else {
      hFill = isGood ? theme.heroClearedBg : theme.heroBg;
    }
    const hInk = isGood ? theme.heroClearedInk : theme.heroInk;
    const hSub = isGood ? theme.heroClearedInk : theme.heroSub;
    const hBorder = isGood ? theme.heroClearedBorder : theme.heroBorder;

    ctx.save();
    if (theme.isGlass) {
      ctx.shadowColor = isGood ? 'rgba(5,150,105,0.28)' : 'rgba(30,41,82,0.25)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
    }
    drawRoundedBox(ctx, contentX, y, contentW, heroH, theme.isThermal ? 8 : 24, hFill, hBorder, theme.isMono || theme.isThermal ? 2 : 1.5, theme.isThermal);
    ctx.restore();

    const padX = 24;
    const maxAmtW = Math.min(340, contentW * 0.48);
    const amtStr = totals.formattedDueSigned;
    const amtSize = fitFontSize(ctx, amtStr, maxAmtW, isCompact ? 42 : 48, 22, 900, font);
    const leftTextW = contentW - padX * 2 - maxAmtW - 18;
    const topBlockY = showCreditBar ? y + 18 : y + heroH / 2 - 21;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = makeFont(800, 15.5, font);
    ctx.fillStyle = hInk;
    ctx.fillText(truncateToWidth(ctx, totals.heroTitle, leftTextW), contentX + padX, topBlockY);

    ctx.font = makeFont(600, 12.5, font);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = hSub;
    ctx.fillText(truncateToWidth(ctx, totals.heroSub, leftTextW), contentX + padX, topBlockY + 25);
    ctx.globalAlpha = 1;

    // Right giant auto-fitted amount inside safe inner box
    const amtCenterY = showCreditBar ? y + 44 : y + heroH / 2;
    drawCenteredText(ctx, amtStr, contentX + contentW - padX, amtCenterY, {
      align: 'right',
      font: makeFont(900, amtSize, font),
      color: hInk
    });

    if (showCreditBar) {
      const barY = y + heroH - 36;
      const barW = contentW - padX * 2;
      ctx.font = makeFont(700, 11.5, font);
      ctx.fillStyle = hSub;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`${labels.limitLabel}: ${formatCurrency(credit.limit)}`, contentX + padX, barY);
      ctx.textAlign = 'right';
      ctx.fillText(
        credit.isOverLimit ? `${credit.usedPct}% • ${labels.overLimitLabel}` : `${credit.usedPct}%`,
        contentX + contentW - padX,
        barY
      );
      drawRoundedBox(ctx, contentX + padX, barY + 18, barW, 8, 999, 'rgba(128,128,128,0.28)', null);
      const fillPct = Math.max(4, credit.usedPct) / 100;
      const barColor = theme.isMono
        ? hInk
        : credit.usedPct >= 100 ? '#fb7185' : credit.usedPct >= 75 ? '#fbbf24' : '#34d399';
      drawRoundedBox(ctx, contentX + padX, barY + 18, Math.round(barW * fillPct), 8, 999, barColor, null);
    }
  }
  y += heroH + gap;

  // ── 4. MODE-SPECIFIC SUMMARY ──
  if (model.isLatestMode && latestSlip) {
    // ULTRA-SIMPLE 3-STEP LATEST ENTRY SLIP
    const ltx = latestSlip.tx;
    const isDiya = ltx.type === 'diya';
    const cardPad = 20;
    const rowH = 44;
    const slipH = 34 + rowH * 3 + 28 + cardPad;

    if (!measureOnly) {
      drawRoundedBox(ctx, contentX, y, contentW, slipH, theme.isThermal ? 8 : 22, theme.cardBg, theme.cardBorder, 1.5, theme.isThermal);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = makeFont(800, 11.5, font);
      ctx.fillStyle = theme.inkMuted;
      ctx.fillText(labels.latestSectionTitle.toUpperCase(), contentX + cardPad, y + 14);

      const lx = contentX + cardPad;
      const rx = contentX + contentW - cardPad;
      let sy = y + 40;

      // Row 1: Previous Balance
      drawCenteredText(ctx, labels.prevBalLabel, lx, sy + rowH / 2, {
        align: 'left',
        font: makeFont(700, 15.5, font),
        color: theme.inkSecondary
      });
      drawCenteredText(ctx, formatCurrency(latestSlip.prevBalance), rx, sy + rowH / 2, {
        align: 'right',
        font: makeFont(800, 18, font),
        color: theme.ink
      });
      sy += rowH;

      // Row 2: Today's Entry (Highlighted pill row)
      const rBg = isDiya ? theme.gaveBg : theme.paidBg;
      const rBd = isDiya ? theme.gaveBorder : theme.paidBorder;
      const rTx = isDiya ? theme.gaveText : theme.paidText;
      drawRoundedBox(ctx, lx - 6, sy + 2, contentW - cardPad * 2 + 12, rowH - 4, 14, rBg, rBd, 1.4);
      const badgeCx = lx + 14;
      const badgeCy = sy + rowH / 2;
      drawRoundedBox(ctx, badgeCx - 12, badgeCy - 12, 24, 24, 999, isDiya ? theme.gaveSolid : theme.paidSolid, null);
      drawArrowIcon(ctx, badgeCx, badgeCy, 14, isDiya ? 'up' : 'down', isDiya ? theme.gaveSolidInk : theme.paidSolidInk, 2.5);

      const entryTitle = `${isDiya ? labels.todayCreditLabel : labels.todayPaidLabel} (${ltx.tag})`;
      const entryAmtText = `${isDiya ? '+' : '−'}${formatCurrency(ltx.amount)}`;
      const entryAmtFont = makeFont(900, 19, font);
      ctx.font = entryAmtFont;
      const entryAmtW = ctx.measureText(entryAmtText).width + 22;
      drawCenteredText(ctx, truncateToWidth(ctx, entryTitle, contentW - cardPad * 2 - entryAmtW - 44), lx + 36, badgeCy, {
        align: 'left',
        font: makeFont(800, 15, font),
        color: rTx
      });
      drawCenteredText(ctx, entryAmtText, rx - 4, badgeCy, {
        align: 'right',
        font: entryAmtFont,
        color: rTx
      });
      sy += rowH + 8;

      drawHorizontalRule(ctx, lx, rx, sy, theme.divider, theme.dividerDashed, 1.5);
      sy += 10;

      // Row 3: New Total Balance
      drawCenteredText(ctx, `= ${labels.newBalLabel}`, lx, sy + rowH / 2, {
        align: 'left',
        font: makeFont(900, 17, font),
        color: theme.ink
      });
      const nbStr = formatCurrency(latestSlip.nextBalance);
      const nbSize = fitFontSize(ctx, nbStr, 260, 24, 15, 900, font);
      const nbFont = makeFont(900, nbSize, font);
      const nbW = measurePill(ctx, nbStr, nbFont, 16, 100);
      drawRoundedBox(ctx, rx - nbW, sy + 5, nbW, rowH - 10, 999, theme.dueBg, theme.dueBorder, 1.2);
      drawCenteredText(ctx, nbStr, rx - nbW / 2, sy + rowH / 2, {
        font: nbFont,
        color: theme.dueText
      });
    }
    y += slipH + gap;
  } else {
    // FULL STATEMENT MODE: 3 Equal Summary Cards + Safe Auto-Wrapping Visual Math Equation
    const cardGap = 12;
    const sumW = (contentW - cardGap * 2) / 3;
    const sumH = isCompact ? 76 : 88;
    const gaveStr = formatCurrency(totals.given);
    const paidStr = formatCurrency(totals.paid);
    const dueStr = totals.formattedDueAbs;
    const dueLbl = totals.isAdvance ? labels.summaryAdv : totals.isCleared ? labels.summaryClear : labels.summaryDue;

    if (!measureOnly) {
      const cards = [
        {
          label: labels.summaryGave,
          value: gaveStr,
          bg: theme.gaveBg,
          border: theme.gaveBorder,
          ink: theme.gaveText,
          icon: 'up'
        },
        {
          label: labels.summaryPaid,
          value: paidStr,
          bg: theme.paidBg,
          border: theme.paidBorder,
          ink: theme.paidText,
          icon: 'down'
        },
        {
          label: dueLbl,
          value: dueStr,
          bg: totals.isCleared || totals.isAdvance ? (theme.isMono ? '#ffffff' : theme.isThermal ? '#ecfccb' : '#059669') : theme.dueBg,
          border: totals.isCleared || totals.isAdvance ? (theme.isMono ? '#09090b' : theme.isThermal ? '#65a30d' : '#047857') : theme.dueBorder,
          ink: totals.isCleared || totals.isAdvance ? (theme.isMono ? '#09090b' : theme.isThermal ? '#1a2e05' : '#ffffff') : theme.dueText,
          icon: totals.isCleared ? 'check' : totals.isAdvance ? 'plus' : 'equals'
        }
      ];

      cards.forEach((c, idx) => {
        const cx = contentX + idx * (sumW + cardGap);
        drawRoundedBox(ctx, cx, y, sumW, sumH, theme.isThermal ? 8 : 20, c.bg, c.border, 1.5, theme.isThermal);

        const lblFont = makeFont(800, 12.5, font);
        ctx.font = lblFont;
        const lblW = ctx.measureText(c.label).width;
        const iconSpace = 18;
        const groupStart = cx + (sumW - (iconSpace + lblW)) / 2;
        const lblY = y + (isCompact ? 22 : 26);

        if (c.icon === 'up' || c.icon === 'down') {
          drawArrowIcon(ctx, groupStart + 6, lblY, 14, c.icon, c.ink, 2.5);
        } else if (c.icon === 'check') {
          drawCheckIcon(ctx, groupStart + 6, lblY, 14, c.ink, 2.5);
        } else {
          drawOperatorIcon(ctx, groupStart + 6, lblY, 14, c.icon, c.ink, 2.5);
        }
        drawCenteredText(ctx, c.label, groupStart + iconSpace + lblW / 2, lblY, {
          font: lblFont,
          color: c.ink
        });

        const valSize = fitFontSize(ctx, c.value, sumW - 22, isCompact ? 23 : 27, 14, 900, font);
        drawCenteredText(ctx, c.value, cx + sumW / 2, y + sumH - (isCompact ? 26 : 30), {
          font: makeFont(900, valSize, font),
          color: c.ink
        });
      });
    }
    y += sumH + (prefs.showMathBar ? 12 : gap);

    // Visual Math Equation Bar (auto-fits & wraps cleanly so numbers NEVER spill!)
    if (prefs.showMathBar) {
      const eqFontSize = fitFontSize(
        ctx,
        `${gaveStr}   ${paidStr}   ${totals.formattedDueSigned}`,
        contentW - 220,
        18,
        12.5,
        900,
        font
      );
      const eqFont = makeFont(900, eqFontSize, font);
      const pillPadX = eqFontSize < 14 ? 10 : 14;
      const opSize = eqFontSize < 14 ? 26 : 30;
      const pillH = eqFontSize < 14 ? 32 : 36;
      const gPillW = measurePill(ctx, gaveStr, eqFont, pillPadX, 64);
      const pPillW = measurePill(ctx, paidStr, eqFont, pillPadX, 64);
      const dStr = totals.isAdvance ? `+${dueStr}` : dueStr;
      const dPillW = measurePill(ctx, dStr, eqFont, pillPadX, 64);
      const eqGap = 10;
      const singleRowW = gPillW + pPillW + dPillW + opSize * 2 + eqGap * 4;
      const wrapEq = singleRowW > contentW - 32;
      const eqH = wrapEq ? pillH * 2 + 28 : pillH + 22;

      if (!measureOnly) {
        drawRoundedBox(ctx, contentX, y, contentW, eqH, wrapEq ? 20 : 999, theme.cardBg, theme.cardBorder, 1.3, theme.isThermal);

        const duePillFill = totals.isCleared || totals.isAdvance
          ? (theme.isMono ? '#ffffff' : theme.isThermal ? '#ecfccb' : '#059669')
          : theme.dueBg;
        const duePillInk = totals.isCleared || totals.isAdvance
          ? (theme.isMono ? '#09090b' : theme.isThermal ? '#1a2e05' : '#ffffff')
          : theme.dueText;
        const duePillBd = totals.isMono ? '#09090b' : null;

        const drawEqPart = (xPos, cyPos, w, text, bg, bd, color) => {
          drawRoundedBox(ctx, xPos, cyPos - pillH / 2, w, pillH, 999, bg, bd, bd ? 1.4 : 0);
          drawCenteredText(ctx, text, xPos + w / 2, cyPos, { font: eqFont, color });
        };

        if (!wrapEq) {
          let ex = contentX + (contentW - singleRowW) / 2;
          const cy = y + eqH / 2;
          drawEqPart(ex, cy, gPillW, gaveStr, theme.gaveBg, theme.gaveBorder, theme.gaveText);
          ex += gPillW + eqGap;
          drawRoundedBox(ctx, ex, cy - opSize / 2, opSize, opSize, 999, theme.gaveSolid, null);
          drawOperatorIcon(ctx, ex + opSize / 2, cy, opSize, 'minus', theme.gaveSolidInk, 2.8);
          ex += opSize + eqGap;
          drawEqPart(ex, cy, pPillW, paidStr, theme.paidBg, theme.paidBorder, theme.paidText);
          ex += pPillW + eqGap;
          drawRoundedBox(ctx, ex, cy - opSize / 2, opSize, opSize, 999, theme.dueBg, theme.isMono ? '#09090b' : null, 1.2);
          drawOperatorIcon(ctx, ex + opSize / 2, cy, opSize, 'equals', theme.dueText, 2.8);
          ex += opSize + eqGap;
          drawEqPart(ex, cy, dPillW, dStr, duePillFill, duePillBd, duePillInk);
        } else {
          const row1W = gPillW + opSize + pPillW + eqGap * 2;
          let ex1 = contentX + (contentW - row1W) / 2;
          const cy1 = y + 12 + pillH / 2;
          drawEqPart(ex1, cy1, gPillW, gaveStr, theme.gaveBg, theme.gaveBorder, theme.gaveText);
          ex1 += gPillW + eqGap;
          drawRoundedBox(ctx, ex1, cy1 - opSize / 2, opSize, opSize, 999, theme.gaveSolid, null);
          drawOperatorIcon(ctx, ex1 + opSize / 2, cy1, opSize, 'minus', theme.gaveSolidInk, 2.8);
          ex1 += opSize + eqGap;
          drawEqPart(ex1, cy1, pPillW, paidStr, theme.paidBg, theme.paidBorder, theme.paidText);

          const row2W = opSize + eqGap + dPillW;
          let ex2 = contentX + (contentW - row2W) / 2;
          const cy2 = y + 12 + pillH + 10 + pillH / 2;
          drawRoundedBox(ctx, ex2, cy2 - opSize / 2, opSize, opSize, 999, theme.dueBg, null);
          drawOperatorIcon(ctx, ex2 + opSize / 2, cy2, opSize, 'equals', theme.dueText, 2.8);
          ex2 += opSize + eqGap;
          drawEqPart(ex2, cy2, dPillW, dStr, duePillFill, duePillBd, duePillInk);
        }
      }
      y += eqH + gap;
    }
  }

  // ── 5. OPTIONAL ONE-OFF CUSTOM NOTE BANNER ──
  if (model.customNote) {
    const nFont = makeFont(700, 13, font);
    const nLines = wrapText(ctx, `${labels.noteLabel}: ${model.customNote}`, contentW - 36, nFont, 4);
    const nH = Math.max(44, nLines.length * 19 + 22);
    if (!measureOnly) {
      drawRoundedBox(
        ctx,
        contentX,
        y,
        contentW,
        nH,
        16,
        theme.isMono ? '#f4f4f5' : theme.isThermal ? '#fef3c7' : theme.accentSoft,
        theme.isMono ? '#71717a' : theme.accentBorder,
        1.4,
        theme.isThermal
      );
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = nFont;
      ctx.fillStyle = theme.isMono ? '#09090b' : theme.accentText;
      nLines.forEach((line, idx) => {
        ctx.fillText(line, contentX + 18, y + 11 + idx * 19);
      });
    }
    y += nH + gap;
  }

  // ── 6. TRANSACTIONS LIST (Full Statement Mode) ──
  if (!model.isLatestMode) {
    // Section Header + Optional Legend
    const secH = 26;
    if (!measureOnly) {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = makeFont(800, 13, font);
      ctx.fillStyle = theme.ink;
      const titleText = `${labels.entriesTitle} (${visibleTxs.length}${
        totals.totalCount > visibleTxs.length ? `/${totals.totalCount}` : ''
      })`;
      ctx.fillText(titleText, contentX + 4, y + secH / 2);

      if (prefs.showLegend) {
        ctx.font = makeFont(700, 11.5, font);
        const legItems = [
          { icon: 'up', bg: theme.gaveSolid, ink: theme.gaveSolidInk, label: labels.legendGave },
          { icon: 'down', bg: theme.paidSolid, ink: theme.paidSolidInk, label: labels.legendPaid }
        ];
        if (prefs.showRunningBal) {
          legItems.push({ icon: 'right', bg: theme.balPillBg, bd: theme.balPillBorder, ink: theme.balPillText, label: labels.legendBal });
        }
        let rx = contentX + contentW - 4;
        for (let i = legItems.length - 1; i >= 0; i -= 1) {
          const it = legItems[i];
          const tw = ctx.measureText(it.label).width;
          rx -= tw;
          drawCenteredText(ctx, it.label, rx + tw / 2, y + secH / 2, {
            font: makeFont(700, 11.5, font),
            color: theme.inkMuted
          });
          rx -= 22;
          drawRoundedBox(ctx, rx, y + secH / 2 - 8, 16, 16, 999, it.bg, it.bd || null, it.bd ? 1 : 0);
          drawArrowIcon(ctx, rx + 8, y + secH / 2, 10, it.icon, it.ink, 2);
          rx -= 14;
        }
      }
    }
    y += secH + 10;

    if (visibleTxs.length === 0) {
      const emptyH = 74;
      if (!measureOnly) {
        drawRoundedBox(ctx, contentX, y, contentW, emptyH, 18, theme.cardBg, theme.cardBorder, 1.3, theme.isThermal);
        drawCenteredText(ctx, labels.noEntries, contentX + contentW / 2, y + emptyH / 2, {
          font: makeFont(700, 14, font),
          color: theme.inkMuted
        });
      }
      y += emptyH + gap;
    } else {
      const rowGap = isCompact ? 7 : 10;
      const rowPadX = isCompact ? 14 : 18;
      const rowPadY = isCompact ? 10 : 12;
      const iconCircle = isCompact ? 30 : 34;

      for (const tx of visibleTxs) {
        const isDiya = tx.type === 'diya';
        const amtText = `${isDiya ? '+' : '−'}${formatCurrency(tx.amount)}`;
        const amtFont = makeFont(900, isCompact ? 15 : 16.5, font);
        const amtPillH = isCompact ? 28 : 31;
        const amtPillW = measurePill(ctx, amtText, amtFont, 12, 82);

        const balText = formatCurrency(tx.runningBalance);
        const balFont = makeFont(800, isCompact ? 11.5 : 12.5, font);
        const balPillH = isCompact ? 22 : 24;
        const balPillW = prefs.showRunningBal ? measurePill(ctx, balText, balFont, 9, 64, 14) : 0;

        const rightColW = Math.max(amtPillW, balPillW);
        const leftMaxW = contentW - rowPadX * 2 - iconCircle - 14 - rightColW - 14;

        const tagFont = makeFont(800, isCompact ? 14 : 15, font);
        const tagLines = wrapText(ctx, tx.tag || (isDiya ? labels.summaryGave : labels.summaryPaid), Math.max(120, leftMaxW), tagFont, 2);

        const metaParts = [];
        if (tx.dateShort) metaParts.push(tx.dateShort);
        if (prefs.showPaymentMode && !isDiya && tx.paymentMode) metaParts.push(String(tx.paymentMode).toUpperCase());
        const metaText = metaParts.join(' • ');

        const noteLines = prefs.showNotes && tx.note
          ? wrapText(ctx, tx.note, Math.max(120, leftMaxW), makeFont(600, 12, font), 3)
          : [];

        const itemLines = prefs.showItems && Array.isArray(tx.items) && tx.items.length > 0
          ? tx.items.slice(0, 8).map((it) => {
              const qty = it.qty ?? 1;
              const rate = formatCurrency(Number(it.rate) || 0);
              const tot = formatCurrency(Number(it.total) || Number(qty) * (Number(it.rate) || 0));
              return `• ${it.name || 'Item'}: ${qty} × ${rate} = ${tot}`;
            })
          : [];

        const leftH =
          tagLines.length * (isCompact ? 18 : 20) +
          (metaText ? 17 : 0) +
          noteLines.length * 16 +
          (itemLines.length ? itemLines.length * 16 + 6 : 0);

        const rightH = amtPillH + (prefs.showRunningBal ? 5 + balPillH : 0);
        const rowH = Math.max(iconCircle, leftH, rightH) + rowPadY * 2;

        if (!measureOnly) {
          drawRoundedBox(
            ctx,
            contentX,
            y,
            contentW,
            rowH,
            theme.isThermal ? 8 : isCompact ? 15 : 19,
            isDiya ? theme.rowGaveBg : theme.rowPaidBg,
            isDiya ? theme.rowGaveBorder : theme.rowPaidBorder,
            1.4,
            theme.isThermal
          );

          // Left directional icon badge
          const icx = contentX + rowPadX + iconCircle / 2;
          const icy = y + rowH / 2;
          drawRoundedBox(
            ctx,
            icx - iconCircle / 2,
            icy - iconCircle / 2,
            iconCircle,
            iconCircle,
            999,
            isDiya ? theme.gaveSolid : theme.paidSolid,
            theme.isMono ? '#09090b' : null,
            theme.isMono ? 1 : 0
          );
          drawArrowIcon(
            ctx,
            icx,
            icy,
            iconCircle * 0.56,
            isDiya ? 'up' : 'down',
            isDiya ? theme.gaveSolidInk : theme.paidSolidInk,
            2.5
          );

          // Left text column
          const ltx = contentX + rowPadX + iconCircle + 14;
          let lty = y + (rowH - leftH) / 2;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.font = tagFont;
          ctx.fillStyle = theme.ink;
          for (const line of tagLines) {
            ctx.fillText(line, ltx, lty);
            lty += isCompact ? 18 : 20;
          }
          if (metaText) {
            ctx.font = makeFont(700, 11.5, font);
            ctx.fillStyle = theme.inkMuted;
            ctx.fillText(truncateToWidth(ctx, metaText, leftMaxW), ltx, lty + 1);
            lty += 17;
          }
          if (noteLines.length) {
            ctx.font = makeFont(600, 12, font);
            ctx.fillStyle = theme.inkSecondary;
            for (const line of noteLines) {
              ctx.fillText(line, ltx, lty + 1);
              lty += 16;
            }
          }
          if (itemLines.length) {
            lty += 5;
            ctx.font = makeFont(600, 11.5, font);
            ctx.fillStyle = theme.inkMuted;
            for (const line of itemLines) {
              ctx.fillText(truncateToWidth(ctx, line, leftMaxW), ltx, lty);
              lty += 16;
            }
          }

          // Right amount + running balance pills (stacked cleanly — ZERO collision!)
          const rRight = contentX + contentW - rowPadX;
          const rTop = y + (rowH - rightH) / 2;
          drawRoundedBox(
            ctx,
            rRight - amtPillW,
            rTop,
            amtPillW,
            amtPillH,
            999,
            isDiya ? theme.gaveSolid : theme.paidSolid,
            theme.isMono ? '#09090b' : null,
            theme.isMono ? 1.2 : 0
          );
          drawCenteredText(ctx, amtText, rRight - amtPillW / 2, rTop + amtPillH / 2, {
            font: amtFont,
            color: isDiya ? theme.gaveSolidInk : theme.paidSolidInk
          });

          if (prefs.showRunningBal) {
            const bx = rRight - balPillW;
            const by = rTop + amtPillH + 5;
            drawRoundedBox(ctx, bx, by, balPillW, balPillH, 999, theme.balPillBg, theme.balPillBorder, 1.1);
            drawArrowIcon(ctx, bx + 11, by + balPillH / 2, 10, 'right', theme.inkMuted, 2);
            drawCenteredText(ctx, balText, bx + 18 + (balPillW - 24) / 2, by + balPillH / 2, {
              font: balFont,
              color: theme.balPillText
            });
          }
        }
        y += rowH + rowGap;
      }

      // Reconciliation row: Earlier Balance / Opening Balance
      if (prefs.showEarlierSummary && earlierSummary) {
        const erH = 40;
        if (!measureOnly) {
          drawRoundedBox(ctx, contentX, y, contentW, erH, 14, theme.cardBg, theme.divider, 1.2, true);
          const ebStr = formatCurrency(earlierSummary.balance);
          const ebFont = makeFont(800, 13, font);
          const ebW = measurePill(ctx, ebStr, ebFont, 10, 68);
          drawCenteredText(ctx, truncateToWidth(ctx, earlierSummary.label, contentW - ebW - 44), contentX + 16, y + erH / 2, {
            align: 'left',
            font: makeFont(700, 12.5, font),
            color: theme.inkMuted
          });
          drawCenteredText(ctx, ebStr, contentX + contentW - 16, y + erH / 2, {
            align: 'right',
            font: ebFont,
            color: theme.ink
          });
        }
        y += erH + gap;
      } else {
        y += gap - rowGap;
      }
    }
  }

  // ── 7. PAYMENT / UPI QR CARD (or Celebratory Cleared Stamp) ──
  const showPayQr = qrVisible && totals.due > 0 && Boolean(images.qrCode);
  const showClearedBanner = totals.isCleared;
  const sigSpace = prefs.showSignature ? 66 : 0;

  if (showPayQr) {
    const qrBox = 188;
    const qrCardH = qrBox + 28;
    if (!measureOnly) {
      drawRoundedBox(ctx, contentX, y, contentW, qrCardH, theme.isThermal ? 8 : 24, theme.cardSolidBg, theme.cardBorder, 1.5, theme.isThermal);

      const leftX = contentX + 26;
      const rightQrX = contentX + contentW - 22 - qrBox;
      const leftMaxW = rightQrX - leftX - 24;
      const cy = y + qrCardH / 2;

      // Left scan-to-pay info
      const tagText = labels.scanToPay;
      const tagFont = makeFont(900, 13.5, font);
      const tagW = Math.min(leftMaxW, measurePill(ctx, tagText, tagFont, 14, 120));
      drawRoundedBox(ctx, leftX, cy - 66, tagW, 30, 999, theme.badgeBg, null);
      drawCenteredText(ctx, tagText, leftX + tagW / 2, cy - 51, {
        font: tagFont,
        color: theme.badgeText
      });

      const qrAmtStr = formatCurrency(totals.due);
      const qrAmtSize = fitFontSize(ctx, qrAmtStr, leftMaxW, 36, 20, 900, font);
      drawCenteredText(ctx, qrAmtStr, leftX, cy - 8, {
        align: 'left',
        font: makeFont(900, qrAmtSize, font),
        color: theme.ink
      });

      if (shop.upiId) {
        const upiFont = makeFont(700, 13.5, font);
        ctx.font = upiFont;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = theme.isMono ? '#09090b' : theme.accentText;
        ctx.fillText(truncateToWidth(ctx, `UPI: ${shop.upiId}`, leftMaxW), leftX, cy + 24);
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = makeFont(600, 12, font);
      ctx.fillStyle = theme.inkMuted;
      ctx.fillText(truncateToWidth(ctx, labels.upiApps, leftMaxW), leftX, cy + 48);

      // Right pure-white high-contrast QR container (guaranteed camera scan!)
      const qy = y + (qrCardH - qrBox) / 2;
      drawRoundedBox(ctx, rightQrX, qy, qrBox, qrBox, 18, '#ffffff', theme.qrBorder, 2);
      ctx.drawImage(images.qrCode, rightQrX + 10, qy + 10, qrBox - 20, qrBox - 20);
    }
    y += qrCardH + gap;
  } else if (showClearedBanner) {
    const clrH = 74;
    if (!measureOnly) {
      const cBg = theme.isMono ? '#f4f4f5' : theme.isThermal ? '#ecfccb' : '#ecfdf5';
      const cBd = theme.isMono ? '#09090b' : theme.isThermal ? '#65a30d' : '#10b981';
      const cInk = theme.isMono ? '#09090b' : theme.isThermal ? '#1a2e05' : '#047857';
      drawRoundedBox(ctx, contentX, y, contentW, clrH, 20, cBg, cBd, 2, theme.isThermal);
      const stampFont = makeFont(900, 18, font);
      ctx.font = stampFont;
      const stampW = ctx.measureText(labels.allClearedStamp).width + 32;
      const startX = contentX + contentW / 2 - stampW / 2;
      drawCheckIcon(ctx, startX + 12, y + 26, 20, cInk, 3);
      drawCenteredText(ctx, labels.allClearedStamp, contentX + contentW / 2 + 12, y + 26, {
        font: stampFont,
        color: cInk
      });
      drawCenteredText(ctx, labels.allClearedSub, contentX + contentW / 2, y + 52, {
        font: makeFont(600, 12.5, font),
        color: cInk
      });
    }
    y += clrH + gap;
  }

  // ── 8. SIGNATURE LINE (Optional) ──
  if (sigSpace > 0) {
    if (!measureOnly) {
      const sigW = 220;
      const sx = contentX + contentW - sigW - 8;
      drawHorizontalRule(ctx, sx, sx + sigW, y + 36, theme.inkMuted, false, 1.3);
      drawCenteredText(ctx, labels.signatureLabel, sx + sigW / 2, y + 52, {
        font: makeFont(700, 11.5, font),
        color: theme.inkMuted
      });
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = makeFont(700, 12, font);
      ctx.fillStyle = theme.inkMuted;
      ctx.fillText(shop.shopName, contentX + 8, y + 52);
    }
    y += sigSpace;
  }

  // ── 9. FOOTER + PERMANENT WATERMARK ──
  const footerLines = wrapText(ctx, model.footerText, contentW - 32, makeFont(700, 14, font), 3);
  const footerH = 14 + footerLines.length * 20 + 28;
  if (!measureOnly) {
    drawHorizontalRule(ctx, contentX, contentX + contentW, y, theme.divider, true, 1.3);
    let fy = y + 14;
    for (const line of footerLines) {
      drawCenteredText(ctx, line, contentX + contentW / 2, fy + 9, {
        font: makeFont(700, 14, font),
        color: theme.inkSecondary
      });
      fy += 20;
    }
    // Permanent watermark with crisp vector heart (never turns into tofu box)
    const wmFont = makeFont(800, 12, font);
    ctx.font = wmFont;
    const wmW = ctx.measureText(model.watermark).width;
    const wmStartX = contentX + contentW / 2 - (wmW + 18) / 2;
    drawCenteredText(ctx, model.watermark, wmStartX + wmW / 2, fy + 12, {
      font: wmFont,
      color: theme.watermarkColor
    });
    drawHeartIcon(
      ctx,
      wmStartX + wmW + 10,
      fy + 12,
      12,
      theme.isMono ? '#09090b' : theme.isThermal ? '#57534e' : '#f43f5e'
    );
  }
  y += footerH + innerPad;

  const sheetH = y - (outerPad + toothH);
  const totalHeight = outerPad + toothH + sheetH + toothH + outerPad;
  return { totalHeight, sheetX, sheetY: outerPad + toothH, sheetW, sheetH, toothH };
};

const drawBackdropAndSheet = (ctx, { totalHeight, sheetX, sheetY, sheetW, sheetH, toothH }, theme) => {
  // 1. Page Background
  if (theme.isGlass) {
    const bg = createLinearGrad(ctx, 0, 0, LOGICAL_WIDTH, totalHeight, theme.pageStops);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, totalHeight);

    // Soft prismatic aurora blobs
    const blobSpecs = [
      { cx: 110, cy: 140, r: 340, color: theme.blobs[0] },
      { cx: LOGICAL_WIDTH - 90, cy: 260, r: 360, color: theme.blobs[1] },
      { cx: 140, cy: totalHeight * 0.68, r: 380, color: theme.blobs[2] },
      { cx: LOGICAL_WIDTH - 100, cy: totalHeight - 160, r: 360, color: theme.blobs[3] }
    ];
    for (const b of blobSpecs) {
      if (!b.color) continue;
      const rg = ctx.createRadialGradient(b.cx, b.cy, 20, b.cx, b.cy, b.r);
      rg.addColorStop(0, b.color);
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, totalHeight);
    }

    // Translucent Liquid Glass outer container card
    ctx.save();
    ctx.shadowColor = 'rgba(30,41,82,0.14)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    drawRoundedBox(ctx, sheetX, sheetY, sheetW, sheetH, theme.sheetRadius, theme.sheetBg, theme.sheetBorder, theme.sheetBorderWidth);
    ctx.restore();
  } else if (theme.isThermal) {
    ctx.fillStyle = '#efeadd';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, totalHeight);

    // Main paper tape body
    ctx.fillStyle = theme.sheetBg;
    ctx.fillRect(sheetX, sheetY, sheetW, sheetH);
    ctx.strokeStyle = theme.sheetBorder;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sheetX, sheetY);
    ctx.lineTo(sheetX, sheetY + sheetH);
    ctx.moveTo(sheetX + sheetW, sheetY);
    ctx.lineTo(sheetX + sheetW, sheetY + sheetH);
    ctx.stroke();

    // Real serrated paper tear edges top & bottom
    drawSerratedEdge(ctx, sheetX, sheetY - toothH, sheetW, 20, toothH, true, theme.sheetBg, theme.sheetBorder);
    drawSerratedEdge(ctx, sheetX, sheetY + sheetH, sheetW, 20, toothH, false, theme.sheetBg, theme.sheetBorder);
  } else if (theme.isMono) {
    ctx.fillStyle = '#f4f4f5';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, totalHeight);
    drawRoundedBox(ctx, sheetX, sheetY, sheetW, sheetH, theme.sheetRadius, theme.sheetBg, theme.sheetBorder, theme.sheetBorderWidth);
  } else {
    ctx.fillStyle = createLinearGrad(ctx, 0, 0, LOGICAL_WIDTH, totalHeight, theme.pageStops);
    ctx.fillRect(0, 0, LOGICAL_WIDTH, totalHeight);
    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.12)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    drawRoundedBox(ctx, sheetX, sheetY, sheetW, sheetH, theme.sheetRadius, theme.sheetBg, theme.sheetBorder, theme.sheetBorderWidth);
    ctx.restore();
  }
};

/**
 * Renders the complete receipt directly on an HTML5 2D Canvas.
 * Guaranteed zero text/pill overflow on Android WebView, WhatsApp, and iOS.
 */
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

  // Pass 1: Measure exact height
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = 16;
  measureCanvas.height = 16;
  const mctx = measureCanvas.getContext('2d');
  const dims = runReceiptLayout(mctx, { model, theme, images, qrVisible, measureOnly: true });

  // Adaptive scale keeps PNG crisp (2x = 1680px wide) without exceeding Android Canvas limits
  const scale = Math.min(2, Math.max(1, MAX_CANVAS_DIM / Math.max(dims.totalHeight, LOGICAL_WIDTH)));
  const outW = Math.round(LOGICAL_WIDTH * scale);
  const outH = Math.round(dims.totalHeight * scale);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  // Pass 2: Paint crisp pixels
  drawBackdropAndSheet(ctx, dims, theme);
  runReceiptLayout(ctx, { model, theme, images, qrVisible, measureOnly: false });

  const dataUrl = canvas.toDataURL('image/png', 0.95);
  if (!dataUrl || !dataUrl.startsWith('data:image/png')) {
    throw new Error('Could not generate receipt PNG');
  }
  return {
    dataUrl,
    width: LOGICAL_WIDTH,
    height: dims.totalHeight,
    pixelWidth: outW,
    pixelHeight: outH,
    scale
  };
};
