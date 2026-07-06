/**
 * Macro patterns — multi-bar chart structures (trends, head & shoulders, tops &
 * bottoms, cup & handle, triangles, flags, wedges, rounding bottoms).
 *
 * Unlike micro patterns, these have no fixed candle count: they're shapes drawn
 * across however many candles you ask for. Every builder takes `N` and lays the
 * shape across EXACTLY `N` candles (segment lengths come from `splitCounts`, the
 * custom-curve builders loop N times), so "double top, 40 candles" is 40.
 */

import type { Annotation, Candle, ChartSpec } from '../data/types';
import { bandWalk, isRealistic, jit, jNet, jWeights, lastClose, noise, seg, splitCounts } from './util';

const START = 500;

interface Meta {
  title: string;
  accent: string;
  subtitle: string;
  defaultCount: number;
}

function spec(meta: Meta, candles: Candle[], annotations: Annotation[]): ChartSpec {
  return {
    title: meta.title,
    titleAccentWord: meta.accent,
    subtitle: meta.subtitle,
    candles,
    annotations,
    static: true,
  };
}

/** Chain directional segments; returns candles + the start index of each segment. */
function chain(
  rand: () => number,
  start: number,
  parts: { n: number; net: number; vol?: number }[],
): { candles: Candle[]; starts: number[] } {
  const candles: Candle[] = [];
  const starts: number[] = [];
  let p = start;
  for (const part of parts) {
    starts.push(candles.length);
    const run = seg(rand, part.n, p, part.net, part.vol ?? 1);
    candles.push(...run);
    p = lastClose(run, p);
  }
  return { candles, starts };
}

const argmaxHigh = (cs: Candle[], lo = 0, hi = cs.length - 1): number => {
  let bi = lo;
  for (let i = lo; i <= hi; i++) if (cs[i].h > cs[bi].h) bi = i;
  return bi;
};
const argminLow = (cs: Candle[], lo = 0, hi = cs.length - 1): number => {
  let bi = lo;
  for (let i = lo; i <= hi; i++) if (cs[i].l < cs[bi].l) bi = i;
  return bi;
};

export interface MacroPattern extends Meta {
  build: (rand: () => number, n: number) => ChartSpec;
}

// ── simple trends ───────────────────────────────────────────────────────────────

function trendBuild(meta: Meta, dir: 'up' | 'down') {
  return (rand: () => number, n: number): ChartSpec => {
    const { candles } = chain(rand, dir === 'up' ? 480 : 530, [{ n, net: jNet(rand, dir === 'up' ? 0.15 : -0.15, 0.15) }]);
    const lo = candles.length - 1;
    const a = Math.floor(candles.length / 3);
    const b = Math.floor((candles.length * 2) / 3);
    const ann: Annotation[] = dir === 'up'
      ? [
          { kind: 'trendArrow', fromIndex: 0, toIndex: lo, direction: 'up', color: 'bullish', label: 'Primary uptrend' },
          { kind: 'callout', index: a, target: 'low', text: 'Higher low', color: 'bullish', preferSides: ['bottom'] },
          { kind: 'callout', index: b, target: 'high', text: 'Higher high', color: 'bullish', preferSides: ['top'] },
        ]
      : [
          { kind: 'trendArrow', fromIndex: 0, toIndex: lo, direction: 'down', color: 'bearish', label: 'Primary downtrend' },
          { kind: 'callout', index: a, target: 'high', text: 'Lower high', color: 'bearish', preferSides: ['top'] },
          { kind: 'callout', index: b, target: 'low', text: 'Lower low', color: 'bearish', preferSides: ['bottom'] },
        ];
    return spec(meta, candles, ann);
  };
}

function sidewaysBuild(meta: Meta) {
  return (rand: () => number, n: number): ChartSpec => {
    const { candles } = chain(rand, START, [{ n, net: 0, vol: 1.8 }]);
    const hi = argmaxHigh(candles);
    const lo = argminLow(candles);
    const top = candles[hi].h;
    const bot = candles[lo].l;
    return spec(meta, candles, [
      { kind: 'level', fromIndex: 0, toIndex: candles.length - 1, price: top, label: 'Resistance', color: 'bearish' },
      { kind: 'level', fromIndex: 0, toIndex: candles.length - 1, price: bot, label: 'Support', color: 'bullish' },
      { kind: 'callout', index: Math.floor(candles.length / 2), target: 'body', text: 'Range-bound\n(no trend)', color: 'neutral', preferSides: ['right', 'left'] },
    ]);
  };
}

// ── head & shoulders family ──────────────────────────────────────────────────────

