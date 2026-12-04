import React from 'react';
import { DesignTemplate } from '../types/invitation';

interface OrnamentFrameProps {
  type: DesignTemplate['ornamentType'];
  accentColor: string;
}

export const OrnamentFrame: React.FC<OrnamentFrameProps> = ({ type, accentColor }) => {
  if (type === 'javanese') {
    return (
      <div className="pointer-events-none absolute inset-3.5" aria-hidden="true">
        <div
          className="h-full w-full border"
          style={{ borderColor: accentColor, opacity: 0.65 }}
        />
        <div
          className="absolute inset-1.5 border"
          style={{ borderColor: accentColor, opacity: 0.3 }}
        />
        {/* Top Gunungan motif */}
        <svg
          viewBox="0 0 120 40"
          className="absolute -top-1 left-1/2 h-8 w-24 -translate-x-1/2"
          fill="none"
        >
          <path
            d="M60 4 C48 16 34 22 14 28 C34 28 48 32 60 36 C72 32 86 28 106 28 C86 22 72 16 60 4 Z"
            stroke={accentColor}
            strokeWidth="1.2"
            fill={accentColor}
            fillOpacity="0.1"
          />
          <circle cx="60" cy="20" r="3" fill={accentColor} />
        </svg>
        {/* Corner Kawung motifs */}
        {['top-0 left-0', 'top-0 right-0 -scale-x-100', 'bottom-0 left-0 -scale-y-100', 'bottom-0 right-0 scale-[-1]'].map(
          (pos, idx) => (
            <svg
              key={idx}
              viewBox="0 0 40 40"
              className={`absolute ${pos} h-8 w-8`}
              fill="none"
            >
              <path d="M4 36 V10 Q4 4 10 4 H36" stroke={accentColor} strokeWidth="1.4" />
              <path d="M10 24 C10 14 14 10 24 10" stroke={accentColor} strokeWidth="1" opacity="0.6" />
              <circle cx="10" cy="10" r="2" fill={accentColor} />
            </svg>
          )
        )}
      </div>
    );
  }

  if (type === 'botanical' || type === 'floral-arch') {
    return (
      <div className="pointer-events-none absolute inset-4" aria-hidden="true">
        <div
          className="h-full w-full rounded-t-[140px] border"
          style={{ borderColor: accentColor, opacity: 0.4 }}
        />
        {/* Delicate olive & leaf sprigs top corners */}
        <svg
          viewBox="0 0 80 80"
          className="absolute -top-2 -left-2 h-16 w-16"
          fill="none"
        >
          <path d="M10 64 Q18 30 56 12" stroke={accentColor} strokeWidth="1.2" />
          <ellipse cx="26" cy="36" rx="7" ry="3" transform="rotate(-35 26 36)" fill={accentColor} fillOpacity="0.22" stroke={accentColor} strokeWidth="0.9" />
          <ellipse cx="38" cy="24" rx="7" ry="3" transform="rotate(-20 38 24)" fill={accentColor} fillOpacity="0.22" stroke={accentColor} strokeWidth="0.9" />
          <ellipse cx="20" cy="48" rx="6" ry="2.8" transform="rotate(-55 20 48)" fill={accentColor} fillOpacity="0.22" stroke={accentColor} strokeWidth="0.9" />
        </svg>
        <svg
          viewBox="0 0 80 80"
          className="absolute -right-2 -bottom-2 h-16 w-16 rotate-180"
          fill="none"
        >
          <path d="M10 64 Q18 30 56 12" stroke={accentColor} strokeWidth="1.2" />
          <ellipse cx="26" cy="36" rx="7" ry="3" transform="rotate(-35 26 36)" fill={accentColor} fillOpacity="0.22" stroke={accentColor} strokeWidth="0.9" />
          <ellipse cx="38" cy="24" rx="7" ry="3" transform="rotate(-20 38 24)" fill={accentColor} fillOpacity="0.22" stroke={accentColor} strokeWidth="0.9" />
          <ellipse cx="20" cy="48" rx="6" ry="2.8" transform="rotate(-55 20 48)" fill={accentColor} fillOpacity="0.22" stroke={accentColor} strokeWidth="0.9" />
        </svg>
      </div>
    );
  }

  if (type === 'art-deco') {
    return (
      <div className="pointer-events-none absolute inset-3.5" aria-hidden="true">
        <div className="h-full w-full border" style={{ borderColor: accentColor, opacity: 0.7 }} />
        <div className="absolute inset-2 border" style={{ borderColor: accentColor, opacity: 0.35 }} />
        {['top-0 left-0', 'top-0 right-0 -scale-x-100', 'bottom-0 left-0 -scale-y-100', 'bottom-0 right-0 scale-[-1]'].map(
          (pos, idx) => (
            <svg key={idx} viewBox="0 0 36 36" className={`absolute ${pos} h-7 w-7`} fill="none">
              <path d="M2 24 H14 V14 H24 V2" stroke={accentColor} strokeWidth="1.4" />
              <rect x="4" y="4" width="6" height="6" stroke={accentColor} strokeWidth="1" />
            </svg>
          )
        )}
      </div>
    );
  }

  if (type === 'celestial') {
    return (
      <div className="pointer-events-none absolute inset-4" aria-hidden="true">
        <div className="h-full w-full border" style={{ borderColor: accentColor, opacity: 0.4 }} />
        <svg viewBox="0 0 100 32" className="absolute top-1 left-1/2 h-6 w-20 -translate-x-1/2" fill="none">
          <path d="M50 3 L52 12 L61 14 L52 16 L50 25 L48 16 L39 14 L48 12 Z" fill={accentColor} />
          <circle cx="24" cy="14" r="1.6" fill={accentColor} opacity="0.7" />
          <circle cx="76" cy="14" r="1.6" fill={accentColor} opacity="0.7" />
        </svg>
      </div>
    );
  }

  if (type === 'arabesque') {
    return (
      <div className="pointer-events-none absolute inset-3.5" aria-hidden="true">
        <div className="h-full w-full border" style={{ borderColor: accentColor, opacity: 0.55 }} />
        <div className="absolute inset-1.5 border border-dashed" style={{ borderColor: accentColor, opacity: 0.35 }} />
        <svg viewBox="0 0 80 28" className="absolute -top-1 left-1/2 h-6 w-16 -translate-x-1/2" fill="none">
          <polygon points="40,2 48,14 40,26 32,14" stroke={accentColor} strokeWidth="1.2" fill={accentColor} fillOpacity="0.12" />
          <polygon points="28,14 40,8 52,14 40,20" stroke={accentColor} strokeWidth="1" />
        </svg>
      </div>
    );
  }

  if (type === 'rustic-frame') {
    return (
      <div className="pointer-events-none absolute inset-4" aria-hidden="true">
        <div
          className="h-full w-full border border-dashed"
          style={{ borderColor: accentColor, opacity: 0.55 }}
        />
      </div>
    );
  }

  // Architectural default
  return (
    <div className="pointer-events-none absolute inset-4" aria-hidden="true">
      <div className="h-full w-full border" style={{ borderColor: accentColor, opacity: 0.25 }} />
      <div className="absolute top-0 left-1/2 h-3 w-px -translate-x-1/2" style={{ backgroundColor: accentColor }} />
      <div className="absolute bottom-0 left-1/2 h-3 w-px -translate-x-1/2" style={{ backgroundColor: accentColor }} />
    </div>
  );
};

export const WaxSealBadge: React.FC<{ initials: string; color?: string }> = ({
  initials,
  color = '#8B2E2E',
}) => (
  <div className="inline-flex flex-col items-center">
    <svg viewBox="0 0 64 64" className="h-12 w-12 drop-shadow-sm" aria-hidden="true">
      <path
        d="M32 4 C40 3 47 7 52 12 C58 17 61 25 59 33 C58 41 54 49 47 54 C40 59 31 61 23 58 C15 55 8 49 6 41 C4 32 6 23 11 16 C16 9 23 5 32 4 Z"
        fill={color}
      />
      <circle cx="32" cy="32" r="20" fill="none" stroke="rgba(255,245,225,0.45)" strokeWidth="1.5" />
      <text
        x="32"
        y="37"
        textAnchor="middle"
        fill="#FDF6E9"
        fontSize="14"
        fontFamily="Cormorant Garamond, Georgia, serif"
        fontWeight="600"
        letterSpacing="1"
      >
        {initials}
      </text>
    </svg>
  </div>
);
