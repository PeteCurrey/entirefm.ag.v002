import React from 'react';
import {
  CAP_HEIGHT,
  MONOGRAM_ACCENT,
  MONOGRAM_LEFT,
  MONOGRAM_RIGHT,
  MONOGRAM_WIDTH,
  TAFM_ORANGE,
} from '@/lib/brand/tafm-mark-geometry';

/**
 * THE TAFM MARK
 * =============
 * The A from the TAFM lockup, standing alone: two diagonals and the orange
 * wedge that crosses them.
 *
 * WHY THE A AND NOT THE WORDMARK
 * ------------------------------
 * This component fills a 44px slot in the header and a 20px slot in a
 * favicon. Four letters at 20px is a grey smudge; one letter is still a
 * letter, and it is the half of the lockup that carries the orange. The full
 * four-letter lockup lives in `TafmLockup`, which is what the footer, the
 * auth screens and the OG images use.
 *
 * WHY VECTOR AND NOT THE SUPPLIED ARTWORK
 * ---------------------------------------
 * The header is transparent over photography. Every supplied logo file
 * carries a baked navy background, which over a city skyline is a dark
 * rectangle sitting where the logo should be. Drawing it from geometry fixes
 * that and buys three other things: it stays crisp at any size, it is one
 * small component rather than a 1MB image, and — the reason it exists at all
 * — the individual strokes are addressable, so they can be flown in one at a
 * time by `MarkAssembly`.
 *
 * TWO STATES
 * ----------
 *   wire    outlines only. What the header shows before the strokes land.
 *   solid   the assembled mark, filled.
 *
 * Both layers are always rendered and cross-faded, so the transition costs
 * nothing at the moment it happens and the geometry cannot drift between the
 * two states — they are the same paths.
 *
 * COLOUR
 * ------
 * The two diagonals inherit `currentColor`, so the mark sits correctly on
 * navy, on white and over photography without the caller passing anything.
 * The wedge is always TAFM orange: it is the one element of the identity
 * that never changes colour.
 */

const PAD = 6;
const VIEW_BOX = `${-PAD} ${-PAD} ${MONOGRAM_WIDTH + PAD * 2} ${CAP_HEIGHT + PAD * 2}`;

interface BrandMarkProps {
  state?: 'wire' | 'solid';
  className?: string;
  /** Milliseconds for the wire → solid cross-fade. */
  transitionMs?: number;
}

export function BrandMark({ state = 'solid', className = '', transitionMs = 520 }: BrandMarkProps) {
  const solid = state === 'solid';
  const ease = `opacity ${transitionMs}ms cubic-bezier(0.22, 0.61, 0.36, 1)`;

  return (
    <svg
      viewBox={VIEW_BOX}
      className={`brand-mark-svg ${className}`}
      role="img"
      aria-label="TAFM"
      shapeRendering="geometricPrecision"
    >
      {/* ── Wire: the mark as outlines, waiting ───────────────────────── */}
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
        opacity={solid ? 0 : 0.55}
        style={{ transition: ease }}
      >
        <path d={MONOGRAM_LEFT} />
        <path d={MONOGRAM_RIGHT} />
        <path d={MONOGRAM_ACCENT} stroke={TAFM_ORANGE} opacity={0.8} />
      </g>

      {/* ── Solid: the assembled mark ─────────────────────────────────── */}
      <g opacity={solid ? 1 : 0} style={{ transition: ease }}>
        <path d={MONOGRAM_LEFT} fill="currentColor" />
        <path d={MONOGRAM_RIGHT} fill="currentColor" />
        <path d={MONOGRAM_ACCENT} fill={TAFM_ORANGE} />
      </g>
    </svg>
  );
}

export default BrandMark;
