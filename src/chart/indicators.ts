/**
 * Technical indicators — pure functions over candle closes. All return arrays
 * aligned to the candle index (with `null` where there isn't enough lookback),
 * so the renderers can map them straight through the x-scale.
 *
 *   trend      → SMA (moving average)
 *   volatility → Bollinger Bands (SMA ± mult·σ)
 *   momentum   → RSI (Wilder smoothing)
 */

import type { Candle } from '../data/types';

export type Series = (number | null)[];

export function closes(candles: Candle[]): number[] {
  return candles.map((c) => c.c);
}

/** Simple moving average. */
export function sma(values: number[], period: number): Series {
  const out: Series = values.map(() => null);
  if (period < 1) return out;
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export interface Bands {
  mid: Series;
  upper: Series;
  lower: Series;
}

/** Bollinger Bands: middle = SMA(period), bands = ± mult · population stddev. */
export function bollinger(values: number[], period: number, mult: number): Bands {
  const mid = sma(values, period);
  const upper: Series = values.map(() => null);
  const lower: Series = values.map(() => null);
  for (let i = period - 1; i < values.length; i++) {
    const m = mid[i];
    if (m == null) continue;
    let v = 0;
    for (let k = i - period + 1; k <= i; k++) v += (values[k] - m) ** 2;
    const sd = Math.sqrt(v / period);
    upper[i] = m + mult * sd;
    lower[i] = m - mult * sd;
  }
  return { mid, upper, lower };
}

/** RSI with Wilder's smoothing, 0..100. */
export function rsi(values: number[], period: number): Series {
  const out: Series = values.map(() => null);
  if (values.length <= period) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = values[i] - values[i - 1];
    if (d >= 0) gain += d;
    else loss -= d;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  for (let i = period + 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    const g = d >= 0 ? d : 0;
    const l = d < 0 ? -d : 0;
    avgGain = (avgGain * (period - 1) + g) / period;
    avgLoss = (avgLoss * (period - 1) + l) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

/** Clamp a requested period to what the data length can actually support. */
export function fitPeriod(requested: number, n: number, min = 2): number {
  return Math.max(min, Math.min(requested, Math.floor(n / 2)));
}