function hAndS(meta: Meta, inverse: boolean) {
  return (rand: () => number, n: number): ChartSpec => {
    const s = inverse ? -1 : 1;
    const N = inverse ? 522 : 478;          // neckline baseline
    const R = isRealistic();
    const amp = R ? 36 + rand() * 12 : 42;  // head height above the neckline
    // Targets in the pattern direction. When realistic, shoulders are
    // INDEPENDENTLY random (unequal), troughs jitter (uneven neckline) and the
    // breakdown varies; when ideal, it's a clean symmetric textbook shape.
    const ls = N + s * amp * (R ? 0.48 + rand() * 0.2 : 0.6);
    const hd = N + s * amp * (R ? 0.92 + rand() * 0.16 : 1.0);
    const rs = N + s * amp * (R ? 0.46 + rand() * 0.24 : 0.6);
    const t1 = N + (R ? s * (rand() - 0.5) * 9 : 0);
    const t2 = N + (R ? s * (rand() - 0.5) * 9 : 0);
    const startP = N - s * (R ? 10 + rand() * 14 : 16);
    const endP = N - s * amp * (R ? 0.7 + rand() * 0.5 : 0.9);   // measured-move break
    const targets = [ls, t1, hd, t2, rs, endP];
    // uneven (realistic) or even (ideal) leg durations; breakdown leg gets most room
    const counts = splitCounts(n, jWeights(rand, [1.1, 0.85, 1.2, 0.9, 1.0, 1.5]), [2, 2, 2, 2, 2, 2]);

    const candles: Candle[] = [];
    const starts: number[] = [];
    let p = startP;
    for (let i = 0; i < 6; i++) {
      starts.push(candles.length);
      const leg = seg(rand, counts[i], p, (targets[i] - p) / p, 1.4);
      candles.push(...leg);
      if (leg.length) p = leg[leg.length - 1].c;
    }
    const last = candles.length - 1;

    const peak = (a: number, b: number) => (inverse ? argminLow(candles, a, b) : argmaxHigh(candles, a, b));
    const trough = (a: number, b: number) => (inverse ? argmaxHigh(candles, a, b) : argminLow(candles, a, b));
    const lsPk = peak(starts[0], starts[1] - 1);
    const hdPk = peak(starts[2], starts[3] - 1);
    const rsPk = peak(starts[4], starts[5] - 1);
    const tr1 = trough(starts[1], starts[2] - 1);
    const tr2 = trough(starts[3], starts[4] - 1);
    const neckPrice = ((inverse ? candles[tr1].h : candles[tr1].l) + (inverse ? candles[tr2].h : candles[tr2].l)) / 2;
    const tgt = inverse ? 'low' : 'high';
    const breakDir = inverse ? 'up' : 'down';
    const breakCol = inverse ? 'bullish' : 'bearish';
    return spec(meta, candles, [
      { kind: 'callout', index: lsPk, target: tgt, text: 'Left\nShoulder', color: 'neutral', preferSides: inverse ? ['bottom', 'left'] : ['top', 'left'] },
      { kind: 'callout', index: hdPk, target: tgt, text: inverse ? 'Head\n(lowest)' : 'Head\n(highest)', color: breakCol, preferSides: inverse ? ['bottom'] : ['top'] },
      { kind: 'callout', index: rsPk, target: tgt, text: 'Right\nShoulder', color: 'neutral', preferSides: inverse ? ['bottom', 'right'] : ['top', 'right'] },
      { kind: 'level', fromIndex: lsPk, toIndex: last, price: neckPrice, label: 'Neckline', color: 'neutral' },
      { kind: 'trendArrow', fromIndex: Math.min(rsPk + 1, last), toIndex: last, direction: breakDir, color: breakCol, label: inverse ? 'Breakout' : 'Breakdown' },
    ]);
  };
}

// ── double / triple tops & bottoms ────────────────────────────────────────────────

