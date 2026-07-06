/**
 * Input schema for a candlestick chart segment.
 *
 * The whole point of this file: Claude (or a colleague) fills in a typed JSON
 * spec, and the engine owns ALL layout. No pixel math in the spec — annotations
 * reference candles by INDEX and a semantic anchor, never by x/y pixels.
 */

import type { ModeName } from '../brand/tokens';

/** One OHLC candle. */
export interface Candle {
  o: number;
  h: number;
  l: number;
  c: number;
  /** trade volume; if ANY candle has it, a volume sub-panel renders below price */
  volume?: number;
  /** optional label shown under the candle (educational charts rarely use this) */
  label?: string;
}

export type AnchorTarget = 'high' | 'low' | 'body' | 'open' | 'close';
export type Side = 'top' | 'bottom' | 'left' | 'right';
export type TrendColor = 'bullish' | 'bearish' | 'neutral';

/** A diagonal trend arrow spanning a candle index range, floating OUTSIDE all candles. */
export interface TrendArrowSpec {
  kind: 'trendArrow';
  fromIndex: number;
  toIndex: number;
  /** 'up' floats below the candles, 'down' floats above them */
  direction: 'up' | 'down';
  color?: TrendColor;
  label?: string;
}

/** A dashed rectangle enclosing ONLY the listed candle indices (pattern zone). */
export interface PatternZoneSpec {
  kind: 'zone';
  fromIndex: number;
  toIndex: number;
  color?: TrendColor;
}

/** A curved callout pointing at one candle feature, text placed by the layout engine. */
export interface CalloutSpec {
  kind: 'callout';
  index: number;
  target?: AnchorTarget;
  text: string;            // use \n for line breaks
  color?: TrendColor;
  /** preferred placement order; engine falls back if these collide */
  preferSides?: Side[];
}

/** A horizontal side annotation ("buyers take control") to the right of a zone. */
export interface SideNoteSpec {
  kind: 'sideNote';
  index: number;           // candle the note sits beside (usually the last pattern candle)
  text: string;            // \n for line breaks
  color?: TrendColor;
}

/** A measurement bracket below two candles (engulfing "body covers body"). */
export interface BracketSpec {
  kind: 'bracket';
  fromIndex: number;
  toIndex: number;
  text: string;            // \n for line breaks
  color?: TrendColor;
}

/**
 * A shaded vertical band spanning a candle range — used for phase / regime
 * zones (accumulation, public participation, distribution). The fill is a muted
 * tint; the label sits at the top of the band with a readable backing.
 */
export interface PhaseBandSpec {
  kind: 'phaseBand';
  fromIndex: number;
  toIndex: number;
  fill: 'blue' | 'green' | 'red' | 'purple';
  label: string;           // e.g. "ACCUMULATION"
  sublabel?: string;       // e.g. "Smart money quietly building"
}

/**
 * A horizontal reference line spanning a candle range at a single price — a
 * neckline (head & shoulders), a support/resistance level (double top/bottom),
 * or the 50% midpoint of a body (piercing / dark cloud). The price is taken
 * from `price`, or read off candle `atIndex` via `target`.
 */
export interface LevelSpec {
  kind: 'level';
  fromIndex: number;
  toIndex: number;
  /** explicit price; if omitted, read from `atIndex` + `target` */
  price?: number;
  atIndex?: number;
  target?: AnchorTarget;
  label?: string;
  color?: TrendColor;
}

export type Annotation =
  | TrendArrowSpec
  | PatternZoneSpec
  | CalloutSpec
  | SideNoteSpec
  | BracketSpec
  | PhaseBandSpec
  | LevelSpec;

/** Optional zoom-out reveal: animate the visible window from a sub-range to the full range. */
export interface ZoomReveal {
  /** list of [startIndex, holdSeconds] phases; engine eases between them and refits Y */
  phases: { startIndex: number; hold: number }[];
  /** seconds spent easing between phases */
  transition?: number;
}

export interface ChartSpec {
  title: string;
  /** ONE word in the title rendered in accent colour; matched case-insensitively */
  titleAccentWord?: string;
  subtitle?: string;
  /**
   * Canvas size in px. Defaults to square 1080×1080 (the video is vertical, so
   * a chart cut-in is square/squarish). Set both for a custom aspect ratio —
   * the plot insets and the label layout engine adapt automatically.
   * Common choices: 1080×1080 (square), 1080×1350 (4:5), 1080×1920 (full vertical).
   */
  width?: number;
  height?: number;
  mode?: ModeName;          // default 'educationalWhite'
  candles: Candle[];
  annotations?: Annotation[];
  /** if present, drives the zoom-out animation; annotations can be phase-gated */
  zoom?: ZoomReveal;
  /** per-annotation reveal gating: annotation index -> phase index it appears in */
  annotationPhases?: number[];
  /**
   * Static frame: skip the draw-on animation and the annotation fade-in so the
   * VERY FIRST frame is the finished chart. Set for still-image output (the
   * pattern generator sets this automatically). Ignored when `zoom` is present.
   */
  static?: boolean;
  /** Show the title + subtitle heading. Default true. */
  showTitle?: boolean;
  /** Show the share●market watermark. Default true. */
  showWatermark?: boolean;
  /** Show TradingView-style grid lines behind the candles. Default false. */
  showGrid?: boolean;
  /** Show a right-hand price axis (scale). Default false. */
  priceAxis?: boolean;
  /** Technical indicators (TradingView-style overlays + an RSI sub-panel). */
  indicators?: IndicatorConfig;
}

/** Indicator overlays/panels computed from the candle closes. */
export interface IndicatorConfig {
  /** SMA periods drawn as overlay lines, e.g. [20] or [20, 50] (trend) */
  ma?: number[];
  /** Bollinger Bands: SMA(period) ± mult·σ, shaded channel (volatility) */
  bollinger?: { period: number; mult: number };
  /** RSI sub-panel below the price (momentum) */
  rsi?: { period: number };
}

/**
 * Props for the `Pattern` composition — a one-liner that turns a named pattern
 * into a fully laid-out, annotated `ChartSpec` with a chosen candle count.
 * This is the fast path: "bullish_harami, 7 candles" → a finished static chart.
 */
export interface PatternProps {
  /** pattern id or natural name, e.g. "bullish_harami" or "bullish harami" */
  pattern: string;
  /** TOTAL candles to draw (honoured exactly, down to the pattern's minimum) */
  candleCount?: number;
  mode?: ModeName;
  /** deterministic seed; same seed ⇒ identical chart */
  seed?: number;
  /**
   * Realistic market structure (uneven swings, volatility clustering, gaps,
   * shocks). DEFAULT true. Set false (`--ideal`) for a clean textbook shape.
   */
  realistic?: boolean;
  /**
   * Draw the on-chart annotations (trend arrows, zones, callouts, brackets,
   * levels). DEFAULT false — a clean candles-only chart. Only turn on when the
   * request explicitly asks for labels/markup.
   */
  annotate?: boolean;
  /**
   * TradingView-style chart: grid + right price axis, and NO heading/watermark —
   * just the chart. Sets showGrid + priceAxis on, showTitle + showWatermark off.
   */
  tradingView?: boolean;
  /**
   * Add the standard TradingView indicator set — Moving Average (trend),
   * Bollinger Bands (volatility) overlaid on price, and an RSI sub-panel
   * (momentum). Implies the tradingView look. Periods auto-fit small charts.
   */
  indicators?: boolean;
  /** optional overrides of the generated copy */
  title?: string;
  titleAccentWord?: string;
  subtitle?: string;
  width?: number;
  height?: number;
}
