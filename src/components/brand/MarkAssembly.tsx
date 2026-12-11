'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CAP_HEIGHT,
  TAFM_ORANGE,
  WORDMARK_ACCENT,
  WORDMARK_STROKES,
  WORDMARK_WIDTH,
} from '@/lib/brand/tafm-mark-geometry';

/**
 * ARRIVAL ANIMATION — THE LOCKUP ASSEMBLES IN THE HEADER
 * ======================================================
 * The strokes of T, A, F and M are scattered across the viewport, then
 * converge and lock into the header logo, which is sitting there at low
 * opacity waiting for them. The orange stroke through the A arrives last.
 *
 * WHY THIS REPLACED THE FULL-SCREEN INTRO
 * ---------------------------------------
 * The previous version was a full-screen overlay that assembled the mark,
 * then flew it up to the header. It looked good and it was the wrong idea: it
 * held the page hostage for two and a half seconds before anyone could see
 * what the site was, needed a Skip control, locked body scroll, and had to be
 * server-rendered to avoid a flash of the homepage behind it.
 *
 * This version costs the visitor nothing. The page is fully visible and fully
 * usable from the first paint. The animation happens in the corner, over the
 * top of a header that is already there and already legible. If it never
 * plays — reduced motion, no JavaScript, second page of the session — the
 * header simply shows the finished mark, and nothing is missing.
 *
 * HOW THE MAPPING WORKS
 * ---------------------
 * One fixed SVG covers the viewport in CSS pixel coordinates. A single group
 * transform maps the mark's model space onto the measured header rect, so
 * every stroke can be positioned in model units and still land pixel-accurate
 * on the header logo, whatever size or position that logo happens to be.
 *
 * The flight itself is a per-stroke CSS transform with a staggered delay. No
 * animation loop, no per-frame work — the compositor runs the whole thing.
 *
 * WHY TWELVE PIECES AND NOT TWENTY-FOUR
 * -------------------------------------
 * The mark this replaced was a faceted form with twenty-four plates, and the
 * animation read as a swarm of dust. These are letter strokes: each one is
 * recognisably a bar or a diagonal on its way somewhere, so the stagger is
 * slower and the scatter wider than the swarm needed.
 *
 * FAILURE IS QUIET
 * ----------------
 * If the header mark cannot be measured, or the window resizes mid-flight
 * (which would invalidate the mapping and land the plates in the wrong
 * place), the animation ends immediately and the header goes solid. There is
 * no state in which the visitor is left looking at a wireframe.
 */

const SESSION_KEY = 'tafm.mark.assembled';

/**
 * The play/skip verdict for this page load, held outside the component.
 *
 * React's StrictMode mounts every effect twice in development: run, clean up,
 * run again. Without this, the first run wrote the session key and the second
 * run read it back and skipped, so the animation never played in development
 * at all — and a developer checking the build would reasonably conclude it had
 * been lost. Deciding once per page load and remembering the verdict here
 * means the second run picks up where the first left off instead of
 * disqualifying it.
 *
 * It also holds the line we actually want: once per session, not once per
 * component mount. A header that remounts on a route change does not replay.
 */
let verdict: 'play' | 'skip' | null = null;

/**
 * Every stroke of the lockup, in landing order, with the orange last. The
 * orange arriving after the letters is the point of the animation — the
 * word is built, then it is lit.
 *
 * The centroid is only the origin each stroke rotates and scales about, so
 * the letter's own midpoint is close enough; it does not have to be the true
 * area centroid, and solving for one would buy nothing visible.
 */
const PIECES = [
  ...WORDMARK_STROKES.map((d, i) => ({
    index: i,
    d,
    fill: 'currentColor',
    centroid: [WORDMARK_WIDTH / 2, CAP_HEIGHT / 2] as const,
  })),
  {
    index: WORDMARK_STROKES.length,
    d: WORDMARK_ACCENT,
    fill: TAFM_ORANGE,
    centroid: [112, 62] as const,
  },
];

const VIEW_WIDTH = WORDMARK_WIDTH;

/** Flight time for a single stroke. */
const FLY_MS = 1150;
/** Gap between consecutive strokes setting off. */
const STAGGER_MS = 58;
/** Beat before the first stroke moves, so the wireframe is seen first. */
const LEAD_IN_MS = 260;

const TOTAL_MS = LEAD_IN_MS + FLY_MS + PIECES.length * STAGGER_MS + 120;