function multiTop(meta: Meta, peaks: 2 | 3, bottom: boolean) {
  return (rand: () => number, n: number): ChartSpec => {
    const s = bottom ? -1 : 1;
    const parts =
      peaks === 2
        ? [{ n: 0, net: 0.1 * s }, { n: 0, net: 0.04 * s }, { n: 0, net: -0.045 * s }, { n: 0, net: 0.045 * s }, { n: 0, net: -0.085 * s }]
        : [{ n: 0, net: 0.1 * s }, { n: 0, net: 0.04 * s }, { n: 0, net: -0.045 * s }, { n: 0, net: 0.045 * s }, { n: 0, net: -0.045 * s }, { n: 0, net: 0.045 * s }, { n: 0, net: -0.085 * s }];
    const weights = peaks === 2 ? [5, 2, 3, 2, 5] : [5, 2, 3, 2, 3, 2, 5];
    const counts = splitCounts(n, jWeights(rand, weights), weights.map(() => 1));
    counts.forEach((c, i) => (parts[i].n = c));
    // jitter each leg's move so the two/three tops are unequal (real, not cloned)
    parts.forEach((pt) => (pt.net = jNet(rand, pt.net, 0.18)));
    const { candles, starts } = chain(rand, bottom ? 530 : 470, parts);
    const tgt = bottom ? 'low' : 'high';
    const col = bottom ? 'bullish' : 'bearish';
    const last = candles.length - 1;
    const extremes = peaks === 2 ? [starts[1] - 1, starts[3] - 1] : [starts[1] - 1, starts[3] - 1, starts[5] - 1];
    const lvlIdx = bottom ? argminLow(candles, 0, starts[peaks === 2 ? 4 : 6]) : argmaxHigh(candles, 0, starts[peaks === 2 ? 4 : 6]);
    const labels = bottom
      ? (peaks === 2 ? ['First Bottom', 'Second Bottom\n(same level)'] : ['Bottom 1', 'Bottom 2', 'Bottom 3\n(same level)'])
      : (peaks === 2 ? ['First Top', 'Second Top\n(same level)'] : ['Top 1', 'Top 2', 'Top 3\n(same level)']);
    const ann: Annotation[] = extremes.map((idx, i) => ({
      kind: 'callout',
      index: Math.max(0, idx),
      target: tgt,
      text: labels[i],
      color: col,
      preferSides: bottom ? ['bottom'] : ['top'],
    }));
    ann.push({ kind: 'level', fromIndex: 0, toIndex: last, price: bottom ? candles[lvlIdx].l : candles[lvlIdx].h, label: bottom ? 'Support' : 'Resistance', color: col });
    ann.push({ kind: 'trendArrow', fromIndex: Math.min(extremes[extremes.length - 1] + 1, last), toIndex: last, direction: bottom ? 'up' : 'down', color: col, label: bottom ? 'Breakout' : 'Breakdown' });
    return spec(meta, candles, ann);
  };
}

// ── cup & handle ─────────────────────────────────────────────────────────────────

function cupAndHandleBuild(meta: Meta) {
  return (rand: () => number, n: number): ChartSpec => {
    const counts = splitCounts(n, jWeights(rand, [4, 5, 4, 3, 2]), [2, 2, 2, 1, 1]);
    const { candles, starts } = chain(rand, 520, [
      { n: counts[0], net: jNet(rand, -0.16), vol: 1.2 },   // left side down
      { n: counts[1], net: 0.0, vol: 1.0 },                 // rounded base
      { n: counts[2], net: jNet(rand, 0.18), vol: 1.2 },    // right side up
      { n: counts[3], net: jNet(rand, -0.05), vol: 0.9 },   // handle
      { n: counts[4], net: jNet(rand, 0.1), vol: 1.3 },     // breakout
    ]);
    const last = candles.length - 1;
    const baseIdx = argminLow(candles, starts[1], starts[2]);
    const lipIdx = argmaxHigh(candles, starts[2], starts[3]);
    const handleStart = starts[3];
    return spec(meta, candles, [
      { kind: 'callout', index: baseIdx, target: 'low', text: 'Rounded base', color: 'neutral', preferSides: ['bottom'] },
      { kind: 'level', fromIndex: 0, toIndex: last, price: candles[lipIdx].h, label: 'Resistance / breakout level', color: 'neutral' },
      { kind: 'zone', fromIndex: handleStart, toIndex: Math.max(handleStart, starts[4] - 1), color: 'neutral' },
      { kind: 'callout', index: Math.floor((handleStart + starts[4] - 1) / 2), target: 'body', text: 'Handle\n(consolidation)', color: 'neutral', preferSides: ['top'] },
      { kind: 'trendArrow', fromIndex: starts[4], toIndex: last, direction: 'up', color: 'bullish', label: 'Breakout' },
    ]);
  };
}

// ── triangles ────────────────────────────────────────────────────────────────────

