import React, { useEffect, useState } from 'react';
import {
  CARD_FORMATS,
  DESIGN_TEMPLATES,
  PAPER_MATERIALS,
  PHOTO_ASSETS,
  formatTanggalIndo,
} from '../data/catalog';
import { InvitationData } from '../types/invitation';
import { buildShareLink, generateQrDataUrl } from '../utils/shareAndExport';
import { OrnamentFrame, WaxSealBadge } from './OrnamentFrame';

interface InvitationCardProps {
  data: InvitationData;
  side: 'front' | 'back';
  scale?: number;
  showPrintGuides?: boolean;
  compact?: boolean;
}

export const InvitationCard: React.FC<InvitationCardProps> = ({
  data,
  side,
  scale = 1,
  showPrintGuides = false,
  compact = false,
}) => {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [imgError, setImgError] = useState<boolean>(false);

  const template = DESIGN_TEMPLATES.find((t) => t.id === data.templateId) || DESIGN_TEMPLATES[0];
  const paper = PAPER_MATERIALS.find((p) => p.id === data.paperId) || PAPER_MATERIALS[0];
  const format = CARD_FORMATS.find((f) => f.id === data.formatId) || CARD_FORMATS[0];

  const isCoupleEvent = data.category === 'pernikahan' || data.category === 'lamaran';

  // Determine effective colors with paper material interaction
  const bgColor =
    data.usePaperColorOverlay && paper.isKraft
      ? paper.swatchColor
      : data.usePaperColorOverlay && paper.isTranslucent
        ? 'rgba(248, 250, 252, 0.78)'
        : data.customBgColor || template.defaultBg;

  const inkColor =
    data.usePaperColorOverlay && paper.inkTextOverride
      ? paper.inkTextOverride
      : data.customInkColor || template.defaultInk;

  const accentColor = data.customAccentColor || template.defaultAccent;

  const fontClass =
    data.fontStyle === 'playfair'
      ? 'font-playfair'
      : data.fontStyle === 'fraunces'
        ? 'font-fraunces'
        : data.fontStyle === 'jakarta'
          ? 'font-ui'
          : 'font-cormorant';

  const foilClass =
    data.finishingId === 'foil-gold'
      ? 'foil-shimmer-text'
      : data.finishingId === 'foil-silver'
        ? 'foil-silver-text'
        : data.finishingId === 'foil-rosegold'
          ? 'foil-rosegold-text'
          : '';

  const embossStyle: React.CSSProperties =
    data.finishingId === 'emboss'
      ? {
          textShadow: template.isDarkTheme
            ? '0 1px 0 rgba(0,0,0,0.6), 0 -1px 0 rgba(255,255,255,0.22)'
            : '0 1px 0 rgba(255,255,255,0.85), 0 -1px 1px rgba(0,0,0,0.18)',
        }
      : {};

  let photoSrc = '';
  if (data.photoPreset === 'custom' && data.customPhotoDataUrl) {
    photoSrc = data.customPhotoDataUrl;
  } else if (data.photoPreset !== 'none' && data.photoPreset !== 'custom') {
    photoSrc = PHOTO_ASSETS[data.photoPreset].src;
  }

  useEffect(() => {
    setImgError(false);
  }, [photoSrc]);

  useEffect(() => {
    let active = true;
    if (side === 'back' && data.showQrOnPrint) {
      const shareUrl = buildShareLink(data, data.activeGuestName);
      generateQrDataUrl(shareUrl, inkColor).then((url) => {
        if (active) setQrUrl(url);
      });
    }
    return () => {
      active = false;
    };
  }, [data, side, inkColor]);

  const initials = `${(data.primaryName || 'A').trim()[0] || 'A'}${isCoupleEvent ? (data.secondaryName || 'B').trim()[0] || 'B' : ''}`.toUpperCase();

  const widthPx = compact ? 310 : format.id === 'square-15' ? 430 : 420;
  const heightPx = compact
    ? format.id === 'square-15'
      ? 310
      : 438
    : format.id === 'square-15'
      ? 430
      : format.id === '5r-classic'
        ? 580
        : 596;

  return (
    <div
      className="relative select-none"
      style={{
        width: widthPx * scale,
        height: heightPx * scale,
      }}
    >
      {/* Print Crop Marks & Bleed Frame */}
      {showPrintGuides && data.showCropMarks && (
        <div className="pointer-events-none absolute -inset-3" aria-hidden="true">
          <div className="absolute top-3 left-0 h-px w-2.5 bg-stone-800" />
          <div className="absolute top-0 left-3 h-2.5 w-px bg-stone-800" />
          <div className="absolute top-3 right-0 h-px w-2.5 bg-stone-800" />
          <div className="absolute top-0 right-3 h-2.5 w-px bg-stone-800" />
          <div className="absolute bottom-3 left-0 h-px w-2.5 bg-stone-800" />
          <div className="absolute bottom-0 left-3 h-2.5 w-px bg-stone-800" />
          <div className="absolute right-0 bottom-3 h-px w-2.5 bg-stone-800" />
          <div className="absolute right-3 bottom-0 h-2.5 w-px bg-stone-800" />
        </div>
      )}

      <div
        className={`relative origin-top-left overflow-hidden shadow-[0_18px_45px_-12px_rgba(28,25,23,0.22)] transition-colors duration-200 ${paper.textureClass} ${paper.isTranslucent ? 'backdrop-blur-md ring-1 ring-white/70' : 'ring-1 ring-stone-900/10'}`}
        style={{
          width: widthPx,
          height: heightPx,
          transform: `scale(${scale})`,
          backgroundColor: bgColor,
          color: inkColor,
        }}
      >
        {/* Optional Bleed Safety Guide */}
        {showPrintGuides && data.showBleedGuide && (
          <div
            className="pointer-events-none absolute inset-2 z-30 border border-dashed border-rose-500/70"
            aria-hidden="true"
          />
        )}

        {/* Acrylic Glossy Edge Reflection */}
        {paper.id === 'acrylic' && (
          <div
            className="pointer-events-none absolute inset-0 z-20 border-2 border-white/60 shadow-[inset_0_0_24px_rgba(255,255,255,0.5)]"
            aria-hidden="true"
          />
        )}

        <OrnamentFrame type={template.ornamentType} accentColor={accentColor} />

        {/* Card Content */}
        <div
          className={`relative z-10 flex h-full flex-col justify-between px-9 py-10 ${data.textAlign === 'left' ? 'items-start text-left' : 'items-center text-center'}`}
        >
          {side === 'front' ? (
            <>
              <div className="w-full space-y-1">
                <p
                  className="text-[10px] font-semibold tracking-[0.22em] uppercase"
                  style={{ color: accentColor }}
                >
                  {data.eventTitle || 'Undangan Resmi'}
                </p>
              </div>

              {/* Photo Frame */}
              {photoSrc && !imgError ? (
                <div
                  className={`relative overflow-hidden border p-1 ${format.id === 'square-15' ? 'h-32 w-32' : 'h-44 w-36'} rounded-t-full rounded-b-sm`}
                  style={{ borderColor: `${accentColor}66` }}
                >
                  <img
                    src={photoSrc}
                    alt={`${data.primaryName} ${data.secondaryName}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="h-full w-full rounded-t-full rounded-b-xs object-cover"
                  />
                </div>
              ) : (
                <div
                  className="flex h-16 w-16 items-center justify-center rounded-full border"
                  style={{ borderColor: `${accentColor}55` }}
                >
                  <span className={`${fontClass} text-xl font-semibold tracking-wider`} style={{ color: accentColor }}>
                    {initials}
                  </span>
                </div>
              )}

              {/* Primary Titles */}
              <div className="w-full space-y-1">
                <h2
                  className={`${fontClass} ${foilClass} text-[32px] leading-[1.08] font-semibold tracking-tight text-balance`}
                  style={!foilClass ? { color: inkColor, ...embossStyle } : embossStyle}
                >
                  {data.primaryName || 'Nama Utama'}
                </h2>

                {isCoupleEvent ? (
                  <>
                    <p
                      className={`${fontClass} text-xl italic`}
                      style={{ color: accentColor }}
                    >
                      &amp;
                    </p>
                    <h2
                      className={`${fontClass} ${foilClass} text-[32px] leading-[1.08] font-semibold tracking-tight text-balance`}
                      style={!foilClass ? { color: inkColor, ...embossStyle } : embossStyle}
                    >
                      {data.secondaryName || 'Nama Pasangan'}
                    </h2>
                  </>
                ) : (
                  data.secondaryName && (
                    <p
                      className={`${fontClass} text-lg italic`}
                      style={{ color: accentColor }}
                    >
                      {data.secondaryName}
                    </p>
                  )
                )}
              </div>

              {/* Date & Venue */}
              <div className="w-full space-y-1.5">
                <div
                  className="mx-auto h-px w-16"
                  style={{
                    backgroundColor: accentColor,
                    opacity: 0.45,
                    marginLeft: data.textAlign === 'left' ? 0 : 'auto',
                  }}
                />
                <p className="pt-1 text-xs font-semibold tracking-wide">
                  {formatTanggalIndo(data.eventDate)}
                </p>
                <p className="text-[11px] opacity-80">{data.session1Venue}</p>
              </div>

              {/* Guest Label Box / Wax Seal */}
              <div className="flex w-full items-end justify-center gap-3 pt-1">
                {data.finishingId === 'wax-seal' && (
                  <WaxSealBadge
                    initials={initials}
                    color={template.isDarkTheme ? '#A67C37' : '#8B2E2E'}
                  />
                )}
                {data.activeGuestName && (
                  <div
                    className="w-full max-w-[240px] border px-3 py-2 text-center"
                    style={{
                      borderColor: `${accentColor}55`,
                      backgroundColor: template.isDarkTheme
                        ? 'rgba(255,255,255,0.04)'
                        : 'rgba(255,255,255,0.52)',
                    }}
                  >
                    <p className="text-[9px] tracking-[0.14em] uppercase opacity-70">
                      Kepada Yth.
                    </p>
                    <p className="truncate text-xs font-semibold">{data.activeGuestName}</p>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* BACK / INSIDE SIDE */
            <>
              <div className="w-full space-y-2">
                <p
                  className="text-[9px] font-semibold tracking-[0.2em] uppercase"
                  style={{ color: accentColor }}
                >
                  {data.eventTitle}
                </p>
                <p className="text-[10.5px] leading-relaxed opacity-85">
                  {data.openingGreeting}
                </p>
              </div>

              {/* Hosts / Couple Names & Parents */}
              <div className="w-full space-y-1.5 py-1">
                <div>
                  <h3 className={`${fontClass} text-xl font-semibold`} style={embossStyle}>
                    {data.primaryName}
                  </h3>
                  <p className="text-[10px] opacity-75">{data.primaryParents}</p>
                </div>

                {isCoupleEvent && (
                  <>
                    <p className={`${fontClass} text-sm italic`} style={{ color: accentColor }}>
                      &amp;
                    </p>
                    <div>
                      <h3 className={`${fontClass} text-xl font-semibold`} style={embossStyle}>
                        {data.secondaryName}
                      </h3>
                      <p className="text-[10px] opacity-75">{data.secondaryParents}</p>
                    </div>
                  </>
                )}
              </div>

              {/* Event Schedule */}
              <div
                className="w-full space-y-2.5 border-y py-3"
                style={{ borderColor: `${accentColor}40` }}
              >
                <div>
                  <p
                    className="text-[9.5px] font-semibold tracking-[0.14em] uppercase"
                    style={{ color: accentColor }}
                  >
                    {data.session1Title}
                  </p>
                  <p className="text-[11px] font-semibold">
                    {formatTanggalIndo(data.eventDate)} · {data.session1Time}
                  </p>
                  <p className="text-[10px] opacity-80">
                    {data.session1Venue} — {data.session1Address}
                  </p>
                </div>

                {data.enableSession2 && (
                  <div className="pt-1">
                    <p
                      className="text-[9.5px] font-semibold tracking-[0.14em] uppercase"
                      style={{ color: accentColor }}
                    >
                      {data.session2Title}
                    </p>
                    <p className="text-[11px] font-semibold">
                      {formatTanggalIndo(data.eventDate)} · {data.session2Time}
                    </p>
                    <p className="text-[10px] opacity-80">
                      {data.session2Venue} — {data.session2Address}
                    </p>
                  </div>
                )}

                {data.dressCode && (
                  <p className="text-[9.5px] opacity-75">
                    Busana: <span className="font-medium">{data.dressCode}</span>
                  </p>
                )}
              </div>

              {/* Closing + QR Code */}
              <div className="flex w-full flex-col items-center gap-2">
                <p className={`${fontClass} text-xs italic leading-snug opacity-85`}>
                  {data.closingNote}
                </p>

                {data.showQrOnPrint && qrUrl && (
                  <div className="flex items-center gap-2.5 pt-1">
                    <img
                      src={qrUrl}
                      alt="QR Code Undangan Website"
                      className="h-12 w-12 shrink-0 rounded-xs bg-white/80 p-0.5"
                    />
                    <div className="text-left">
                      <p className="text-[9px] font-semibold tracking-wider uppercase" style={{ color: accentColor }}>
                        Pindai QR Undangan Digital
                      </p>
                      <p className="text-[9px] opacity-70">
                        Untuk peta Google Maps &amp; konfirmasi RSVP
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
