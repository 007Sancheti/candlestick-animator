/**
 * Share.market brand tokens — the single source of truth for colour, type, and motion.
 * Every chart component imports from here. Never hard-code a hex anywhere else.
 */

export const COLORS = {
  // Primary palette
  smartPurple: '#7555CB',
  spacePurple: '#2F1D59',
  cleverWhite: '#E9EDFF',
  atomNeon: '#BCF141',
  stellarBlue: '#98E5F4',
  moneyGreen: '#34A260',

  // Extended / series
  atomicTangerine: '#FF945B',
  goldenTainoi: '#FFBE63',
  amaranth: '#F03A68',
  heliotrope: '#DB75FF',
  mountainMeadow: '#16D678',
  paleMagenta: '#F887ED',
  lightSlateBlue: '#5B8FFF',

  // Derived / functional
  bullish: '#34A260',   // close >= open
  bearish: '#F03A68',   // close <  open
  grid: 'rgba(233,237,255,0.08)',
  gridDark: 'rgba(0,0,0,0.06)',
} as const;

/** Ordered series colours — pull in order when a chart needs N series. */
export const SERIES = [
  COLORS.smartPurple,
  COLORS.moneyGreen,
  COLORS.stellarBlue,
  COLORS.atomNeon,
  COLORS.lightSlateBlue,
  COLORS.heliotrope,
  COLORS.atomicTangerine,
  COLORS.mountainMeadow,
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

/** Two render modes from the old skill, kept as named presets. */
export const MODE = {
  // DEFAULT for educational / glossary charts: candles float on white, no axes.
  educationalWhite: {
    pageBg: '#FFFFFF',
    chartBg: '#FFFFFF',
    title: '#1a1a2e',
    titleAccent: COLORS.smartPurple,
    subtitle: '#666',
    watermark: COLORS.spacePurple,
    grid: COLORS.gridDark,
    cardBorder: COLORS.atomNeon,
  },
  // Broadcast / b-roll: dark gradient, neon accent. Use when explicitly asked.
  broadcastDark: {
    pageBg: 'linear-gradient(135deg,#2F1D59 0%,#1a0f38 60%,#0d0820 100%)',
    chartBg: 'transparent',
    title: COLORS.cleverWhite,
    titleAccent: COLORS.atomNeon,
    subtitle: 'rgba(233,237,255,0.45)',
    watermark: COLORS.cleverWhite,
    grid: COLORS.grid,
    cardBorder: 'rgba(117,85,203,0.38)',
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
  blue: 'rgba(91,143,255,0.16)',
  green: 'rgba(52,162,96,0.15)',
  red: 'rgba(240,58,104,0.14)',
  purple: 'rgba(117,85,203,0.16)',
} as const;

/** Solid ink per phase band, for the band label text + backing. */
export const ZONE_INK = {
  blue: '#5B8FFF',
  green: '#34A260',
  red: '#F03A68',
  purple: '#7555CB',
} as const;
