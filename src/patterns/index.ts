/**
 * Pattern registry + resolver. Turns a pattern name (id OR loose natural text)
 * and a candle count into a finished, static `ChartSpec`.
 *
 *   buildPatternSpec({ pattern: 'bullish harami', candleCount: 7 })
 *
 * yields a 7-candle chart with the 2-candle harami sitting in context. The count
 * is honoured exactly, down to the pattern's structural minimum (you can't draw
 * a 2-candle harami in 1 candle — it clamps up and the chart stays valid).
 */

import type { ChartSpec, PatternProps } from '../data/types';
import { assembleMicro, MICRO, type MicroSpec } from './micro';
import { MACRO } from './macro';
import { makeLCG, setRealism } from './util';
import { fitPeriod } from '../chart/indicators';

/** Normalise free text to an id-ish key: lower, spaces/dashes → _, drop "pattern". */
function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/_pattern$/, '')
    .replace(/^_+|_+$/g, '');
}

const microById: Record<string, MicroSpec> = Object.fromEntries(MICRO.map((m) => [m.id, m]));

/**
 * Aliases → canonical id. Keys are normalised on lookup, so "Bullish Harami",
 * "bullish-harami" and "bullish_harami" all resolve. Add freely.
 */
const ALIASES: Record<string, string> = {
  harami: 'bullish_harami',
  harami_cross: 'bullish_harami_cross',
  engulfing: 'bullish_engulfing',
  bullish_engulfing_candle: 'bullish_engulfing',
  bearish_engulfing_candle: 'bearish_engulfing',
  piercing: 'piercing_line',
  piercing_pattern: 'piercing_line',
  dark_cloud: 'dark_cloud_cover',
  marubozu: 'bullish_marubozu',
  green_marubozu: 'bullish_marubozu',
  red_marubozu: 'bearish_marubozu',
  star: 'morning_star',
  doji_star: 'morning_doji_star',
  soldiers: 'three_white_soldiers',
  three_soldiers: 'three_white_soldiers',
  crows: 'three_black_crows',
  three_crows: 'three_black_crows',
  abandoned_baby: 'abandoned_baby_bullish',
  tweezers_top: 'tweezer_top',
  tweezers_bottom: 'tweezer_bottom',
  kicker: 'bullish_kicker',
  hs: 'head_and_shoulders',
  head_shoulders: 'head_and_shoulders',
  inverse_hs: 'inverse_head_and_shoulders',
  inverted_head_and_shoulders: 'inverse_head_and_shoulders',
  reverse_head_and_shoulders: 'inverse_head_and_shoulders',
  cup_handle: 'cup_and_handle',
  cup: 'cup_and_handle',
  ascending_triangle_pattern: 'ascending_triangle',
  flag: 'bull_flag',
  pennant: 'symmetrical_triangle',
  wedge: 'rising_wedge',
  saucer: 'rounding_bottom',
  rounded_bottom: 'rounding_bottom',
  range: 'sideways',
  consolidation: 'sideways',
  realistic: 'market',
  price_action: 'market',
  ohlc: 'market',
  chart: 'market',
  support_and_resistance: 'support_resistance',
  support: 'support_resistance',
  resistance: 'support_resistance',
  s_r: 'support_resistance',
  sr: 'support_resistance',
  support_resistance_levels: 'multi_support_resistance',
  multiple_support_resistance: 'multi_support_resistance',
  multi_sr: 'multi_support_resistance',
  sr_levels: 'multi_support_resistance',
  key_levels: 'multi_support_resistance',
  breakout: 'range_breakout',
  gap_up: 'range_breakout',
  gap_up_breakout: 'range_breakout',
  range_breakout_gap_up: 'range_breakout',
  breakdown: 'range_breakdown',
  gap_down: 'range_breakdown',
};

export interface PatternInfo {
  id: string;
  title: string;
  category: 'single' | 'double' | 'triple' | 'chart';
  /** structural minimum candle count (core size for micro; ~segments for macro) */
  minCandles: number;
  defaultCount: number;
}

/** Every pattern the skill can draw, for listing / discovery. */
export function listPatterns(): PatternInfo[] {
  const micro = MICRO.map((m) => ({
    id: m.id,
    title: m.title,
    category: m.category,
    minCandles: m.coreLen,
    defaultCount: Math.max(m.coreLen + 6, m.coreLen * 3),
  }));
  const macro = Object.entries(MACRO).map(([id, p]) => ({
    id,
    title: p.title,
    category: 'chart' as const,
    minCandles: 6,
    defaultCount: p.defaultCount,
  }));
  return [...micro, ...macro];
}

/** Resolve a name (id, alias, or loose text) to a canonical id, or null. */
export function resolvePattern(name: string): string | null {
  const key = norm(name);
  if (microById[key] || MACRO[key]) return key;
  if (ALIASES[key]) return ALIASES[key];
  // last resort: a contains-match against known ids (e.g. "bullish harami reversal")
  const ids = [...Object.keys(microById), ...Object.keys(MACRO)];
  const hit = ids.find((id) => key.includes(id) || id.includes(key));
  return hit ?? null;
}

/** Build a finished spec from pattern props. Throws on an unknown pattern. */
export function buildPatternSpec(props: PatternProps): ChartSpec {
  const id = resolvePattern(props.pattern);
  if (!id) {
    const all = listPatterns().map((p) => p.id).join(', ');
    throw new Error(`Unknown pattern "${props.pattern}". Known patterns: ${all}`);
  }
  // Realistic market structure is the DEFAULT; opt out with realistic:false (--ideal).
  setRealism(props.realistic !== false);

  const seed = props.seed ?? 7;
  const rand = makeLCG(seed);
  const wantIndicators = !!props.indicators;
  const explicit = props.candleCount && props.candleCount > 0 ? props.candleCount : 0;

  let base: ChartSpec;
  if (microById[id]) {
    const def = microById[id];
    const count = explicit || (wantIndicators ? 60 : Math.max(def.coreLen + 6, def.coreLen * 3));
    base = assembleMicro(rand, count, def);
  } else {
    const def = MACRO[id];
    const count = explicit || (wantIndicators ? 60 : def.defaultCount);
    base = def.build(rand, count);
  }

  // Annotations are OFF by default — a clean candles-only chart. Only keep them
  // when the request explicitly asks for labels/markup (annotate: true).
  if (!props.annotate) {
    base = { ...base, annotations: [], annotationPhases: undefined };
  }

  // TradingView preset: grid + price axis, no heading/watermark — just the chart.
  if (props.tradingView || wantIndicators) {
    base = { ...base, showTitle: false, showWatermark: false, showGrid: true, priceAxis: true };
  }

  // Standard indicator set: MA (trend) + Bollinger (volatility) + RSI (momentum).
  if (wantIndicators) {
    const n = base.candles.length;
    base = {
      ...base,
      indicators: {
        ma: [fitPeriod(20, n)],
        bollinger: { period: fitPeriod(20, n), mult: 2 },
        rsi: { period: fitPeriod(14, n) },
      },
    };
  }

  // apply optional overrides + mode/size
  return {
    ...base,
    mode: props.mode ?? base.mode,
    title: props.title ?? base.title,
    titleAccentWord: props.titleAccentWord ?? base.titleAccentWord,
    subtitle: props.subtitle ?? base.subtitle,
    width: props.width ?? base.width,
    height: props.height ?? base.height,
  };
}
