/**
 * Scales: map candle index -> x px and price -> y px.
 *
 * These are PURE functions computed once per frame from the visible window.
 * Every annotation placement is derived from them, so arrow/zone geometry is
 * deterministic geometry — never an after-render `convertToPixel` race.
 */

import type { Candle } from '../data/types';
import { GEO } from '../brand/tokens';

export interface Plot {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Scales {
  /** centre-x pixel of candle at integer index (fractional indices interpolate) */
  sx: (index: number) => number;
  /** y pixel of a price */
  sy: (price: number) => number;
  /** candle body half-width in px */
  halfW: number;
  /** visible index window [start, end] (inclusive, may be fractional) */
  window: [number, number];
  plot: Plot;
}

export interface YDomain {
  min: number;
  max: number;
}

/** Compute the price domain spanning a (possibly fractional) visible index window. */
export function domainForWindow(
  candles: Candle[],
  start: number,
  end: number,
  padFrac = 0.12,
): YDomain {
  const lo = Math.max(0, Math.floor(start));
  const hi = Math.min(candles.length - 1, Math.ceil(end));
  let min = Infinity;
  let max = -Infinity;
  for (let i = lo; i <= hi; i++) {
    if (candles[i].l < min) min = candles[i].l;
    if (candles[i].h > max) max = candles[i].h;
  }
  const pad = (max - min) * padFrac || 1;
  return { min: min - pad, max: max + pad };
}

export function makeScales(
  plot: Plot,
  window: [number, number],
  yDomain: YDomain,
): Scales {
  const [wStart, wEnd] = window;
  const span = Math.max(1e-6, wEnd - wStart);
  // one slot per visible index; centre the candle in its slot
  const slot = plot.w / (span + 1);
  const halfW = (slot * GEO.candleWidthFrac) / 2;

  const sx = (index: number) =>
    plot.x + slot * (index - wStart + 0.5);

  const sy = (price: number) =>
    plot.y + plot.h * (1 - (price - yDomain.min) / (yDomain.max - yDomain.min));

  return { sx, sy, halfW, window, plot };
}

/** Bounding box (px) of a single candle including its wick. */
export function candleBox(c: Candle, index: number, s: Scales) {
  const cx = s.sx(index);
  return {
    x: cx - s.halfW,
    y: s.sy(c.h),
    w: s.halfW * 2,
    h: s.sy(c.l) - s.sy(c.h),
    cx,
    topY: s.sy(c.h),
    botY: s.sy(c.l),
  };
}
