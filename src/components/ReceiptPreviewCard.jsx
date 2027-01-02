import React from 'react';
import {
  ArrowUp,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Copy,
  Store,
  Camera,
  Calendar,
  Heart
} from 'lucide-react';
import { formatCurrency } from '../utils/whatsapp';

const SerratedDivider = ({ flip = false, color = '#fffdf4', borderColor = '#a8a29e' }) => (
  <svg
    viewBox="0 0 240 10"
    preserveAspectRatio="none"
    className={`w-full h-2.5 block ${flip ? 'rotate-180' : ''}`}
    aria-hidden="true"
  >
    <polygon
      points={Array.from({ length: 16 })
        .map((_, i) => `${i * 15},10 ${i * 15 + 7.5},1 ${(i + 1) * 15},10`)
        .join(' ')}
      fill={color}
      stroke={borderColor}
      strokeWidth="0.6"
    />
  </svg>
);

/**
 * Full-fidelity live receipt preview mirroring `receiptCanvas.js` 1:1.
 * Every pill uses `min-w-0`, `shrink-0`, and `whitespace-nowrap` so numbers
 * never wrap awkwardly or spill out of rounded containers.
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
  const isGood = totals.isCleared || totals.isAdvance;
  const photoFilter = theme.photoGrayscale ? 'grayscale contrast-115' : '';

  const outerStyle = theme.isGlass
    ? {
        background: `linear-gradient(155deg, ${theme.pageStops.join(', ')})`,
        fontFamily: theme.fontFamily
      }
    : theme.isThermal
    ? {
        background: '#efeadd',
        fontFamily: theme.fontFamily
      }
    : theme.isMono
    ? {
        background: '#f4f4f5',
        fontFamily: theme.fontFamily
      }
    : {
        background: `linear-gradient(160deg, ${theme.pageStops.join(', ')})`,
        fontFamily: theme.fontFamily
      };

  const sheetStyle = theme.isGlass
    ? {
        backgroundColor: theme.sheetBg,
        borderColor: theme.sheetBorder,
        borderWidth: '1.5px',
        borderStyle: 'solid'
      }
    : theme.isThermal
    ? {
        backgroundColor: theme.sheetBg,
        borderLeft: `1px solid ${theme.sheetBorder}`,
        borderRight: `1px solid ${theme.sheetBorder}`
      }
    : {
        backgroundColor: theme.sheetBg,
        borderColor: theme.sheetBorder,
        borderWidth: `${theme.sheetBorderWidth}px`,
        borderStyle: 'solid'
      };

  const headerStyle = theme.isMono
    ? { background: '#ffffff', borderBottom: '2px solid #09090b', color: theme.headerInk }
    : theme.isThermal
    ? {
        background: theme.headerBg,
        border: `1px dashed ${theme.headerBorder}`,
        color: theme.headerInk
      }
    : {
        background: `linear-gradient(135deg, ${theme.headerStops.join(', ')})`,
        border: `1px solid ${theme.headerBorder}`,
        color: theme.headerInk
      };

  const heroStyle = isGood
    ? {
        background:
          theme.isGlass && theme.heroClearedStops
            ? `linear-gradient(135deg, ${theme.heroClearedStops.join(', ')})`
            : theme.heroClearedBg,
        border: `1.5px ${theme.isThermal ? 'dashed' : 'solid'} ${theme.heroClearedBorder}`,
        color: theme.heroClearedInk
      }
    : {
        background:
          theme.isGlass && theme.heroStops
            ? `linear-gradient(135deg, ${theme.heroStops.join(', ')})`
            : theme.heroBg,
        border: `1.5px ${theme.isThermal ? 'dashed' : 'solid'} ${theme.heroBorder}`,
        color: theme.heroInk
      };

  const cardSurface = {
    backgroundColor: theme.cardBg,
    border: `1px ${theme.isThermal ? 'dashed' : 'solid'} ${theme.cardBorder}`
  };

  return (
    <div
      className={`${theme.isThermal ? 'p-2.5' : 'p-2'} rounded-[26px] shadow-lg overflow-hidden`}
      style={outerStyle}
    >
      {theme.isThermal && (
        <SerratedDivider color={theme.sheetBg} borderColor={theme.sheetBorder} />
      )}

      <div
        className={`${
          theme.isThermal ? 'rounded-none' : theme.isMono ? 'rounded-[16px]' : 'rounded-[22px]'
        } ${isCompact ? 'p-2.5 space-y-2' : 'p-3 space-y-2.5'}`}
        style={{ ...sheetStyle, color: theme.ink }}
      >
        {/* 1. Shop Header */}
        <div
          className={`${
            theme.isMono
              ? 'px-1 pb-2.5'
              : theme.isThermal
              ? 'rounded-md p-2.5'
              : 'rounded-[18px] p-3'
          } flex items-center justify-between gap-2`}
          style={headerStyle}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {prefs.showShopLogo && (
              shop.logo ? (
                <img
                  src={shop.logo}
                  alt={shop.shopName}
                  className={`w-10 h-10 rounded-[12px] object-cover shrink-0 border ${
                    theme.isMono ? 'border-zinc-900' : 'border-white/50'
                  } ${photoFilter}`}
                />
              ) : (
                <div
                  className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 border"
                  style={{
                    backgroundColor: theme.isMono
                      ? '#09090b'
                      : theme.isThermal
                      ? '#1c1917'
                      : 'rgba(255,255,255,0.2)',
                    borderColor: theme.isMono || theme.isThermal ? 'transparent' : 'rgba(255,255,255,0.35)',
                    color: theme.isRoyal ? theme.badgeText : '#ffffff'
                  }}
                >
                  <Store className="w-5 h-5" />
                </div>
              )
            )}
            <div className="min-w-0">
              <div className="font-black text-[13.5px] leading-tight truncate">
                {shop.shopName}
              </div>
              {prefs.showShopInfo && (shop.ownerName || shop.phone) && (
                <div
                  className="text-[9.5px] font-semibold truncate mt-0.5 tabular-nums"
                  style={{ color: theme.headerSub }}
                >
                  {[shop.ownerName, shop.phone].filter(Boolean).join(' • ')}
                </div>
              )}
              {prefs.showShopInfo && shop.address && (
                <div
                  className="text-[9px] truncate mt-0.5"
                  style={{ color: theme.headerSub }}
                >
                  {shop.address}
                </div>
              )}
            </div>
          </div>

          <div className="text-right shrink-0">
            <span
              className="inline-block px-2 py-0.5 rounded-full text-[8.5px] font-extrabold whitespace-nowrap"
              style={{
                backgroundColor: theme.isMono
                  ? '#09090b'
                  : theme.isThermal
                  ? '#1c1917'
                  : 'rgba(255,255,255,0.22)',
                color: theme.isRoyal ? theme.badgeText : '#ffffff'
              }}
            >
              {model.isLatestMode ? labels.latestBadge : labels.billBadge}
            </span>
            <div className="text-[9.5px] font-bold mt-1 tabular-nums whitespace-nowrap">
              {model.dateFull}
            </div>
            {prefs.showReceiptNo && (
              <div
                className="text-[8px] font-semibold tabular-nums whitespace-nowrap"
                style={{ color: theme.headerSub }}
              >
                #{model.receiptNo}
              </div>
            )}
          </div>
        </div>

        {/* 2. Customer Spotlight Card with Profile Photo */}
        <div
          className={`${theme.isThermal ? 'rounded-md' : 'rounded-[18px]'} p-2.5 flex items-center justify-between gap-2`}
          style={cardSurface}
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {prefs.showCustomerPhoto && (
              <button
                type="button"
                onClick={onTapAddPhoto}
                title={customer.photo ? undefined : model.isHi ? 'फ़ोटो जोड़ें' : 'Add photo'}
                className={`relative shrink-0 ${customer.photo ? '' : 'active:scale-95 transition-transform'}`}
              >
                {customer.photo ? (
                  <img
                    src={customer.photo}
                    alt={customer.name}
                    className={`w-12 h-12 ${
                      theme.isMono ? 'rounded-[12px]' : 'rounded-[15px]'
                    } object-cover border-2 bg-white ${photoFilter}`}
                    style={{
                      borderColor: theme.isMono
                        ? '#09090b'
                        : theme.isThermal
                        ? '#1c1917'
                        : isGood
                        ? '#059669'
                        : theme.accent
                    }}
                  />
                ) : (
                  <div
                    className={`w-12 h-12 ${
                      theme.isMono ? 'rounded-[12px]' : 'rounded-[15px]'
                    } flex items-center justify-center font-black text-lg text-white border-2`}
                    style={{
                      backgroundColor: theme.isMono
                        ? '#18181b'
                        : theme.isThermal
                        ? '#292524'
                        : isGood
                        ? '#059669'
                        : theme.accent,
                      borderColor: theme.isMono
                        ? '#09090b'
                        : theme.isThermal
                        ? '#1c1917'
                        : 'rgba(255,255,255,0.7)'
                    }}
                  >
                    {(Array.from(customer.name.trim())[0] || 'C').toUpperCase()}
                  </div>
                )}
                {!customer.photo && onTapAddPhoto && (
                  <span className="absolute -bottom-1 -right-1 w-4.5 h-4.5 rounded-full bg-white text-slate-900 border border-slate-300 shadow flex items-center justify-center">
                    <Camera className="w-2.5 h-2.5" />
                  </span>
                )}
              </button>
            )}

            <div className="min-w-0">
              <div
                className="text-[8px] font-extrabold tracking-wider uppercase"
                style={{ color: theme.inkMuted }}
              >
                {labels.customerLabel}
              </div>
              <div className="font-black text-[13.5px] leading-tight truncate">
                {customer.name}
              </div>
              {(customer.nickname || customer.village || customer.phone) && (
                <div
                  className="text-[9.5px] font-semibold truncate mt-0.5 tabular-nums"
                  style={{ color: theme.inkMuted }}
                >
                  {[customer.nickname ? `(${customer.nickname})` : '', customer.village, customer.phone]
                    .filter(Boolean)
                    .join(' • ')}
                </div>
              )}
              {prefs.showDueDate && credit.promiseDateLabel && totals.due > 0 && (
                <div
                  className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[8.5px] font-extrabold border whitespace-nowrap"
                  style={{
                    backgroundColor: theme.isMono
                      ? credit.isOverdue ? '#09090b' : '#f4f4f5'
                      : theme.isThermal
                      ? '#f5f0db'
                      : credit.isOverdue ? '#fef3c7' : theme.accentSoft,
                    borderColor: theme.isMono ? '#09090b' : credit.isOverdue ? '#f59e0b' : theme.accentBorder,
                    color: theme.isMono
                      ? credit.isOverdue ? '#ffffff' : '#09090b'
                      : theme.isThermal ? '#1c1917' : credit.isOverdue ? '#92400e' : theme.accentText
                  }}
                >
                  <Calendar className="w-2.5 h-2.5 shrink-0" />
                  <span>
                    {credit.promiseDateLabel}
                    {credit.isOverdue ? ` • ${labels.overdueLabel(credit.daysLate)}` : ''}
                  </span>
                </div>
              )}
            </div>
          </div>

          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black shrink-0 whitespace-nowrap border"
            style={{
              backgroundColor: theme.isMono
                ? isGood ? '#ffffff' : '#09090b'
                : theme.isThermal
                ? isGood ? '#ecfccb' : '#1c1917'
                : isGood ? '#059669' : '#e11d48',
              borderColor: theme.isMono ? '#09090b' : theme.isThermal ? '#1c1917' : 'transparent',
              color: theme.isMono
                ? isGood ? '#09090b' : '#ffffff'
                : theme.isThermal
                ? isGood ? '#1a2e05' : '#fffdf4'
                : '#ffffff'
            }}
          >
            {totals.isCleared ? (
              <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
            ) : !totals.isAdvance ? (
              <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
            ) : null}
            <span>{totals.isAdvance ? `+ ${totals.statusText}` : totals.statusText}</span>
          </span>
        </div>

        {/* 3. Hero Amount to Pay */}
        <div
          className={`${theme.isThermal ? 'rounded-md' : 'rounded-[18px]'} px-3 py-2.5 shadow-sm`}
          style={heroStyle}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold leading-tight truncate">
                {totals.heroTitle}
              </div>
              <div className="text-[9px] font-semibold opacity-85 truncate mt-0.5">
                {totals.heroSub}
              </div>
            </div>
            <div className="text-[clamp(1.25rem,5.5vw,1.65rem)] font-black tabular-nums leading-none shrink-0 whitespace-nowrap">
              {totals.formattedDueSigned}
            </div>
          </div>

          {prefs.showCreditBar && credit.limit > 0 && totals.due > 0 && (
            <div className="mt-2 space-y-1">
              <div className="flex justify-between text-[8.5px] font-bold opacity-85 tabular-nums">
                <span>{labels.limitLabel}: {formatCurrency(credit.limit)}</span>
                <span>{credit.usedPct}%{credit.isOverLimit ? ` • ${labels.overLimitLabel}` : ''}</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/25 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(4, credit.usedPct)}%`,
                    backgroundColor: theme.isMono
                      ? theme.heroInk
                      : credit.usedPct >= 100 ? '#fb7185' : credit.usedPct >= 75 ? '#fbbf24' : '#34d399'
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* 4. Summary: Latest 3-Step Slip OR Full 3-Card Summary + Auto-Wrapping Math Bar */}
        {model.isLatestMode && latestSlip ? (
          <div
            className={`${theme.isThermal ? 'rounded-md' : 'rounded-[18px]'} p-2.5 space-y-1.5`}
            style={cardSurface}
          >
            <div
              className="text-[8.5px] font-extrabold uppercase tracking-wider px-0.5"
              style={{ color: theme.inkMuted }}
            >
              {labels.latestSectionTitle}
            </div>
            <div className="flex items-center justify-between gap-2 px-1 text-[11px] font-bold tabular-nums">
              <span style={{ color: theme.inkSecondary }}>{labels.prevBalLabel}</span>
              <span className="whitespace-nowrap">{formatCurrency(latestSlip.prevBalance)}</span>
            </div>
            {(() => {
              const ltx = latestSlip.tx;
              const isDiya = ltx.type === 'diya';
              return (
                <div
                  className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl border text-[11px] font-extrabold tabular-nums"
                  style={{
                    backgroundColor: isDiya ? theme.gaveBg : theme.paidBg,
                    borderColor: isDiya ? theme.gaveBorder : theme.paidBorder,
                    color: isDiya ? theme.gaveText : theme.paidText
                  }}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: isDiya ? theme.gaveSolid : theme.paidSolid,
                        color: isDiya ? theme.gaveSolidInk : theme.paidSolidInk
                      }}
                    >
                      {isDiya ? <ArrowUp className="w-3 h-3 stroke-[3]" /> : <ArrowDown className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <span className="truncate">
                      {isDiya ? labels.todayCreditLabel : labels.todayPaidLabel} ({ltx.tag})
                    </span>
                  </div>
                  <span className="shrink-0 whitespace-nowrap">
                    {isDiya ? '+' : '−'}{formatCurrency(ltx.amount)}
                  </span>
                </div>
              );
            })()}
            <div
              className="pt-1.5 flex items-center justify-between gap-2 px-1"
              style={{ borderTop: `1px ${theme.dividerDashed ? 'dashed' : 'solid'} ${theme.divider}` }}
            >
              <span className="text-[11.5px] font-black">= {labels.newBalLabel}</span>
              <span
                className="px-2.5 py-0.5 rounded-full text-[12px] font-black tabular-nums whitespace-nowrap shrink-0"
                style={{ backgroundColor: theme.dueBg, color: theme.dueText }}
              >
                {formatCurrency(latestSlip.nextBalance)}
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {/* 3 Clean Summary Cards */}
            <div className="grid grid-cols-3 gap-1.5 tabular-nums">
              {[
                {
                  label: labels.summaryGave,
                  val: formatCurrency(totals.given),
                  bg: theme.gaveBg,
                  bd: theme.gaveBorder,
                  ink: theme.gaveText,
                  Icon: ArrowUp
                },
                {
                  label: labels.summaryPaid,
                  val: formatCurrency(totals.paid),
                  bg: theme.paidBg,
                  bd: theme.paidBorder,
                  ink: theme.paidText,
                  Icon: ArrowDown
                },
                {
                  label: totals.isAdvance ? labels.summaryAdv : totals.isCleared ? labels.summaryClear : labels.summaryDue,
                  val: totals.formattedDueAbs,
                  bg: isGood ? (theme.isMono ? '#ffffff' : theme.isThermal ? '#ecfccb' : '#059669') : theme.dueBg,
                  bd: isGood ? (theme.isMono ? '#09090b' : theme.isThermal ? '#65a30d' : '#047857') : theme.dueBorder,
                  ink: isGood ? (theme.isMono ? '#09090b' : theme.isThermal ? '#1a2e05' : '#ffffff') : theme.dueText,
                  Icon: totals.isCleared ? CheckCircle2 : null,
                  prefix: totals.isAdvance ? '+' : totals.isCleared ? '' : '='
                }
              ].map((card, i) => (
                <div
                  key={i}
                  className={`${theme.isThermal ? 'rounded-md' : 'rounded-[14px]'} px-1.5 py-2 text-center min-w-0 overflow-hidden`}
                  style={{
                    backgroundColor: card.bg,
                    border: `1.5px ${theme.isThermal ? 'dashed' : 'solid'} ${card.bd}`,
                    color: card.ink
                  }}
                >
                  <div className="inline-flex items-center justify-center gap-0.5 text-[8.5px] font-extrabold leading-tight max-w-full">
                    {card.Icon ? <card.Icon className="w-2.5 h-2.5 stroke-[3] shrink-0" /> : <span>{card.prefix}</span>}
                    <span className="truncate">{card.label}</span>
                  </div>
                  <div className="text-[clamp(0.7rem,3.1vw,0.88rem)] font-black leading-tight mt-0.5 whitespace-nowrap">
                    {card.val}
                  </div>
                </div>
              ))}
            </div>

            {/* Auto-wrapping Visual Math Bar */}
            {prefs.showMathBar && (
              <div
                className={`${theme.isThermal ? 'rounded-md' : 'rounded-2xl'} py-1.5 px-2 flex items-center justify-center gap-1 flex-wrap tabular-nums text-[10.5px] font-black`}
                style={cardSurface}
              >
                <span
                  className="px-2 py-0.5 rounded-full border whitespace-nowrap"
                  style={{ backgroundColor: theme.gaveBg, borderColor: theme.gaveBorder, color: theme.gaveText }}
                >
                  {formatCurrency(totals.given)}
                </span>
                <span
                  className="w-4.5 h-4.5 rounded-full flex items-center justify-center text-[10px] shrink-0"
                  style={{ backgroundColor: theme.gaveSolid, color: theme.gaveSolidInk }}
                >
                  −
                </span>
                <span
                  className="px-2 py-0.5 rounded-full border whitespace-nowrap"
                  style={{ backgroundColor: theme.paidBg, borderColor: theme.paidBorder, color: theme.paidText }}
                >
                  {formatCurrency(totals.paid)}
                </span>
                <span
                  className="w-4.5 h-4.5 rounded-full flex items-center justify-center text-[10px] shrink-0"
                  style={{ backgroundColor: theme.dueBg, color: theme.dueText }}
                >
                  =
                </span>
                <span
                  className="px-2 py-0.5 rounded-full border whitespace-nowrap"
                  style={{
                    backgroundColor: isGood ? (theme.isMono ? '#ffffff' : theme.isThermal ? '#ecfccb' : '#059669') : theme.dueBg,
                    borderColor: isGood && theme.isMono ? '#09090b' : 'transparent',
                    color: isGood ? (theme.isMono ? '#09090b' : theme.isThermal ? '#1a2e05' : '#ffffff') : theme.dueText
                  }}
                >
                  {totals.isAdvance ? `+${totals.formattedDueAbs}` : formatCurrency(Math.max(0, totals.due))}
                </span>
              </div>
            )}
          </div>
        )}

        {/* 5. Optional One-Off Custom Note */}
        {model.customNote && (
          <div
            className="rounded-xl px-2.5 py-1.5 text-[10px] font-bold leading-snug border"
            style={{
              backgroundColor: theme.isMono ? '#f4f4f5' : theme.isThermal ? '#fef3c7' : theme.accentSoft,
              borderColor: theme.isMono ? '#71717a' : theme.accentBorder,
              color: theme.isMono ? '#09090b' : theme.accentText
            }}
          >
            <span className="uppercase text-[8.5px] opacity-80 mr-1">{labels.noteLabel}:</span>
            {model.customNote}
          </div>
        )}

        {/* 6. Transaction Rows (Full Statement Mode) */}
        {!model.isLatestMode && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 px-0.5 flex-wrap">
              <span className="text-[9.5px] font-extrabold" style={{ color: theme.ink }}>
                {labels.entriesTitle} ({visibleTxs.length}
                {totals.totalCount > visibleTxs.length ? `/${totals.totalCount}` : ''})
              </span>
              {prefs.showLegend && (
                <div className="flex items-center gap-2 text-[8.5px] font-bold" style={{ color: theme.inkMuted }}>
                  <span className="inline-flex items-center gap-0.5">
                    <span
                      className="w-3 h-3 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: theme.gaveSolid, color: theme.gaveSolidInk }}
                    >
                      <ArrowUp className="w-2 h-2 stroke-[3]" />
                    </span>
                    {labels.legendGave}
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    <span
                      className="w-3 h-3 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: theme.paidSolid, color: theme.paidSolidInk }}
                    >
                      <ArrowDown className="w-2 h-2 stroke-[3]" />
                    </span>
                    {labels.legendPaid}
                  </span>
                </div>
              )}
            </div>

            {visibleTxs.length === 0 ? (
              <div
                className="text-center text-[10.5px] font-semibold py-4 rounded-xl"
                style={{ ...cardSurface, color: theme.inkMuted }}
              >
                {labels.noEntries}
              </div>
            ) : (
              <div className={isCompact ? 'space-y-1' : 'space-y-1.5'}>
                {visibleTxs.map((tx) => {
                  const isDiya = tx.type === 'diya';
                  return (
                    <div
                      key={tx.id}
                      className={`${theme.isThermal ? 'rounded-md' : 'rounded-[15px]'} ${
                        isCompact ? 'px-2 py-1.5' : 'px-2.5 py-2'
                      } flex items-center justify-between gap-2 border`}
                      style={{
                        backgroundColor: isDiya ? theme.rowGaveBg : theme.rowPaidBg,
                        borderColor: isDiya ? theme.rowGaveBorder : theme.rowPaidBorder,
                        borderStyle: theme.isThermal ? 'dashed' : 'solid'
                      }}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span
                          className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: isDiya ? theme.gaveSolid : theme.paidSolid,
                            color: isDiya ? theme.gaveSolidInk : theme.paidSolidInk,
                            border: theme.isMono ? '1px solid #09090b' : 'none'
                          }}
                        >
                          {isDiya ? <ArrowUp className="w-3.5 h-3.5 stroke-[3]" /> : <ArrowDown className="w-3.5 h-3.5 stroke-[3]" />}
                        </span>
                        <div className="min-w-0">
                          <div className="font-extrabold text-[11px] leading-tight truncate">
                            {tx.tag}
                          </div>
                          <div
                            className="text-[9px] font-semibold tabular-nums truncate"
                            style={{ color: theme.inkMuted }}
                          >
                            {tx.dateShort}
                            {prefs.showPaymentMode && !isDiya && tx.paymentMode
                              ? ` • ${String(tx.paymentMode).toUpperCase()}`
                              : ''}
                          </div>
                          {prefs.showNotes && tx.note && (
                            <div
                              className="text-[9px] leading-snug line-clamp-2 mt-0.5"
                              style={{ color: theme.inkSecondary }}
                            >
                              {tx.note}
                            </div>
                          )}
                          {prefs.showItems && Array.isArray(tx.items) && tx.items.length > 0 && (
                            <div className="mt-0.5 space-y-0.5">
                              {tx.items.slice(0, 6).map((it, i) => (
                                <div
                                  key={i}
                                  className="text-[8.5px] tabular-nums truncate"
                                  style={{ color: theme.inkMuted }}
                                >
                                  • {it.name}: {it.qty} × {formatCurrency(it.rate)} = {formatCurrency(Number(it.total) || Number(it.qty) * Number(it.rate))}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Stacked pills on the right — mathematically zero collision */}
                      <div className="flex flex-col items-end gap-1 shrink-0 tabular-nums">
                        <span
                          className="px-2 py-0.5 rounded-full text-[10.5px] font-black whitespace-nowrap"
                          style={{
                            backgroundColor: isDiya ? theme.gaveSolid : theme.paidSolid,
                            color: isDiya ? theme.gaveSolidInk : theme.paidSolidInk,
                            border: theme.isMono ? '1px solid #09090b' : 'none'
                          }}
                        >
                          {isDiya ? '+' : '−'}{formatCurrency(tx.amount)}
                        </span>
                        {prefs.showRunningBal && (
                          <span
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[8.5px] font-extrabold border whitespace-nowrap"
                            style={{
                              backgroundColor: theme.balPillBg,
                              borderColor: theme.balPillBorder,
                              color: theme.balPillText
                            }}
                          >
                            <ArrowRight className="w-2 h-2 opacity-60 shrink-0" />
                            {formatCurrency(tx.runningBalance)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}

                {prefs.showEarlierSummary && earlierSummary && (
                  <div
                    className="rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2 text-[9.5px] font-bold border border-dashed"
                    style={{
                      backgroundColor: theme.cardBg,
                      borderColor: theme.divider,
                      color: theme.inkMuted
                    }}
                  >
                    <span className="truncate">{earlierSummary.label}</span>
                    <span className="tabular-nums font-black shrink-0" style={{ color: theme.ink }}>
                      {formatCurrency(earlierSummary.balance)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 7. UPI QR Payment Card OR Cleared Stamp */}
        {prefs.showQr && model.hasUpi && totals.due > 0 && qrCodeDataUrl ? (
          <div
            className={`${theme.isThermal ? 'rounded-md' : 'rounded-[18px]'} p-2.5 flex items-center justify-between gap-3 border`}
            style={{
              backgroundColor: theme.cardSolidBg,
              borderColor: theme.cardBorder,
              borderStyle: theme.isThermal ? 'dashed' : 'solid'
            }}
          >
            <div className="min-w-0 flex-1 space-y-1">
              <span
                className="inline-block px-2 py-0.5 rounded-full text-[8.5px] font-black whitespace-nowrap"
                style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
              >
                {labels.scanToPay}
              </span>
              <div className="text-base font-black tabular-nums leading-tight">
                {formatCurrency(totals.due)}
              </div>
              <button
                type="button"
                onClick={onCopyUpi}
                className="inline-flex items-center gap-1 text-[9.5px] font-bold max-w-full"
                style={{ color: theme.isMono ? '#09090b' : theme.accentText }}
              >
                <span className="truncate">{shop.upiId}</span>
                <Copy className="w-2.5 h-2.5 shrink-0" />
              </button>
              <div className="text-[8px] font-semibold" style={{ color: theme.inkMuted }}>
                {labels.upiApps}
              </div>
            </div>

            <button
              type="button"
              onClick={onTapQr}
              className="p-1.5 rounded-xl bg-white border-2 shrink-0 shadow-sm active:scale-95 transition-transform"
              style={{ borderColor: theme.qrBorder }}
            >
              <img
                src={qrCodeDataUrl}
                alt="UPI QR"
                className="w-20 h-20 object-contain block"
              />
            </button>
          </div>
        ) : totals.isCleared ? (
          <div
            className="rounded-[16px] p-2.5 text-center border-2"
            style={{
              backgroundColor: theme.isMono ? '#f4f4f5' : theme.isThermal ? '#ecfccb' : '#ecfdf5',
              borderColor: theme.isMono ? '#09090b' : theme.isThermal ? '#65a30d' : '#10b981',
              color: theme.isMono ? '#09090b' : theme.isThermal ? '#1a2e05' : '#047857',
              borderStyle: theme.isThermal ? 'dashed' : 'solid'
            }}
          >
            <div className="inline-flex items-center gap-1 text-xs font-black">
              <CheckCircle2 className="w-4 h-4" />
              <span>{labels.allClearedStamp}</span>
            </div>
            <div className="text-[9.5px] font-semibold mt-0.5">{labels.allClearedSub}</div>
          </div>
        ) : null}

        {/* 8. Optional Signature Line */}
        {prefs.showSignature && (
          <div className="pt-4 flex items-end justify-between px-1">
            <span className="text-[9px] font-bold truncate" style={{ color: theme.inkMuted }}>
              {shop.shopName}
            </span>
            <div className="text-center w-28 shrink-0">
              <div className="border-b mb-1" style={{ borderColor: theme.inkMuted }} />
              <div className="text-[8.5px] font-bold" style={{ color: theme.inkMuted }}>
                {labels.signatureLabel}
              </div>
            </div>
          </div>
        )}

        {/* 9. Footer & Permanent Watermark */}
        <div
          className="pt-2 text-center"
          style={{ borderTop: `1px dashed ${theme.divider}` }}
        >
          <div className="text-[9.5px] font-bold" style={{ color: theme.inkSecondary }}>
            {model.footerText}
          </div>
          <div
            className="inline-flex items-center gap-1 text-[8.5px] font-extrabold mt-0.5"
            style={{ color: theme.watermarkColor }}
          >
            <span>{model.watermark}</span>
            <Heart
              className="w-2.5 h-2.5 fill-current"
              style={{ color: theme.isMono ? '#09090b' : theme.isThermal ? '#57534e' : '#f43f5e' }}
            />
          </div>
        </div>
      </div>

      {theme.isThermal && (
        <SerratedDivider flip color={theme.sheetBg} borderColor={theme.sheetBorder} />
      )}
    </div>
  );
};