function triangleBuild(meta: Meta, kind: 'asc' | 'desc' | 'sym') {
  return (rand: () => number, n: number): ChartSpec => {
    const candles: Candle[] = [];
    const top = START + 16;
    const bot = START - 16;
    for (let i = 0; i < n; i++) {
      const f = n > 1 ? i / (n - 1) : 0;
      let hi: number, lo: number;
      const wob = jit(rand, 5); // envelope wobble — touches aren't pixel-perfect (real)
      if (kind === 'asc') {
        hi = top - rand() * 2 - Math.abs(jit(rand, 4));
        lo = top - (24 * (1 - f) + 4) - rand() * 2 + wob;
      } else if (kind === 'desc') {
        lo = bot + rand() * 2 + Math.abs(jit(rand, 4));
        hi = bot + (24 * (1 - f) + 4) + rand() * 2 + wob;
      } else {
        const a = 24 * (1 - f) + 4;
        const mid = START;
        hi = mid + a + rand() * 2 + wob;
        lo = mid - a - rand() * 2 + jit(rand, 5);
      }
      const up = i % 2 === 0;
      const o = up ? lo + (hi - lo) * 0.3 : hi - (hi - lo) * 0.3;
      const c = up ? hi - (hi - lo) * 0.25 : lo + (hi - lo) * 0.25;
      candles.push({ o, h: hi + 0.5, l: lo - 0.5, c });
    }
    const last = n - 1;
    const ann: Annotation[] = [];
    if (kind === 'asc') {
      ann.push({ kind: 'level', fromIndex: 0, toIndex: last, price: top, label: 'Flat resistance', color: 'bearish' });
      ann.push({ kind: 'trendArrow', fromIndex: 0, toIndex: last, direction: 'up', color: 'bullish', label: 'Rising lows' });
    } else if (kind === 'desc') {
      ann.push({ kind: 'level', fromIndex: 0, toIndex: last, price: bot, label: 'Flat support', color: 'bullish' });
      ann.push({ kind: 'trendArrow', fromIndex: 0, toIndex: last, direction: 'down', color: 'bearish', label: 'Falling highs' });
    } else {
      ann.push({ kind: 'trendArrow', fromIndex: 0, toIndex: last, direction: 'down', color: 'bearish', label: 'Lower highs' });
      ann.push({ kind: 'trendArrow', fromIndex: 0, toIndex: last, direction: 'up', color: 'bullish', label: 'Higher lows' });
      ann.push({ kind: 'callout', index: Math.floor(n * 0.78), target: 'body', text: 'Coil\n(decision near)', color: 'neutral', preferSides: ['right'] });
    }
    return spec(meta, candles, ann);
  };
}

// ── flags ────────────────────────────────────────────────────────────────────────

function flagBuild(meta: Meta, bull: boolean) {
  return (rand: () => number, n: number): ChartSpec => {
    const s = bull ? 1 : -1;
    const counts = splitCounts(n, jWeights(rand, [3, 4, 2]), [2, 2, 1]);
    const { candles, starts } = chain(rand, bull ? 480 : 520, [
      { n: counts[0], net: jNet(rand, 0.22 * s), vol: 1.0 },  // pole
      { n: counts[1], net: jNet(rand, -0.05 * s), vol: 0.7 }, // flag (drifts against trend)
      { n: counts[2], net: jNet(rand, 0.12 * s), vol: 1.1 },  // breakout
    ]);
    const last = candles.length - 1;
    return spec(meta, candles, [
      { kind: 'trendArrow', fromIndex: 0, toIndex: Math.max(0, starts[1] - 1), direction: bull ? 'up' : 'down', color: bull ? 'bullish' : 'bearish', label: 'Pole' },
      { kind: 'zone', fromIndex: starts[1], toIndex: Math.max(starts[1], starts[2] - 1), color: 'neutral' },
      { kind: 'callout', index: Math.floor((starts[1] + starts[2] - 1) / 2), target: 'body', text: 'Flag\n(consolidation)', color: 'neutral', preferSides: bull ? ['top'] : ['bottom'] },
      { kind: 'trendArrow', fromIndex: starts[2], toIndex: last, direction: bull ? 'up' : 'down', color: bull ? 'bullish' : 'bearish', label: 'Continuation' },
    ]);
  };
}

// ── wedges ───────────────────────────────────────────────────────────────────────

function wedgeBuild(meta: Meta, rising: boolean) {
  return (rand: () => number, n: number): ChartSpec => {
    const candles: Candle[] = [];
    const slope = (rising ? 1 : -1) * (28 / Math.max(1, n - 1));
    for (let i = 0; i < n; i++) {
      const f = n > 1 ? i / (n - 1) : 0;
      const mid = START + slope * i + jit(rand, 4);
      const a = 18 * (1 - f) + 3; // converging amplitude
      const hi = mid + a + rand() * 1.5 + Math.abs(jit(rand, 3));
      const lo = mid - a - rand() * 1.5 - Math.abs(jit(rand, 3));
      const up = i % 2 === 0;
      const o = up ? lo + (hi - lo) * 0.3 : hi - (hi - lo) * 0.3;
      const c = up ? hi - (hi - lo) * 0.25 : lo + (hi - lo) * 0.25;
      candles.push({ o, h: hi + 0.5, l: lo - 0.5, c });
    }
    const last = n - 1;
    const breakDir = rising ? 'down' : 'up';
    const breakCol = rising ? 'bearish' : 'bullish';
    return spec(meta, candles, [
      { kind: 'trendArrow', fromIndex: 0, toIndex: last, direction: rising ? 'up' : 'down', color: 'neutral', label: rising ? 'Rising highs' : 'Falling highs' },
      { kind: 'callout', index: Math.floor(n * 0.82), target: 'body', text: rising ? 'Bearish:\nmomentum fades' : 'Bullish:\nselling fades', color: breakCol, preferSides: ['right'] },
      { kind: 'trendArrow', fromIndex: Math.max(0, last - 2), toIndex: last, direction: breakDir, color: breakCol, label: 'Likely break' },
    ]);
  };
}

