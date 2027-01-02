import React from 'react';
import { CheckCircle2, Copy, Camera, Calendar, Heart } from 'lucide-react';
import { formatReceiptMoney, getQrSizeSpec } from '../utils/receiptModel';

export const QrScanCorners = ({ color = '#0f172a', size = 20 }) => {
  const s = `${size}px`;
  const border = `3px solid ${color}`;
  return (
    <>
      <span className="absolute top-1.5 left-1.5 rounded-tl-md pointer-events-none" style={{ width: s, height: s, borderTop: border, borderLeft: border }} />
      <span className="absolute top-1.5 right-1.5 rounded-tr-md pointer-events-none" style={{ width: s, height: s, borderTop: border, borderRight: border }} />
      <span className="absolute bottom-1.5 left-1.5 rounded-bl-md pointer-events-none" style={{ width: s, height: s, borderBottom: border, borderLeft: border }} />
      <span className="absolute bottom-1.5 right-1.5 rounded-br-md pointer-events-none" style={{ width: s, height: s, borderBottom: border, borderRight: border }} />
    </>
  );
};

export const ReceiptStamp = ({ text, isDark = false, isMono = false }) => {
  if (!text) return null;
  const isPaid = text === 'PAID' || text === 'VERIFIED';
  const color = isMono ? '#09090b' : isPaid ? (isDark ? '#34d399' : '#059669') : isDark ? '#fb7185' : '#e11d48';
  return (
    <span
      className="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-black tracking-[0.14em] uppercase -rotate-6 select-none"
      style={{ color, border: `2px solid ${color}`, opacity: 0.85 }}
    >
      {text}
    </span>
  );
};

/**
 * Receipt Studio v3 — Minimal, serene, deeply customizable Khata receipt preview.
 * Mirrors `receiptCanvas.js` 1:1 across all 8 styles, 6 accents, 3 QR sizes,
 * 3 QR frames, header alignments, font vibes, stamps, and currency formats.
 */
