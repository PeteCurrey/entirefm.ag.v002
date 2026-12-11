import type { Config } from 'tailwindcss';

/**
 * TAFM DESIGN SYSTEM
 * ==================
 * Total Assured Facilities Management.
 * Palette and typography are taken from the TAFM brand board
 * (/Branding Reference — TAFM Brand Presentation Board). Nothing here is invented.
 *
 * Official palette:
 *   Deep Navy #0B132B · TAFM Orange #FF7A00 · Warm White #FFFFFF
 *   Slate Grey #8B96A7 · Charcoal #1C2541 · Corporate Blue #0052FF
 *
 * Official typeface: Work Sans, Light / Regular
 * ("Modern. Confident. Progressive.")
 *
 * ONE ACCENT, USED WITH INTENT
 * ----------------------------
 * TAFM orange is the single accent. It carries interaction, primary calls to
 * action, section rules, arrows and illuminated edges — the orange facet
 * running across a dark building. Everything that is not deliberately drawing
 * the eye stays navy, charcoal, slate grey or mist.
 *
 * Corporate Blue is a supporting colour only: informational states and data,
 * never a second accent competing with the orange.
 *
 * TOKEN NAMES ARE HISTORIC, VALUES ARE TAFM
 * -----------------------------------------
 * `electric`, `indigo`, `violet` and `purple` are the inherited names of the
 * four accent steps. They now hold the TAFM orange ramp rather than the old
 * blue-to-purple spectrum, so every existing `text-brand-electric` and
 * `bg-brand-violet` in the codebase resolves to the new brand without a
 * thousand-file class rewrite. New work should prefer the explicit aliases
 * (`brand-orange`, `brand-navy`, `brand-charcoal`) declared alongside them.
 *
 * CONTRAST
 * --------
 * #FF7A00 scores 7.0:1 on Deep Navy but only 2.6:1 on white, so it is never
 * used for text on a light surface. `electric-ink` (#B35000, 5.2:1 on white)
 * is the light-surface text and focus-ring equivalent; `electric-bright`
 * (#FF9440) is the dark-surface equivalent.
 */

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/templates/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          // ── Official TAFM brand colours ─────────────────────────────────
          navy: '#0B132B',        // Deep Navy — the ground the brand sits on
          orange: '#FF7A00',      // TAFM Orange — the single accent
          'warm-white': '#FFFFFF',
          'slate-grey': '#8B96A7',
          charcoal: '#1C2541',
          corporate: '#0052FF',   // Corporate Blue — informational only

          // ── The accent ramp ─────────────────────────────────────────────
          // Historic names, TAFM values. One orange, four steps, used for
          // gradients and illuminated edges rather than as four colours.
          electric: '#FF7A00',    // the accent itself
          indigo: '#E86A00',      // one step deeper — hover, gradient start
          violet: '#FF8F1F',      // one step lighter
          purple: '#FFA347',      // lightest — gradient end, tints

          // ── Structural neutrals ─────────────────────────────────────────
          // `graphite` and `slate` are the historic names for the two dark
          // grounds; they now hold Deep Navy and Charcoal.
          graphite: '#0B132B',    // Deep Navy
          slate: '#1C2541',       // Charcoal
          // Slate Grey, darkened to 6.1:1 so it carries body copy on white.
          silver: '#566378',
          // Slate Grey, lightened for copy on the navy ground (11.4:1).
          mist: '#C4CCD8',

          // ── Derived tones, interpolated from the official values ────────
          // Deeper than navy, for the page ground behind elevated panels.
          void: '#050A16',
          // One step up from navy, for cards sitting on the dark ground.
          carbon: '#131C38',
          // Hairline borders on dark surfaces.
          'edge-dark': '#273153',
          // Hairline borders on light surfaces.
          edge: '#E4E7ED',
          // Light-mode surfaces — warm white, not a cool blue-grey.
          surface: '#F7F7F6',
          'surface-muted': '#EFEFEE',
          // Brighter orange for small text on the navy ground.
          'electric-bright': '#FF9440',
          // Deep orange for text, icons and focus rings on WHITE, where
          // #FF7A00 scores only 2.6:1. This one scores 5.2:1.
          'electric-ink': '#B35000',

          // Tints of the accent, for pill and badge grounds. The old palette
          // reached for Tailwind's own pink-50/100/200 here; these are the
          // same three steps mixed from TAFM orange instead.
          'tint-50': '#FFF4E8',
          'tint-100': '#FFE6CC',
          'tint-200': '#FFD2A6',

          // ── Historic pink/magenta accent tokens ─────────────────────────
          // Retained as names so the hero accent classes keep resolving;
          // repointed onto the orange ramp. There is no pink in TAFM.
          'pink-light': '#FF9440',
          pink: '#FF7A00',
          magenta: '#E05E00',
        },

        // ══════════════════════════════════════════════════════════════════
        // TAFM CAFM OPERATIONAL BACKEND DESIGN SYSTEM
        // ══════════════════════════════════════════════════════════════════
        // The operational counterpart to the public site, not a second brand.
        // The CAFM backend (Admin Control Centre, Contractor Portal, Client
        // Portal) runs on clean white/light-grey surfaces, deep charcoal text
        // and precision hairlines, with TAFM orange for live operations,
        // active navigation states and primary CTAs.
        //
        // The orange here is the brand orange (#FF7A00) and its ramp, not the
        // separate industrial orange this backend used before the rebrand.
        // ══════════════════════════════════════════════════════════════════
        cafm: {
          // ── Primary Orange Accent Hierarchy ─────────────────────────────
          orange: {
            DEFAULT: '#FF7A00', // TAFM Orange — primary action & active indicator
            hover: '#E86A00',   // Hover state on primary buttons/actions
            active: '#C25800',  // Pressed/active state
            light: '#FFF4E8',   // Tinted pill/badge background
            border: '#FFD6AD',  // Tinted pill/badge border
            vibrant: '#FF9440', // High-visibility highlight & telemetry glow
            ink: '#B35000',     // Orange TEXT on a white surface (5.2:1)
          },

          // ── Operational Neutral / Surface Scale ─────────────────────────
          surface: {
            canvas: '#F5F5F3',  // Global page background / workspace floor
            card: '#FFFFFF',    // Elevated white card panels
            muted: '#FAFAF8',   // Header bars, toolbars, secondary container ground
            subtle: '#F0F0EE',  // Interactive hover states, nested sub-elements
          },

          // ── Precision Hairline Borders ──────────────────────────────────
          border: {
            DEFAULT: '#E8E8E5', // Standard structural border & divider
            card: '#E4E4E1',    // Card perimeter boundary
            subtle: '#D4D4D0',  // Interactive/input hover hairline
          },

          // ── Typographic Contrast Scale ──────────────────────────────────
          text: {
            primary: '#0B132B',   // Deep Navy — titles, metrics, primary copy
            secondary: '#566378', // Metadata, descriptions, field labels
            muted: '#8B96A7',     // Slate Grey — placeholders, timestamps
          },

          // ── Semantic Operational Status Scales ──────────────────────────
          // (Standardised from live ControlCentre telemetry and alerts)
          warning: {
            surface: '#FFFBEB',
            border: '#FDE68A',
            text: '#B45309',
            darkText: '#92400E',
            dot: '#D97706',
          },
          nominal: {
            surface: '#F0FDF4',
            border: '#BBF7D0',
            text: '#15803D',
            dot: '#16A34A',
          },
          critical: {
            surface: '#FEF2F2',
            border: '#FECACA',
            text: '#B91C1C',
            dot: '#DC2626',
          },
          info: {
            surface: '#EEF2FF',
            border: '#C2CEFF',
            text: '#0040C4',
            dot: '#0052FF', // Corporate Blue
          },
        },
      },
      fontFamily: {
        sans: ['var(--font-work-sans)', 'Work Sans', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['var(--font-work-sans)', 'Work Sans', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
        // CAFM backend font stack (currently Work Sans; seamless swap when Lufga is licensed)
        cafm: ['var(--font-work-sans)', 'Work Sans', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      fontSize: {
        // Display scale for hero and section headings.
        //
        // Set to match the TAFM brand board: extra-light, set tight, and much smaller
        // than a conventional display scale. The live site runs its h1 at 48px
        // with -0.05em tracking and a line-height of exactly 1, which is what
        // gives the headings their quiet, architectural feel. Weight is doing
        // the work here, not size — heavy type at these sizes would read as a
        // completely different brand.
        'display-xl': ['clamp(2.25rem, 3.7vw, 3.25rem)', { lineHeight: '1', letterSpacing: '-0.05em', fontWeight: '200' }],
        'display-lg': ['clamp(2rem, 3.1vw, 2.75rem)', { lineHeight: '1.02', letterSpacing: '-0.045em', fontWeight: '200' }],
        'display-md': ['clamp(1.625rem, 2.4vw, 2.125rem)', { lineHeight: '1.08', letterSpacing: '-0.04em', fontWeight: '300' }],
        'display-sm': ['clamp(1.25rem, 1.8vw, 1.5rem)', { lineHeight: '1.2', letterSpacing: '-0.03em', fontWeight: '300' }],
        // Uppercase eyebrow / label.
        eyebrow: ['0.6875rem', { lineHeight: '1', letterSpacing: '0.18em', fontWeight: '500' }],
      },
      borderRadius: {
        none: '0px',
        sm: '2px',
        DEFAULT: '3px',
        md: '6px',
        lg: '10px',
        xl: '16px',
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgb(11 19 43 / 0.06)',
        card: '0 2px 8px -2px rgb(11 19 43 / 0.10), 0 1px 2px rgb(11 19 43 / 0.06)',
        elevated: '0 12px 32px -8px rgb(11 19 43 / 0.16), 0 4px 8px -4px rgb(11 19 43 / 0.08)',
        // Illuminated edge — the orange facet catching light on a dark facade.
        glow: '0 0 0 1px rgb(255 122 0 / 0.35), 0 8px 32px -8px rgb(255 122 0 / 0.45)',
        'glow-lg': '0 0 0 1px rgb(255 122 0 / 0.40), 0 20px 60px -12px rgb(232 106 0 / 0.50)',
        'glow-pink': '0 0 0 1px rgb(255 122 0 / 0.40), 0 10px 30px -6px rgb(255 122 0 / 0.45)',
      },
      backgroundImage: {
        // The brand's signature gradient, in its canonical direction.
        'brand-spectrum': 'linear-gradient(100deg, #E86A00 0%, #FF7A00 38%, #FF8F1F 70%, #FFA347 100%)',
        'brand-spectrum-soft': 'linear-gradient(100deg, rgb(232 106 0 / 0.14) 0%, rgb(255 122 0 / 0.14) 60%, rgb(255 163 71 / 0.14) 100%)',
        'hero-pink-gradient': 'linear-gradient(100deg, #FF9440 0%, #FF7A00 50%, #E05E00 100%)',
      },
      maxWidth: {
        '8xl': '88rem',
      },
      transitionDuration: {
        // Tailwind's default scale jumps 300 → 500; 400 is the pace most of
        // the reveal and hover transitions here are tuned to.
        '400': '400ms',
      },
      transitionTimingFunction: {
        // Restrained, slightly weighted easing. Nothing bounces.
        brand: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
      },
      keyframes: {
        // Scroll reveal — a short rise, not a slide.
        rise: {
          from: { opacity: '0', transform: 'translate3d(0, 14px, 0)' },
          to: { opacity: '1', transform: 'translate3d(0, 0, 0)' },
        },
        // Ambient drift behind the hero. Very slow, barely perceptible.
        drift: {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(2%, -2%, 0) scale(1.06)' },
        },
        // A single pass of light along a hairline, used on hover.
        sweep: {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(100%)' },
        },
      },
      animation: {
        rise: 'rise 0.6s cubic-bezier(0.22, 0.61, 0.36, 1) both',
        drift: 'drift 26s cubic-bezier(0.45, 0, 0.55, 1) infinite',
        sweep: 'sweep 1.1s cubic-bezier(0.22, 0.61, 0.36, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