// ── rounding bottom ────────────────────────────────────────────────────────────────

function roundingBottomBuild(meta: Meta) {
  return (rand: () => number, n: number): ChartSpec => {
    const candles: Candle[] = [];
    const depth = 60;
    const bottom = START - depth;
    for (let i = 0; i < n; i++) {
      const f = n > 1 ? i / (n - 1) : 0.5;
      const shape = Math.pow(2 * f - 1, 2); // 1 at edges, 0 at middle
      const mid = bottom + depth * shape + jit(rand, 6); // uneven saucer (real)
      const o = mid + noise(rand, 2);
      const c = mid + noise(rand, 2.2) + jit(rand, 2);
      const h = Math.max(o, c) + rand() * 2 + Math.abs(jit(rand, 2));
      const l = Math.min(o, c) - rand() * 2 - Math.abs(jit(rand, 2));
      candles.push({ o, h, l, c });
    }
    const last = n - 1;
    return spec(meta, candles, [
      { kind: 'callout', index: Math.floor(n / 2), target: 'low', text: 'Rounded base\n(saucer)', color: 'neutral', preferSides: ['bottom'] },
      { kind: 'trendArrow', fromIndex: Math.floor(n * 0.55), toIndex: last, direction: 'up', color: 'bullish', label: 'Recovery' },
    ]);
  };
}

// ── range breakout (with gap up) ────────────────────────────────────────────────

function rangeBreakoutBuild(meta: Meta, dir: 'up' | 'down') {
  return (rand: () => number, n: number): ChartSpec => {
    let post = Math.min(5, Math.max(2, Math.round((n - 1) * 0.22)));
    let rangeN = n - 1 - post; // 1 explosive gap candle
    if (rangeN < 3) { rangeN = Math.max(3, n - 2); post = Math.max(1, n - 1 - rangeN); }

    const mid = START;
    const amp = 14;
    const top = mid + amp;
    const bot = mid - amp;
    const candles: Candle[] = [];

    // 1) the range: oscillate between support and resistance (wobbly when real)
    for (let i = 0; i < rangeN; i++) {
      const up = i % 2 === 0;
      const hi = top - rand() * 3 + jit(rand, 4);
      const lo = bot + rand() * 3 + jit(rand, 4);
      const o = up ? lo + (hi - lo) * 0.3 : hi - (hi - lo) * 0.3;
      const c = up ? hi - (hi - lo) * 0.25 : lo + (hi - lo) * 0.25;
      candles.push({ o, h: hi + 0.5, l: lo - 0.5, c });
    }

    // 2) the gap candle — opens clear of the range, strong body, no overlap
    const gap = 11;
    const s = dir === 'up' ? 1 : -1;
    const edge = dir === 'up' ? top : bot;
    const gO = edge + s * gap;          // opens past resistance/support, leaving a visible gap
    const gC = gO + s * 16;
    const gapCandle: Candle = dir === 'up'
      ? { o: gO, h: gC + 1, l: gO - 1, c: gC }
      : { o: gO, h: gO + 1, l: gC - 1, c: gC };
    candles.push(gapCandle);
    const gapIdx = candles.length - 1;

    // 3) continuation in the breakout direction
    const cont = seg(rand, post, gapCandle.c, (dir === 'up' ? 0.06 : -0.06) * 1, 1.1);
    candles.push(...cont);

    const last = candles.length - 1;
    const col = dir === 'up' ? 'bullish' : 'bearish';
    return spec(meta, candles, [
      { kind: 'level', fromIndex: 0, toIndex: last, price: top, label: 'Resistance', color: 'neutral' },
      { kind: 'level', fromIndex: 0, toIndex: last, price: bot, label: 'Support', color: 'neutral' },
      { kind: 'callout', index: Math.floor(rangeN / 2), target: dir === 'up' ? 'low' : 'high', text: 'Range\n(consolidation)', color: 'neutral', preferSides: dir === 'up' ? ['bottom', 'left'] : ['top', 'left'] },
      { kind: 'callout', index: gapIdx, target: dir === 'up' ? 'low' : 'high', text: dir === 'up' ? 'Gap up\nbreaks resistance' : 'Gap down\nbreaks support', color: col, preferSides: dir === 'up' ? ['left', 'top'] : ['left', 'bottom'] },
      { kind: 'trendArrow', fromIndex: gapIdx, toIndex: last, direction: dir, color: col, label: 'Breakout' },
    ]);
  };
}