export const ReceiptPreviewCard = ({
  model,
  theme,
  qrCodeDataUrl = '',
  onTapQr,
  onCopyUpi,
  onTapAddPhoto
}) => {
  if (!model || !theme) return null;
  const { prefs, labels, shop, customer, totals, credit, visibleTxs, earlierSummary, latestSlip } = model;
  const isCompact = prefs.density === 'compact';
  const isSharp = prefs.corners === 'sharp';
  const isCentered = prefs.headerAlign === 'centered';
  const fmt = (v) => formatReceiptMoney(v, prefs.currencyStyle);
  const qrSpec = getQrSizeSpec(prefs.qrSize);
  const photoFilter = theme.photoGrayscale ? 'grayscale contrast-115' : '';
  const dash = theme.isThermal;

  const cornerRadius = theme.isThermal ? '8px' : isSharp ? '10px' : '24px';
  const outerRadius = isSharp ? '14px' : '28px';

  return (
    <div
      className="p-2.5 shadow-sm overflow-hidden"
      style={{ background: theme.outerBg, borderRadius: outerRadius, fontFamily: theme.fontFamily }}
    >
      <div
        className={`relative overflow-hidden shadow-sm ${isCompact ? 'p-4 space-y-3.5' : 'p-5 space-y-4.5'}`}
        style={{
          backgroundColor: theme.cardBg,
          border: `${theme.cardBorderWidth}px ${dash ? 'dashed' : 'solid'} ${theme.cardBorder}`,
          borderRadius: cornerRadius,
          color: theme.ink
        }}
      >
        {/* Optional Top Accent Stripe */}
        {theme.topBar && (
          <div
            className="absolute top-0 left-0 right-0 h-[5px]"
            style={{ background: theme.topBar }}
          />
        )}

        {/* 1. Header (Split OR Centered) */}
        <div
          className={`${theme.topBar ? 'pt-1.5' : ''} pb-3 ${
            isCentered ? 'flex flex-col items-center text-center gap-1.5' : 'flex items-start justify-between gap-2'
          }`}
          style={{ borderBottom: `1px ${dash ? 'dashed' : 'solid'} ${theme.hairline}` }}
        >
          <div className={isCentered ? 'flex flex-col items-center gap-1.5' : 'flex items-center gap-2.5 min-w-0'}>
            {prefs.showShopLogo && shop.logo && (
              <img
                src={shop.logo}
                alt={shop.shopName}
                className={`w-10 h-10 object-cover shrink-0 border ${photoFilter}`}
                style={{ borderRadius: isSharp ? '6px' : '12px', borderColor: theme.hairline }}
              />
            )}
            <div className="min-w-0">
              {prefs.badgeText && (
                <span
                  className="inline-block px-2 py-0.5 rounded-full text-[9px] font-extrabold tracking-[0.08em] uppercase mb-1"
                  style={{ backgroundColor: theme.accentSoft, color: theme.accent }}
                >
                  {prefs.badgeText}
                </span>
              )}
              <div className="font-extrabold text-[15px] leading-tight truncate">
                {shop.shopName}
              </div>
              {prefs.showShopInfo && (shop.phone || shop.address) && (
                <div className="text-[10.5px] truncate mt-0.5 tabular-nums" style={{ color: theme.muted }}>
                  {[shop.phone, shop.address].filter(Boolean).join(' • ')}
                </div>
              )}
            </div>
          </div>

          <div className={isCentered ? 'flex items-center gap-2 text-[10px] tabular-nums' : 'text-right shrink-0 tabular-nums'} style={{ color: theme.muted }}>
            <span className="font-bold" style={{ color: theme.ink }}>
              {model.dateFull}{prefs.showTime && model.timeShort ? ` • ${model.timeShort}` : ''}
            </span>
            {prefs.showReceiptNo && (
              <span className={isCentered ? '' : 'block mt-0.5 text-[9.5px]'}>
                #{model.receiptNo}
              </span>
            )}
          </div>
        </div>

        {/* 2. Customer Avatar + Single Calm Hero Balance */}
        <div className="relative text-center space-y-2 py-1">
          {model.stampText && (
            <div className="absolute right-0 top-0">
              <ReceiptStamp text={model.stampText} isDark={theme.isDark} isMono={theme.isMono} />
            </div>
          )}

          {prefs.showCustomerPhoto && (
            <button
              type="button"
              onClick={onTapAddPhoto}
              className="relative inline-flex items-center justify-center mx-auto"
            >
              {customer.photo ? (
                <img
                  src={customer.photo}
                  alt={customer.name}
                  className={`w-13 h-13 rounded-full object-cover border-2 bg-white shadow-sm ${photoFilter}`}
                  style={{ borderColor: theme.isMono ? '#09090b' : theme.hairline }}
                />
              ) : (
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-white font-extrabold text-base shadow-sm"
                  style={{ backgroundColor: theme.isMono ? '#18181b' : theme.isThermal ? '#292524' : theme.accent }}
                >
                  {(Array.from(customer.name.trim())[0] || 'C').toUpperCase()}
                </div>
              )}
              {!customer.photo && onTapAddPhoto && (
                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-white text-slate-900 border border-slate-200 shadow flex items-center justify-center">
                  <Camera className="w-2.5 h-2.5" />
                </span>
              )}
            </button>
          )}

          <div>
            <div
              className="text-[10.5px] font-extrabold uppercase tracking-[0.09em]"
              style={{ color: totals.isCleared || totals.isAdvance ? theme.paidColor : theme.accent }}
            >
              {totals.isAdvance ? labels.statusAdvance : totals.isCleared ? labels.heroClearTitle : labels.heroDueTitle}
            </div>
            <div className="text-[2.65rem] leading-none font-black tracking-[-0.035em] tabular-nums mt-1">
              {totals.formattedDueSigned}
            </div>
            <div className="text-[12.5px] font-semibold mt-1.5" style={{ color: theme.muted }}>
              {customer.name}
              {customer.nickname ? ` (${customer.nickname})` : ''}
              {customer.phone ? ` • ${customer.phone}` : ''}
            </div>

            {prefs.showDueDate && credit.promiseDateLabel && totals.due > 0 && (
              <div
                className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                style={{ backgroundColor: theme.accentSoft, color: credit.isOverdue && !theme.isMono ? theme.dueColor : theme.ink }}
              >
                <Calendar className="w-2.5 h-2.5" />
                <span>
                  {credit.promiseDateLabel}
                  {credit.isOverdue ? ` • ${labels.overdueLabel(credit.daysLate)}` : ''}
                </span>
              </div>
            )}
          </div>

          {prefs.showCreditBar && credit.limit > 0 && totals.due > 0 && (
            <div className="max-w-[240px] mx-auto pt-1 space-y-1">
              <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: theme.hairline }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.max(4, credit.usedPct)}%`, backgroundColor: credit.usedPct >= 100 ? theme.dueColor : theme.accent }}
                />
              </div>
              <div className="flex justify-between text-[9px] font-semibold tabular-nums" style={{ color: theme.muted }}>
                <span>{labels.limitLabel}: {fmt(credit.limit)}</span>
                <span>{credit.usedPct}%</span>
              </div>
            </div>
          )}
        </div>

        {/* 3. Summary Bar */}
        {!model.isLatestMode && prefs.showMathBar && (
          <div
            className="grid grid-cols-3 gap-1 py-2.5 text-center tabular-nums"
            style={{
              borderTop: `1px ${dash ? 'dashed' : 'solid'} ${theme.hairline}`,
              borderBottom: `1px ${dash ? 'dashed' : 'solid'} ${theme.hairline}`
            }}
          >
            <div>
              <div className="text-[9.5px] font-semibold" style={{ color: theme.muted }}>{labels.summaryGave}</div>
              <div className="text-[13px] font-extrabold mt-0.5" style={{ color: theme.dueColor }}>{fmt(totals.given)}</div>
            </div>
            <div style={{ borderLeft: `1px solid ${theme.hairline}`, borderRight: `1px solid ${theme.hairline}` }}>
              <div className="text-[9.5px] font-semibold" style={{ color: theme.muted }}>{labels.summaryPaid}</div>
              <div className="text-[13px] font-extrabold mt-0.5" style={{ color: theme.paidColor }}>{fmt(totals.paid)}</div>
            </div>
            <div>
              <div className="text-[9.5px] font-semibold" style={{ color: theme.muted }}>
                {totals.isAdvance ? labels.summaryAdv : totals.isCleared ? labels.summaryClear : labels.summaryDue}
              </div>
              <div className="text-[13px] font-extrabold mt-0.5" style={{ color: theme.ink }}>{totals.formattedDueAbs}</div>
            </div>
          </div>
        )}

        {/* Latest Entry 3-Line Slip */}
        {model.isLatestMode && latestSlip && (
          <div
            className="py-2.5 space-y-2 text-[12px] tabular-nums"
            style={{
              borderTop: `1px ${dash ? 'dashed' : 'solid'} ${theme.hairline}`,
              borderBottom: `1px ${dash ? 'dashed' : 'solid'} ${theme.hairline}`
            }}
          >
            <div className="flex justify-between">
              <span style={{ color: theme.muted }}>{labels.prevBalLabel}</span>
              <span className="font-bold">{fmt(latestSlip.prevBalance)}</span>
            </div>
            <div className="flex justify-between font-bold" style={{ color: latestSlip.tx.type === 'diya' ? theme.dueColor : theme.paidColor }}>
              <span>{latestSlip.tx.tag}</span>
              <span>{latestSlip.tx.type === 'diya' ? '+' : '−'}{fmt(latestSlip.tx.amount)}</span>
            </div>
            <div className="flex justify-between text-[13.5px] font-extrabold pt-1.5" style={{ borderTop: `1px dashed ${theme.hairline}` }}>
              <span>{labels.newBalLabel}</span>
              <span>{fmt(latestSlip.nextBalance)}</span>
            </div>
          </div>
        )}

        {model.customNote && (
          <div className="text-center text-[11px] font-medium italic px-2" style={{ color: theme.muted }}>
            “{model.customNote}”
          </div>
        )}

        {/* 4. Hairline Entries List */}
        {!model.isLatestMode && visibleTxs.length > 0 && (
          <div>
            <div className="flex justify-between text-[9.5px] font-bold uppercase tracking-wider pb-1.5" style={{ color: theme.muted }}>
              <span>{labels.entriesTitle}</span>
              <span>{labels.summaryDue}</span>
            </div>
            {visibleTxs.map((tx, idx) => {
              const isDiya = tx.type === 'diya';
              return (
                <div
                  key={tx.id}
                  className={`${isCompact ? 'py-1.5' : 'py-2.5'} flex items-start justify-between gap-3`}
                  style={idx < visibleTxs.length - 1 ? { borderBottom: `1px ${dash ? 'dashed' : 'solid'} ${theme.hairline}` } : undefined}
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-bold truncate">{tx.tag}</div>
                    <div className="text-[10px] tabular-nums mt-0.5" style={{ color: theme.muted }}>
                      {tx.dateShort}
                      {prefs.showPaymentMode && !isDiya && tx.paymentMode ? ` • ${String(tx.paymentMode).toUpperCase()}` : ''}
                    </div>
                    {prefs.showNotes && tx.note && (
                      <div className="text-[10px] line-clamp-2 mt-0.5" style={{ color: theme.muted }}>{tx.note}</div>
                    )}
                    {prefs.showItems && Array.isArray(tx.items) && tx.items.length > 0 && (
                      <div className="mt-0.5 space-y-0.5">
                        {tx.items.slice(0, 5).map((it, i) => (
                          <div key={i} className="text-[9.5px] tabular-nums truncate" style={{ color: theme.muted }}>
                            • {it.name}: {it.netQty ?? it.qty}{it.unit ? ` ${it.unit}` : ''} × {fmt(it.rate)}{it.priceUnit || it.unit ? `/${it.priceUnit || it.unit}` : ''}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-[13px] font-extrabold" style={{ color: isDiya ? theme.dueColor : theme.paidColor }}>
                      {isDiya ? '+' : '−'}{fmt(tx.amount)}
                    </div>
                    {prefs.showRunningBal && (
                      <div className="text-[9.5px] font-medium mt-0.5" style={{ color: theme.muted }}>
                        {fmt(tx.runningBalance)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {prefs.showEarlierSummary && earlierSummary && (
              <div
                className="pt-2 mt-1 flex justify-between text-[10.5px] font-semibold tabular-nums"
                style={{ borderTop: `1px dashed ${theme.hairline}`, color: theme.muted }}
              >
                <span className="truncate">{earlierSummary.label}</span>
                <span className="shrink-0 font-bold" style={{ color: theme.ink }}>{fmt(earlierSummary.balance)}</span>
              </div>
            )}
          </div>
        )}

        {/* 5. CENTERPIECE CUSTOMIZABLE BIG QR CODE */}
        {prefs.showQr && model.hasUpi && totals.due > 0 && qrCodeDataUrl ? (
          <div
            className="pt-4 flex flex-col items-center text-center space-y-2.5"
            style={{ borderTop: `1px dashed ${theme.hairline}` }}
          >
            <button
              type="button"
              onClick={onTapQr}
              className="relative p-3.5 transition-transform active:scale-97"
              style={{
                backgroundColor: prefs.qrFrame === 'halo' ? theme.qrHaloBg : 'transparent',
                borderRadius: isSharp ? '10px' : '26px'
              }}
            >
              {prefs.qrFrame === 'corners' && (
                <QrScanCorners color={theme.isMono ? '#09090b' : theme.accent} size={22} />
              )}
              <div
                className="p-2.5 bg-white shadow-sm"
                style={{
                  borderRadius: isSharp ? '6px' : '18px',
                  border: prefs.qrFrame === 'clean' ? (theme.isMono ? '2px solid #09090b' : '1px solid rgba(15,23,42,0.14)') : '1px solid rgba(15,23,42,0.06)'
                }}
              >
                <img
                  src={qrCodeDataUrl}
                  alt="UPI QR"
                  style={{ width: `${qrSpec.previewPx}px`, height: `${qrSpec.previewPx}px` }}
                  className="object-contain block"
                />
              </div>
            </button>

            <div className="space-y-0.5">
              <div className="text-[15px] font-extrabold tabular-nums" style={{ color: theme.ink }}>
                {model.qrCaptionText} {fmt(totals.due)}
              </div>
              {prefs.showUpiId && (
                <button
                  type="button"
                  onClick={onCopyUpi}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold"
                  style={{ color: theme.isMono ? '#09090b' : theme.accent }}
                >
                  <span>{shop.upiId}</span>
                  <Copy className="w-3 h-3" />
                </button>
              )}
              {prefs.showAppsLine && (
                <div className="text-[9.5px] font-medium" style={{ color: theme.muted }}>
                  {labels.upiApps}
                </div>
              )}
            </div>
          </div>
        ) : totals.isCleared ? (
          <div className="pt-3 text-center" style={{ borderTop: `1px dashed ${theme.hairline}` }}>
            <div
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold"
              style={{
                backgroundColor: theme.isMono ? '#f4f4f5' : theme.isDark ? 'rgba(16,185,129,0.16)' : '#ecfdf5',
                color: theme.paidColor,
                border: `1.5px solid ${theme.paidColor}`
              }}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{labels.allClearedStamp}</span>
            </div>
            <div className="text-[10px] font-medium mt-1" style={{ color: theme.muted }}>
              {labels.allClearedSub}
            </div>
          </div>
        ) : null}

        {prefs.showSignature && (
          <div className="pt-4 flex items-end justify-between">
            <span className="text-[9.5px] font-semibold truncate" style={{ color: theme.muted }}>{shop.shopName}</span>
            <div className="w-28 text-center">
              <div className="border-b mb-1" style={{ borderColor: theme.muted }} />
              <div className="text-[9px] font-semibold" style={{ color: theme.muted }}>{labels.signatureLabel}</div>
            </div>
          </div>
        )}

        <div className="pt-2 text-center space-y-0.5">
          <div className="text-[10.5px] font-semibold" style={{ color: theme.ink }}>{model.footerText}</div>
          <div className="inline-flex items-center gap-1 text-[9px] font-semibold" style={{ color: theme.watermarkColor }}>
            <span>{model.watermark}</span>
            <Heart className="w-2.5 h-2.5 fill-current" style={{ color: theme.isMono ? '#09090b' : '#f43f5e' }} />
          </div>
        </div>
      </div>
    </div>
  );
};
