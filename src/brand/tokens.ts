/**
 * Palette tokens — the single source of truth for colour, type, and motion.
 * Every chart component imports from here. Never hard-code a hex anywhere else.
 *
 * This is a brand-neutral placeholder palette. Swap the hexes below for your own
 * brand's values to re-skin every chart in one place.
 */

export const COLORS = {
  // Primary palette
  indigo: '#6366F1',
  ink: '#1E1B4B',
  mist: '#EEF2FF',
  lime: '#A3E635',
  sky: '#7DD3FC',
  green: '#16A34A',

  // Extended / series
  orange: '#FB923C',
  amber: '#FBBF24',
  red: '#EF4444',
  violet: '#C084FC',
  emerald: '#10B981',
  pink: '#F0ABFC',
  blue: '#60A5FA',

  // Derived / functional
  bullish: '#16A34A',   // close >= open
  bearish: '#EF4444',   // close <  open
  grid: 'rgba(238,242,255,0.08)',
  gridDark: 'rgba(0,0,0,0.06)',
} as const;

/** Ordered series colours — pull in order when a chart needs N series. */
export const SERIES = [
  COLORS.indigo,
  COLORS.green,
  COLORS.sky,
  COLORS.lime,
  COLORS.blue,
  COLORS.violet,
  COLORS.orange,
  COLORS.emerald,
];

export const FONT = {
  family: 'Sora, sans-serif',
  weight: { regular: 400, semibold: 600, bold: 700, extrabold: 800 },
  /**
   * Average glyph-width factor for Sora, used by the label layout engine to
   * estimate a text box WITHOUT a DOM measurement (keeps renders deterministic).
   * Tuned slightly generous so collision resolution errs toward more spacing.
   */
  widthFactor: { 400: 0.55, 600: 0.58, 700: 0.6, 800: 0.62 } as Record<number, number>,
  lineHeight: 1.18,
} as const;

/** Two render modes, kept as named presets. */
export const MODE = {
  // DEFAULT for educational / glossary charts: candles float on white, no axes.
  educationalWhite: {
    pageBg: '#FFFFFF',
    chartBg: '#FFFFFF',
    title: '#1a1a2e',
    titleAccent: COLORS.indigo,
    subtitle: '#666',
    watermark: COLORS.ink,
    grid: COLORS.gridDark,
    cardBorder: COLORS.lime,
  },
  // Broadcast / b-roll: dark gradient, neon accent. Use when explicitly asked.
  broadcastDark: {
    pageBg: 'linear-gradient(135deg,#1E1B4B 0%,#151338 60%,#0b0a24 100%)',
    chartBg: 'transparent',
    title: COLORS.mist,
    titleAccent: COLORS.lime,
    subtitle: 'rgba(238,242,255,0.45)',
    watermark: COLORS.mist,
    grid: COLORS.grid,
    cardBorder: 'rgba(99,102,241,0.38)',
  },
} as const;

export type ModeName = keyof typeof MODE;

/** Geometry constants — the layout engine reads these so they live in ONE place. */
export const GEO = {
  arrowClearance: 18,   // px gap between a trend arrow and any candle extreme
  wickClearance: 6,     // px gap between a vertical callout arrow tip and a wick
  zonePad: 14,          // px padding of a dashed pattern zone around its candles
  zoneMinGap: 14,       // px min clearance between a zone edge and a neighbour candle
  labelStandoff: 16,    // px gap between a label box and its anchor point
  labelGap: 8,          // px min gap enforced between any two placed label boxes
  candleWidthFrac: 0.68, // candle body width as a fraction of the slot
  volPanelFrac: 0.20,   // volume sub-panel height as a fraction of the full plot
  volGapFrac: 0.05,     // gap between the price area and the volume sub-panel
} as const;

/** Muted phase-band fills (read as light tints over white OR dark). */
export const ZONE_FILLS = {
  blue: 'rgba(96,165,250,0.16)',
  green: 'rgba(22,163,74,0.15)',
  red: 'rgba(239,68,68,0.14)',
  purple: 'rgba(99,102,241,0.16)',
} as const;

/** Solid ink per phase band, for the band label text + backing. */
export const ZONE_INK = {
  blue: '#60A5FA',
  green: '#16A34A',
  red: '#EF4444',
  purple: '#6366F1',
} as const;