// ── support & resistance ─────────────────────────────────────────────────────────

function supportResistanceBuild(meta: Meta) {
  return (rand: () => number, n: number): ChartSpec => {
    // Organic bounded walk — no scripted legs. Price tests the levels at
    // irregular depths, consolidates between, and occasionally pokes through.
    const candles = bandWalk(rand, n, 480, 542, 1.8);
    // Pin the lines to the TOUCH ZONE (not the absolute extreme): a high/low
    // percentile, so several candles tag each line and a few break through it —
    // the way a real support/resistance level reads.
    const highs = candles.map((c) => c.h).sort((a, b) => a - b);
    const lows = candles.map((c) => c.l).sort((a, b) => a - b);
    const R = highs[Math.floor(highs.length * 0.9)];
    const S = lows[Math.floor(lows.length * 0.1)];
    const last = candles.length - 1;
    return spec(meta, candles, [
      { kind: 'level', fromIndex: 0, toIndex: last, price: R, label: 'Resistance', color: 'bearish' },
      { kind: 'level', fromIndex: 0, toIndex: last, price: S, label: 'Support', color: 'bullish' },
    ]);
  };
}

// ── multiple support & resistance (stacked levels, role reversal) ─────────────────

function multiSRBuild(meta: Meta) {
  return (rand: () => number, n: number): ChartSpec => {
    // Several stacked horizontal levels. Price steps UP through them (each broken
    // level then acts as support), then pulls back to retest — so every mid level
    // is both support and resistance (role reversal), like a real chart.
    const base = 478;
    const gap = isRealistic() ? 19 + Math.round((rand() - 0.5) * 6) : 20;
    const levels = [0, 1, 2, 3].map((i) => base + i * gap);
    // walk between adjacent levels: up, up, up, then a pullback retest
    const phaseBands = [[0, 1], [1, 2], [2, 3], [1, 2]];
    const weights = phaseBands.map(() => (isRealistic() ? 0.7 + rand() * 0.9 : 1));
    const counts = splitCounts(n, weights, weights.map(() => 3));
    const candles: Candle[] = [];
    phaseBands.forEach(([a, b], i) => {
      candles.push(...bandWalk(rand, counts[i], levels[a], levels[b], 1.6));
    });
    const last = candles.length - 1;
    // Draw the lines across the REALIZED range (percentile hi/lo split into K),
    // so every level sits where price actually traded — each gets touched, the
    // outer two are the support floor / resistance ceiling, the inner ones flip.
    const highs = candles.map((c) => c.h).sort((a, b) => a - b);
    const lows = candles.map((c) => c.l).sort((a, b) => a - b);
    const hi = highs[Math.floor(highs.length * 0.93)];
    const lo = lows[Math.floor(lows.length * 0.07)];
    const K = 4;
    const ann: Annotation[] = Array.from({ length: K }, (_, i) => {
      const price = lo + ((hi - lo) * i) / (K - 1);
      return {
        kind: 'level' as const,
        fromIndex: 0,
        toIndex: last,
        price,
        label: i === 0 ? 'Support' : i === K - 1 ? 'Resistance' : 'S / R',
        color: (i === 0 ? 'bullish' : i === K - 1 ? 'bearish' : 'neutral') as 'bullish' | 'bearish' | 'neutral',
      };
    });
    return spec(meta, candles, ann);
  };
}

// ── realistic market series (for indicator demos / generic charts) ────────────────

function marketBuild(meta: Meta) {
  return (rand: () => number, n: number): ChartSpec => {
    const counts = splitCounts(n, jWeights(rand, [3, 2, 3, 2, 3, 2, 3]));
    // choppy legs: volatility large vs net drift, so RSI swings 30–70, MA weaves,
    // and the Bollinger channel widens and contracts like a real chart.
    const { candles } = chain(rand, 500, [
      { n: counts[0], net: jNet(rand, 0.10), vol: 2.3 },
      { n: counts[1], net: jNet(rand, -0.06), vol: 2.8 },
      { n: counts[2], net: jNet(rand, 0.13), vol: 2.3 },
      { n: counts[3], net: jNet(rand, 0.0), vol: 3.0 },
      { n: counts[4], net: jNet(rand, -0.10), vol: 2.9 },
      { n: counts[5], net: jNet(rand, 0.05), vol: 2.5 },
      { n: counts[6], net: jNet(rand, 0.11), vol: 2.3 },
    ]);
    return spec(meta, candles, []);
  };
}

