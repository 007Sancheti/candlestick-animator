/**
 * Shared, deterministic building blocks for the pattern library.
 *
 * Everything here is PURE and seeded — the same (pattern, count, seed) always
 * produces the same candles, so a static render is reproducible frame-for-frame.
 * No `Math.random`, no `Date.now`.
 */

import type { Candle } from '../data/types';

/** Linear congruential generator — same seed ⇒ same stream. */
export function makeLCG(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

/** Symmetric jitter in [-scale/2, +scale/2]. */
export function noise(rand: () => number, scale: number): number {
  return (rand() - 0.5) * scale;
}

/**
 * Global realism switch. ON by default: candle texture has volatility
 * clustering / momentum / gaps / shocks, and chart structures get uneven leg
 * durations and amplitudes. Turn OFF (`--ideal`) for clean textbook shapes.
 */
let REALISM = true;
export function setRealism(on: boolean): void { REALISM = on; }
export function isRealistic(): boolean { return REALISM; }

/** Jitter segment weights so leg durations are uneven (no-op when ideal). */
export function jWeights(rand: () => number, w: number[]): number[] {
  return REALISM ? w.map((x) => x * (0.7 + rand() * 0.7)) : w.slice();
}

/** Jitter a net move ±amt, sign preserved, so amplitudes vary (no-op when ideal). */
export function jNet(rand: () => number, net: number, amt = 0.22): number {
  return REALISM ? net * (1 - amt + rand() * 2 * amt) : net;
}

/** Realistic-only jitter value; 0 when ideal. Use to wobble geometric envelopes. */
export function jit(rand: () => number, scale: number): number {
  return REALISM ? (rand() - 0.5) * scale : 0;
}

/**
 * A directional run of `n` candles starting near `start`, moving by `netPct`
 * over the whole run (negative = down). `vol` scales body/wick noise. This is
 * the workhorse for trend context and macro chart segments.
 */
export function seg(
  rand: () => number,
  n: number,
  start: number,
  netPct: number,
  vol = 1,
): Candle[] {
  const candles: Candle[] = [];
  if (n <= 0) return candles;
  const step = (start * netPct) / n;
  let p = start;
  let mom = 0;          // carried momentum → green/red come in runs
  let volState = vol;   // volatility clusters (calm stretches, then wild ones)
  for (let i = 0; i < n; i++) {
    if (!REALISM) {
      // clean textbook candle: gentle, even, no shocks/gaps
      mom = mom * 0.7 + (rand() - 0.5) * vol * 0.7;
      const o0 = p + (rand() - 0.5) * vol * 0.25;
      const c0 = o0 + step + mom;
      const b0 = Math.abs(c0 - o0);
      const wb0 = (0.2 + rand() * 0.5) * vol;
      candles.push({
        o: o0, c: c0,
        h: Math.max(o0, c0) + Math.pow(rand(), 1.4) * (wb0 + b0 * 0.2),
        l: Math.min(o0, c0) - Math.pow(rand(), 1.4) * (wb0 + b0 * 0.2),
      });
      p = c0;
      continue;
    }
    // GARCH-ish: volatility random-walks and persists, then mean-reverts to `vol`
    volState = Math.max(vol * 0.35, Math.min(vol * 2.7, volState * (0.78 + rand() * 0.5)));
    // momentum: persistent but mean-reverting → trends accelerate, stall, pull back
    mom = mom * 0.62 + (rand() - 0.5) * volState * 1.6;
    // rare fat-tail shock (a news candle) and the odd opening gap
    const shock = rand() < 0.05 ? (rand() - 0.5) * volState * 4.5 : 0;
    const gap = rand() < 0.1 ? (rand() - 0.5) * volState * 2.2 : 0;
    const o = p + gap + (rand() - 0.5) * volState * 0.4;
    const c = o + step + mom + shock;
    const body = Math.abs(c - o);
    // wick lengths skewed (most short, occasional long rejection wick)
    const wickBase = (0.25 + rand() * 1.3) * volState;
    const upW = Math.pow(rand(), 1.7) * (wickBase + body * 0.35);
    const dnW = Math.pow(rand(), 1.7) * (wickBase + body * 0.35);
    const h = Math.max(o, c) + upW;
    const l = Math.min(o, c) - dnW;
    candles.push({ o, h, l, c });
    p = c;
  }
  return candles;
}

export type Dir = 'up' | 'down' | 'flat';

/** Context run in a named direction; gentle by default so the pattern dominates. */
export function trendRun(rand: () => number, n: number, start: number, dir: Dir, strength = 0.12): Candle[] {
  if (dir === 'flat') return seg(rand, n, start, 0, 1.1);
  const pct = dir === 'up' ? strength : -strength;
  return seg(rand, n, start, pct, 1.0);
}

/**
 * An organic random walk loosely bounded between `S` (support) and `R`
 * (resistance). There's no scripted "leg to R, leg to S" — a mean-reverting
 * force only kicks in near the edges, so price drifts, consolidates mid-range,
 * and tests the levels at irregular depths (sometimes overshooting, sometimes
 * falling short). This is what makes a support/resistance chart look real.
 */
export function bandWalk(rand: () => number, n: number, S: number, R: number, vol = 1.6): Candle[] {
  const candles: Candle[] = [];
  if (n <= 0) return candles;
  const mid = (S + R) / 2;
  const half = (R - S) / 2 || 1;
  let p = S + (R - S) * (0.1 + rand() * 0.25);
  let mom = 0;
  let volState = vol;
  for (let i = 0; i < n; i++) {
    volState = Math.max(vol * 0.4, Math.min(vol * 2.3, volState * (0.8 + rand() * 0.45)));
    // near-free walk through the inner ~62% of the band; a strong wall only kicks
    // in past that, so price traverses the full range and bounces off the edges.
    const pos = (p - mid) / half;
    const edge = Math.max(0, Math.abs(pos) - 0.62);
    const restore = -Math.sign(pos) * Math.pow(edge, 1.7) * half * 0.7;
    mom = mom * 0.6 + (rand() - 0.5) * volState * 1.9 + restore;
    const gap = rand() < 0.08 ? (rand() - 0.5) * volState * 1.8 : 0;
    const o = p + gap + (rand() - 0.5) * volState * 0.4;
    const c = o + mom;
    const body = Math.abs(c - o);
    const wb = (0.25 + rand() * 1.2) * volState;
    const h = Math.max(o, c) + Math.pow(rand(), 1.7) * (wb + body * 0.3);
    const l = Math.min(o, c) - Math.pow(rand(), 1.7) * (wb + body * 0.3);
    candles.push({ o, h, l, c });
    p = c;
  }
  return candles;
}

/** Last close of a run, or a fallback if the run is empty. */
export function lastClose(run: Candle[], fallback: number): number {
  return run.length ? run[run.length - 1].c : fallback;
}

/** Read one price feature off a candle. */
export function priceOf(c: Candle, target: 'high' | 'low' | 'open' | 'close' | 'body'): number {
  switch (target) {
    case 'high': return c.h;
    case 'low': return c.l;
    case 'open': return c.o;
    case 'close': return c.c;
    case 'body': return (c.o + c.c) / 2;
  }
}

/**
 * Split `total` candles across segments by `weights`, honouring per-segment
 * minimums, ALWAYS summing to exactly `total`. This is what makes "render this
 * pattern with N candles" produce exactly N candles for macro chart patterns.
 */
export function splitCounts(total: number, weights: number[], mins?: number[]): number[] {
  const k = weights.length;
  const wsum = weights.reduce((a, b) => a + b, 0) || k;
  const order = weights
    .map((w, i) => [w, i] as [number, number])
    .sort((a, b) => b[0] - a[0])
    .map((x) => x[1]);

  // Too few candles to give every segment one: fill from the heaviest down.
  if (total < k) {
    const out = weights.map(() => 0);
    for (let i = 0; i < total; i++) out[order[i]] = 1;
    return out;
  }

  const mn = (mins ?? weights.map(() => 1)).map((m) => Math.max(1, m));
  let minSum = mn.reduce((a, b) => a + b, 0);
  const base = total >= minSum ? mn.slice() : weights.map(() => 1);
  if (total < minSum) minSum = k; // we relaxed to 1-each

  let rem = total - base.reduce((a, b) => a + b, 0);
  const add = weights.map((w) => Math.floor((rem * w) / wsum));
  const counts = base.map((c, i) => c + add[i]);
  let left = total - counts.reduce((a, b) => a + b, 0);
  for (let i = 0; left > 0; i++, left--) counts[order[i % k]]++;
  return counts;
}

/**
 * Allocate context candles around a fixed-size pattern core so the WHOLE chart
 * is exactly `total` candles. `preFrac` of the context goes before the pattern
 * (the set-up trend), the rest after (the resolution).
 */
export function allocateContext(total: number, coreLen: number, preFrac = 0.6): { pre: number; post: number } {
  const rest = Math.max(0, total - coreLen);
  const pre = Math.round(rest * preFrac);
  return { pre, post: rest - pre };
}
