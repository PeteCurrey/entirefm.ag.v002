/**
 * TAFM MARK — GEOMETRY
 * ====================
 * The wordmark drawn as geometry rather than set as type.
 *
 * The brand board specifies Work Sans Light for the logotype, but a logo that
 * depends on a webfont is a logo that renders in Helvetica for the first
 * 300ms of every cold load, and renders wrong entirely inside an OG image, a
 * PDF header or an email client. So the four letters are constructed here on
 * a 100-unit cap-height grid, as polygons, in the proportions of the board.
 *
 * THE GRID
 * --------
 * Cap height 100, baseline at y = 100, apex at y = 0. Stem weight is 9 units
 * — roughly Work Sans Light at this size, and the reason the mark reads as
 * quiet rather than corporate-bold. Letters are spaced 14 units apart.
 *
 * THE A
 * -----
 * The A carries the brand: a single orange stroke runs down its right leg,
 * turns at mid-height and crosses back to the left diagonal — the one lit
 * facet on a dark building that the whole identity is built from. Everything
 * else in the mark is monochrome, so the orange has nothing to compete with.
 *
 * Coordinates are plain numbers, not path strings, so callers can recolour,
 * stagger or animate individual strokes without re-deriving the shapes.
 */

export const CAP_HEIGHT = 100;
/** Stem weight, measured horizontally. Work Sans Light at this cap height. */
export const STEM = 9;
/** Space between letters. */
export const TRACKING = 14;

type Poly = Array<[number, number]>;

const poly = (...points: Poly) => points;

/** Convert a polygon to an SVG path string. */
export const toPath = (points: Poly): string =>
  `M${points.map(([x, y]) => `${+x.toFixed(2)},${+y.toFixed(2)}`).join('L')}Z`;

/** Shift a polygon along x. */
const shift = (dx: number, points: Poly): Poly =>
  points.map(([x, y]) => [x + dx, y] as [number, number]);

// ── T ────────────────────────────────────────────────────────────────────
const T_WIDTH = 62;
const T_CENTRE = T_WIDTH / 2;
const T = [
  poly([0, 0], [T_WIDTH, 0], [T_WIDTH, STEM], [0, STEM]),
  poly(
    [T_CENTRE - STEM / 2, STEM],
    [T_CENTRE + STEM / 2, STEM],
    [T_CENTRE + STEM / 2, CAP_HEIGHT],
    [T_CENTRE - STEM / 2, CAP_HEIGHT],
  ),
];

// ── A ────────────────────────────────────────────────────────────────────
const A_WIDTH = 72;
const A_APEX = A_WIDTH / 2; // 36
/** Where each diagonal's centreline lands on the baseline. */
const A_FOOT = 10;

/** Left diagonal: apex down to the left foot. */
const A_LEFT = poly(
  [A_APEX - STEM / 2, 0],
  [A_APEX + STEM / 2, 0],
  [A_FOOT + STEM / 2, CAP_HEIGHT],
  [A_FOOT - STEM / 2, CAP_HEIGHT],
);

/** Right diagonal: apex down to the right foot. */
const A_RIGHT = poly(
  [A_APEX - STEM / 2, 0],
  [A_APEX + STEM / 2, 0],
  [A_WIDTH - A_FOOT + STEM / 2, CAP_HEIGHT],
  [A_WIDTH - A_FOOT - STEM / 2, CAP_HEIGHT],
);

/**
 * THE ORANGE
 * ----------
 * Not a crossbar. One continuous orange stroke that enters at the apex, runs
 * down the A's right leg, turns at mid-height and crosses back down to the
 * left diagonal — the lit facet cutting across a dark facade, which is the
 * single image the whole identity is built on.
 *
 * It is drawn as one polygon over the two white diagonals rather than as a
 * recoloured segment of them, so the joins are exact: the leg and the bar
 * cannot drift apart, and the stroke can be lifted out on its own for the
 * monogram and the arrival animation.
 *
 * Every vertex below is an intersection with an edge of the letter, solved
 * rather than eyeballed. At any other value the orange either floats inside
 * the A or breaks its silhouette, and both read as a mistake instead of a
 * device.
 */

/** Edges of the two diagonals, as x at a given y. */
const rightOuterX = (y: number) => A_APEX + STEM / 2 + (A_WIDTH - A_FOOT - A_APEX) * (y / CAP_HEIGHT);
const rightInnerX = (y: number) => A_APEX - STEM / 2 + (A_WIDTH - A_FOOT - A_APEX) * (y / CAP_HEIGHT);
const leftInnerX = (y: number) => A_APEX + STEM / 2 - (A_APEX - A_FOOT) * (y / CAP_HEIGHT);

/** Where the stroke leaves the right leg, on its outer edge. */
const TURN_Y = 55;
/** Fall of the crossing bar: 0.6 units down for every unit left. */
const BAR_SLOPE = 0.6;
/** Bar weight, measured perpendicular — matched to the stems. */
const BAR_WEIGHT = 11;

/** y where a line of BAR_SLOPE through (x0, y0) meets an edge x = a + b·y. */
const meet = (x0: number, y0: number, a: number, b: number) =>
  (y0 + BAR_SLOPE * (x0 - a)) / (1 + BAR_SLOPE * b);