// ── registry ─────────────────────────────────────────────────────────────────────

export const MACRO: Record<string, MacroPattern> = {
  uptrend: { title: 'UPTREND', accent: 'UPTREND', subtitle: 'Higher highs and higher lows — bulls in control', defaultCount: 26, build: trendBuild({ title: 'UPTREND', accent: 'UPTREND', subtitle: 'Higher highs and higher lows — bulls in control', defaultCount: 26 }, 'up') },
  downtrend: { title: 'DOWNTREND', accent: 'DOWNTREND', subtitle: 'Lower highs and lower lows — bears in control', defaultCount: 26, build: trendBuild({ title: 'DOWNTREND', accent: 'DOWNTREND', subtitle: 'Lower highs and lower lows — bears in control', defaultCount: 26 }, 'down') },
  sideways: { title: 'SIDEWAYS RANGE', accent: 'SIDEWAYS', subtitle: 'Price oscillates between support and resistance — no trend', defaultCount: 30, build: sidewaysBuild({ title: 'SIDEWAYS RANGE', accent: 'SIDEWAYS', subtitle: 'Price oscillates between support and resistance — no trend', defaultCount: 30 }) },

  head_and_shoulders: { title: 'HEAD AND SHOULDERS', accent: 'SHOULDERS', subtitle: 'Two lower shoulders flank a higher head — bearish reversal', defaultCount: 32, build: hAndS({ title: 'HEAD AND SHOULDERS', accent: 'SHOULDERS', subtitle: 'Two lower shoulders flank a higher head — bearish reversal', defaultCount: 32 }, false) },
  inverse_head_and_shoulders: { title: 'INVERSE HEAD & SHOULDERS', accent: 'INVERSE', subtitle: 'Two higher shoulders flank a lower head — bullish reversal', defaultCount: 32, build: hAndS({ title: 'INVERSE HEAD & SHOULDERS', accent: 'INVERSE', subtitle: 'Two higher shoulders flank a lower head — bullish reversal', defaultCount: 32 }, true) },

  double_top: { title: 'DOUBLE TOP', accent: 'DOUBLE', subtitle: 'Two equal highs — sellers defend the same level twice', defaultCount: 26, build: multiTop({ title: 'DOUBLE TOP', accent: 'DOUBLE', subtitle: 'Two equal highs — sellers defend the same level twice', defaultCount: 26 }, 2, false) },
  double_bottom: { title: 'DOUBLE BOTTOM', accent: 'DOUBLE', subtitle: 'Two equal lows — buyers defend the same level twice', defaultCount: 26, build: multiTop({ title: 'DOUBLE BOTTOM', accent: 'DOUBLE', subtitle: 'Two equal lows — buyers defend the same level twice', defaultCount: 26 }, 2, true) },
  triple_top: { title: 'TRIPLE TOP', accent: 'TRIPLE', subtitle: 'Three rejections at one level — strong resistance, bearish', defaultCount: 32, build: multiTop({ title: 'TRIPLE TOP', accent: 'TRIPLE', subtitle: 'Three rejections at one level — strong resistance, bearish', defaultCount: 32 }, 3, false) },
  triple_bottom: { title: 'TRIPLE BOTTOM', accent: 'TRIPLE', subtitle: 'Three defences of one level — strong support, bullish', defaultCount: 32, build: multiTop({ title: 'TRIPLE BOTTOM', accent: 'TRIPLE', subtitle: 'Three defences of one level — strong support, bullish', defaultCount: 32 }, 3, true) },

  cup_and_handle: { title: 'CUP AND HANDLE', accent: 'CUP', subtitle: 'Rounded base + small consolidation — bullish continuation', defaultCount: 30, build: cupAndHandleBuild({ title: 'CUP AND HANDLE', accent: 'CUP', subtitle: 'Rounded base + small consolidation — bullish continuation', defaultCount: 30 }) },

  ascending_triangle: { title: 'ASCENDING TRIANGLE', accent: 'ASCENDING', subtitle: 'Flat resistance, rising lows — bullish continuation', defaultCount: 26, build: triangleBuild({ title: 'ASCENDING TRIANGLE', accent: 'ASCENDING', subtitle: 'Flat resistance, rising lows — bullish continuation', defaultCount: 26 }, 'asc') },
  descending_triangle: { title: 'DESCENDING TRIANGLE', accent: 'DESCENDING', subtitle: 'Flat support, falling highs — bearish continuation', defaultCount: 26, build: triangleBuild({ title: 'DESCENDING TRIANGLE', accent: 'DESCENDING', subtitle: 'Flat support, falling highs — bearish continuation', defaultCount: 26 }, 'desc') },
  symmetrical_triangle: { title: 'SYMMETRICAL TRIANGLE', accent: 'SYMMETRICAL', subtitle: 'Converging highs and lows — coiling before a break', defaultCount: 26, build: triangleBuild({ title: 'SYMMETRICAL TRIANGLE', accent: 'SYMMETRICAL', subtitle: 'Converging highs and lows — coiling before a break', defaultCount: 26 }, 'sym') },

  bull_flag: { title: 'BULL FLAG', accent: 'FLAG', subtitle: 'Sharp pole, tight downward drift, then breakout — bullish', defaultCount: 22, build: flagBuild({ title: 'BULL FLAG', accent: 'FLAG', subtitle: 'Sharp pole, tight downward drift, then breakout — bullish', defaultCount: 22 }, true) },
  bear_flag: { title: 'BEAR FLAG', accent: 'FLAG', subtitle: 'Sharp drop, tight upward drift, then breakdown — bearish', defaultCount: 22, build: flagBuild({ title: 'BEAR FLAG', accent: 'FLAG', subtitle: 'Sharp drop, tight upward drift, then breakdown — bearish', defaultCount: 22 }, false) },

  rising_wedge: { title: 'RISING WEDGE', accent: 'WEDGE', subtitle: 'Converging upward slopes — momentum fades, bearish', defaultCount: 26, build: wedgeBuild({ title: 'RISING WEDGE', accent: 'WEDGE', subtitle: 'Converging upward slopes — momentum fades, bearish', defaultCount: 26 }, true) },
  falling_wedge: { title: 'FALLING WEDGE', accent: 'WEDGE', subtitle: 'Converging downward slopes — selling fades, bullish', defaultCount: 26, build: wedgeBuild({ title: 'FALLING WEDGE', accent: 'WEDGE', subtitle: 'Converging downward slopes — selling fades, bullish', defaultCount: 26 }, false) },

  rounding_bottom: { title: 'ROUNDING BOTTOM', accent: 'ROUNDING', subtitle: 'Slow U-shaped base — gradual shift from sellers to buyers', defaultCount: 34, build: roundingBottomBuild({ title: 'ROUNDING BOTTOM', accent: 'ROUNDING', subtitle: 'Slow U-shaped base — gradual shift from sellers to buyers', defaultCount: 34 }) },

  range_breakout: { title: 'RANGE BREAKOUT', accent: 'BREAKOUT', subtitle: 'Price consolidates, then gaps up clear of resistance — bullish breakout', defaultCount: 26, build: rangeBreakoutBuild({ title: 'RANGE BREAKOUT', accent: 'BREAKOUT', subtitle: 'Price consolidates, then gaps up clear of resistance — bullish breakout', defaultCount: 26 }, 'up') },
  range_breakdown: { title: 'RANGE BREAKDOWN', accent: 'BREAKDOWN', subtitle: 'Price consolidates, then gaps down clear of support — bearish breakdown', defaultCount: 26, build: rangeBreakoutBuild({ title: 'RANGE BREAKDOWN', accent: 'BREAKDOWN', subtitle: 'Price consolidates, then gaps down clear of support — bearish breakdown', defaultCount: 26 }, 'down') },

  market: { title: 'PRICE ACTION', accent: 'PRICE', subtitle: 'A realistic candlestick series — trends, pullbacks and consolidation', defaultCount: 90, build: marketBuild({ title: 'PRICE ACTION', accent: 'PRICE', subtitle: 'A realistic candlestick series — trends, pullbacks and consolidation', defaultCount: 90 }) },

  support_resistance: { title: 'SUPPORT & RESISTANCE', accent: 'RESISTANCE', subtitle: 'Price repeatedly bounces off a support floor and a resistance ceiling', defaultCount: 42, build: supportResistanceBuild({ title: 'SUPPORT & RESISTANCE', accent: 'RESISTANCE', subtitle: 'Price repeatedly bounces off a support floor and a resistance ceiling', defaultCount: 42 }) },

  multi_support_resistance: { title: 'MULTIPLE SUPPORT & RESISTANCE', accent: 'RESISTANCE', subtitle: 'Stacked levels — price steps through them and each broken level flips role', defaultCount: 84, build: multiSRBuild({ title: 'MULTIPLE SUPPORT & RESISTANCE', accent: 'RESISTANCE', subtitle: 'Stacked levels — price steps through them and each broken level flips role', defaultCount: 84 }) },
};