/**
 * Deterministic scatter. A seeded hash rather than Math.random so the same
 * plate always arrives from the same direction — the animation has a shape
 * you can recognise on a second visit, instead of being different noise
 * every time.
 */
function scatter(index: number) {
  const rand = (salt: number) => {
    const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  // Biased towards arriving from below and from the sides, because the header
  // is at the top: the strokes should look like they came off the page.
  const angle = Math.PI * (0.08 + rand(1) * 0.84);
  const distance = 20 + rand(2) * 40;
  return {
    ox: Math.cos(angle) * distance * 1.6,
    oy: -Math.sin(angle) * distance,
    rotate: (rand(3) - 0.5) * 200,
    // Strokes START LARGER and shrink into place. Coming in oversized carries
    // the right idea — these are pieces of something architectural that
    // resolve down into a small mark — and at the header's 44px it is the
    // only direction of travel that is legible at all.
    scale: 2.8 + rand(4) * 3.4,
  };
}

interface MarkAssemblyProps {
  /** The header's mark element — measured to work out where to land. */
  target: React.RefObject<HTMLElement | null>;
  /** Called when the strokes have landed, or when the animation is skipped. */
  onLanded: () => void;
}

export function MarkAssembly({ target, onLanded }: MarkAssemblyProps) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [flying, setFlying] = useState(false);

  useEffect(() => {
    const skip = () => {
      verdict = 'skip';
      onLanded();
    };

    if (verdict === 'skip') return skip();

    if (verdict === null) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return skip();
      try {
        if (sessionStorage.getItem(SESSION_KEY)) return skip();
      } catch {
        // No storage — play it and move on.
      }
    }

    const measured = target.current?.getBoundingClientRect();
    if (!measured || measured.width === 0) return skip();

    // The session is only marked once the mark has been measured and the
    // flight is genuinely about to start. Claiming it earlier meant a load
    // that bailed on an unmeasurable header still burned the one chance the
    // visitor had, and every later page in that session showed nothing.
    if (verdict === null) {
      verdict = 'play';
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // No storage — the module-level verdict still holds for this load.
      }
    }

    setRect(measured);

    // Two frames: one to commit the scattered start positions, one to flip to
    // the resting transform so the browser has something to transition from.
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setFlying(true)));
    const done = setTimeout(onLanded, TOTAL_MS);

    // A resize invalidates the mapping. Finishing early beats finishing in the
    // wrong place.
    const onResize = () => onLanded();
    window.addEventListener('resize', onResize, { once: true });

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(done);
      window.removeEventListener('resize', onResize);
    };
  }, [target, onLanded]);

  if (!rect || typeof document === 'undefined') return null;

  // Model space → viewport pixels. Unlike the mark this replaced, the TAFM
  // geometry is already in SVG's coordinate system — origin top-left, y
  // downward — so the mapping is a straight translate-and-scale with no axis
  // flip, and one model unit is the rect's width over the mark's own width.
  const scale = rect.width / VIEW_WIDTH;
  const ox0 = rect.left;
  const oy0 = rect.top + (rect.height - CAP_HEIGHT * scale) / 2;

  return createPortal(
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] h-full w-full text-white"
      style={{ contain: 'strict' }}
    >
      <g transform={`translate(${ox0} ${oy0}) scale(${scale})`}>
        {PIECES.map((piece) => {
          const { ox, oy, rotate, scale: k } = scatter(piece.index);
          const [px, py] = piece.centroid;
          const rest = `translate(${px}px, ${py}px) translate(${-px}px, ${-py}px)`;
          const start =
            `translate(${px + ox}px, ${py + oy}px) rotate(${rotate}deg) ` +
            `scale(${k}) translate(${-px}px, ${-py}px)`;

          return (
            <path
              key={piece.index}
              d={piece.d}
              fill={piece.fill}
              style={{
                transform: flying ? rest : start,
                opacity: flying ? 1 : 0,
                transition:
                  `transform ${FLY_MS}ms cubic-bezier(0.16, 0.84, 0.3, 1) ` +
                  `${LEAD_IN_MS + piece.index * STAGGER_MS}ms, ` +
                  `opacity 240ms ease-out ${LEAD_IN_MS + piece.index * STAGGER_MS}ms`,
              }}
            />
          );
        })}
      </g>
    </svg>,
    document.body
  );
}
