import React from 'react';
import {
  CAP_HEIGHT,
  MONOGRAM_ACCENT,
  MONOGRAM_LEFT,
  MONOGRAM_RIGHT,
  MONOGRAM_WIDTH,
  TAFM_NAVY,
  TAFM_ORANGE,
} from '@/lib/brand/tafm-mark-geometry';

/**
 * THE TAFM MARK, FOR THE OPERATIONAL BACKEND
 * ==========================================
 * The same A as the public site's `BrandMark`, in the sizes and on the
 * grounds the CAFM portals need.
 *
 * WHAT CHANGED AT THE REBRAND
 * ---------------------------
 * This used to be a separate mark: the crystalline infinity form rendered in
 * its own industrial-orange facet palette, deliberately distinct from the
 * public site's blue. That distinction no longer earns its keep. TAFM has one
 * accent, and an operator moving between the marketing site and the Control
 * Centre should be looking at the same company.
 *
 * So this is the brand mark, not a variant of it. The only thing it adds over
 * `BrandMark` is a size scale, because the portals place the logo in fixed
 * chrome rather than in a fluid header, and a default navy stroke, because
 * the portals sit on white rather than over photography.
 */

const PAD = 6;
const VIEW_BOX = `${-PAD} ${-PAD} ${MONOGRAM_WIDTH + PAD * 2} ${CAP_HEIGHT + PAD * 2}`;

const SIZES = {
  xs: 18,
  sm: 26,
  md: 34,
  lg: 46,
  xl: 64,
} as const;

export type CafmBrandMarkSize = keyof typeof SIZES;

interface CafmBrandMarkProps {
  size?: CafmBrandMarkSize;
  className?: string;
  /**
   * Colour of the two diagonals. Defaults to Deep Navy, which is what the
   * portals' white chrome wants. Pass `'currentColor'` to inherit, or
   * `'#FFFFFF'` on a navy bar.
   */
  strokeColor?: string;
  /** Render the word TAFM beside the mark. */
  withWordmark?: boolean;
}

export function CafmBrandMark({
  size = 'md',
  className = '',
  strokeColor = TAFM_NAVY,
  withWordmark = false,
}: CafmBrandMarkProps) {
  const height = SIZES[size];

  const mark = (
    <svg
      viewBox={VIEW_BOX}
      height={height}
      width={(height * (MONOGRAM_WIDTH + PAD * 2)) / (CAP_HEIGHT + PAD * 2)}
      role="img"
      aria-label="TAFM"
      shapeRendering="geometricPrecision"
      className={withWordmark ? 'shrink-0' : className}
    >
      <path d={MONOGRAM_LEFT} fill={strokeColor} />
      <path d={MONOGRAM_RIGHT} fill={strokeColor} />
      <path d={MONOGRAM_ACCENT} fill={TAFM_ORANGE} />
    </svg>
  );

  if (!withWordmark) return mark;

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {mark}
      <span
        className="font-light tracking-[0.14em] leading-none"
        style={{ color: strokeColor, fontSize: height * 0.56 }}
      >
        TAFM
      </span>
    </span>
  );
}

export default CafmBrandMark;
