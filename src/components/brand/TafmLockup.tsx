import React from 'react';
import {
  CAP_HEIGHT,
  TAFM_NAVY,
  TAFM_ORANGE,
  TAFM_STRAPLINE,
  WORDMARK_ACCENT,
  WORDMARK_STROKES,
  WORDMARK_WIDTH,
} from '@/lib/brand/tafm-mark-geometry';

/**
 * THE FULL TAFM LOCKUP
 * ====================
 * TAFM, with the orange wedge in the A, over the strapline
 * "TOTAL ASSURED FACILITIES MANAGEMENT".
 *
 * This is the primary brand asset — the footer, the auth screens, document
 * headers, OG images. The header uses `BrandMark` instead, because at 44px
 * four letters and a 34-character strapline are a smudge.
 *
 * THE STRAPLINE IS SET, NOT DRAWN
 * -------------------------------
 * The four letters are geometry (see `tafm-mark-geometry`) because a logotype
 * must not depend on a webfont. The strapline is real text, because 34
 * characters of drawn geometry is a lot of path data for something that is
 * 9px tall and, if the font has not loaded, reads perfectly well in the
 * fallback sans anyway.
 *
 * `textLength` pins it to the exact width of the wordmark above it, with
 * `lengthAdjust="spacing"` so the tracking — never the letterforms —
 * absorbs the difference. That is what keeps the two lines flush at both
 * edges whatever font actually renders, which is the single detail that
 * makes the lockup look drawn rather than typed.
 */

const STRAPLINE_GAP = 26;
const STRAPLINE_SIZE = 13;
const PAD = 2;

const HEIGHT_WITH_STRAPLINE = CAP_HEIGHT + STRAPLINE_GAP + STRAPLINE_SIZE;

export type TafmLockupTone = 'light' | 'dark' | 'inherit';

interface TafmLockupProps {
  /**
   * `dark` sets the letterforms in Deep Navy, for white and warm-white
   * grounds. `light` sets them in white, for the navy ground and over
   * photography. `inherit` takes `currentColor`.
   */
  tone?: TafmLockupTone;
  /** Drop the strapline. Use below roughly 90px of lockup width. */
  withStrapline?: boolean;
  className?: string;
  /** Overrides the default "TAFM — Total Assured Facilities Management". */
  title?: string;
}

const LETTER_FILL: Record<TafmLockupTone, string> = {
  dark: TAFM_NAVY,
  light: '#FFFFFF',
  inherit: 'currentColor',
};

const STRAPLINE_FILL: Record<TafmLockupTone, string> = {
  // The strapline is deliberately a step quieter than the logotype: it is
  // there to be read once, not every time.
  dark: '#566378',
  light: 'rgba(255,255,255,0.72)',
  inherit: 'currentColor',
};

export function TafmLockup({
  tone = 'dark',
  withStrapline = true,
  className = '',
  title = 'TAFM — Total Assured Facilities Management',
}: TafmLockupProps) {
  const height = withStrapline ? HEIGHT_WITH_STRAPLINE : CAP_HEIGHT;
  const viewBox = `${-PAD} ${-PAD} ${WORDMARK_WIDTH + PAD * 2} ${height + PAD * 2}`;

  return (
    <svg
      viewBox={viewBox}
      className={className}
      role="img"
      aria-label={title}
      shapeRendering="geometricPrecision"
    >
      {WORDMARK_STROKES.map((d, i) => (
        <path key={i} d={d} fill={LETTER_FILL[tone]} />
      ))}
      <path d={WORDMARK_ACCENT} fill={TAFM_ORANGE} />

      {withStrapline && (
        <text
          x={0}
          y={CAP_HEIGHT + STRAPLINE_GAP + STRAPLINE_SIZE}
          textLength={WORDMARK_WIDTH}
          lengthAdjust="spacing"
          fill={STRAPLINE_FILL[tone]}
          fontSize={STRAPLINE_SIZE}
          fontWeight={400}
          fontFamily="var(--font-work-sans), 'Work Sans', system-ui, sans-serif"
        >
          {TAFM_STRAPLINE}
        </text>
      )}
    </svg>
  );
}

export default TafmLockup;