// Edge coefficients, x = a + b·y.
const LEFT_INNER = [A_APEX + STEM / 2, -(A_APEX - A_FOOT) / CAP_HEIGHT] as const;
const RIGHT_INNER = [A_APEX - STEM / 2, (A_WIDTH - A_FOOT - A_APEX) / CAP_HEIGHT] as const;

const BAR_BOTTOM_X0 = rightOuterX(TURN_Y);
// Vertical drop between the bar's two parallel edges, for a perpendicular
// weight of BAR_WEIGHT at this slope.
const BAR_RISE = BAR_WEIGHT * Math.sqrt(1 + BAR_SLOPE * BAR_SLOPE);

const bottomLeftY = meet(BAR_BOTTOM_X0, TURN_Y, LEFT_INNER[0], LEFT_INNER[1]);
const topLeftY = meet(BAR_BOTTOM_X0, TURN_Y - BAR_RISE, LEFT_INNER[0], LEFT_INNER[1]);
const topRightY = meet(BAR_BOTTOM_X0, TURN_Y - BAR_RISE, RIGHT_INNER[0], RIGHT_INNER[1]);

const A_BAR = poly(
  [rightInnerX(0), 0],              // apex, inner edge of the right leg
  [rightOuterX(0), 0],              // apex, outer edge of the right leg
  [BAR_BOTTOM_X0, TURN_Y],          // the turn, on the leg's outer edge
  [leftInnerX(bottomLeftY), bottomLeftY], // bar's underside, into the left diagonal
  [leftInnerX(topLeftY), topLeftY],       // bar's topside, on the left diagonal
  [rightInnerX(topRightY), topRightY],    // back onto the leg's inner edge
);

// ── F ────────────────────────────────────────────────────────────────────
const F_WIDTH = 54;
const F_MID_Y = 45;
const F_MID_WIDTH = 42;
const F = [
  poly([0, 0], [F_WIDTH, 0], [F_WIDTH, STEM], [0, STEM]),
  poly([0, STEM], [STEM, STEM], [STEM, CAP_HEIGHT], [0, CAP_HEIGHT]),
  poly([STEM, F_MID_Y], [F_MID_WIDTH, F_MID_Y], [F_MID_WIDTH, F_MID_Y + STEM], [STEM, F_MID_Y + STEM]),
];

// ── M ────────────────────────────────────────────────────────────────────
const M_WIDTH = 92;
const M_VERTEX_Y = 72;
const M_VERTEX_X = M_WIDTH / 2;
const M = [
  poly([0, 0], [STEM, 0], [STEM, CAP_HEIGHT], [0, CAP_HEIGHT]),
  poly([M_WIDTH - STEM, 0], [M_WIDTH, 0], [M_WIDTH, CAP_HEIGHT], [M_WIDTH - STEM, CAP_HEIGHT]),
  poly(
    [0, 0],
    [STEM, 0],
    [M_VERTEX_X + STEM / 2, M_VERTEX_Y],
    [M_VERTEX_X - STEM / 2, M_VERTEX_Y],
  ),
  poly(
    [M_WIDTH - STEM, 0],
    [M_WIDTH, 0],
    [M_VERTEX_X + STEM / 2, M_VERTEX_Y],
    [M_VERTEX_X - STEM / 2, M_VERTEX_Y],
  ),
];

// ── Assembled lockup ─────────────────────────────────────────────────────

const T_X = 0;
const A_X = T_X + T_WIDTH + TRACKING;
const F_X = A_X + A_WIDTH + TRACKING;
const M_X = F_X + F_WIDTH + TRACKING;

/** Total advance width of "TAFM" at cap height 100. */
export const WORDMARK_WIDTH = M_X + M_WIDTH;

/** Every monochrome stroke of the wordmark, as SVG path strings. */
export const WORDMARK_STROKES: string[] = [
  ...T.map((p) => toPath(shift(T_X, p))),
  toPath(shift(A_X, A_LEFT)),
  toPath(shift(A_X, A_RIGHT)),
  ...F.map((p) => toPath(shift(F_X, p))),
  ...M.map((p) => toPath(shift(M_X, p))),
];

/** The orange stroke through the A — the only coloured element in the mark. */
export const WORDMARK_ACCENT: string = toPath(shift(A_X, A_BAR));

// ── The A on its own, as a square monogram ───────────────────────────────
/**
 * The header and every favicon-sized slot get the A alone. At 20–44px the
 * four-letter lockup collapses into grey mush; the A survives, and it is the
 * part of the mark that carries the orange.
 */
export const MONOGRAM_WIDTH = A_WIDTH;
export const MONOGRAM_HEIGHT = CAP_HEIGHT;
export const MONOGRAM_STROKES: string[] = [toPath(A_LEFT), toPath(A_RIGHT)];
export const MONOGRAM_ACCENT: string = toPath(A_BAR);
/** The left diagonal alone, for the two-tone monogram on dark grounds. */
export const MONOGRAM_LEFT: string = toPath(A_LEFT);
export const MONOGRAM_RIGHT: string = toPath(A_RIGHT);

// ── Brand constants ──────────────────────────────────────────────────────
export const TAFM_ORANGE = '#FF7A00';
export const TAFM_NAVY = '#0B132B';
export const TAFM_STRAPLINE = 'TOTAL ASSURED FACILITIES MANAGEMENT';
