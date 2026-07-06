/**
 * Micro patterns — the 1-, 2- and 3-candle candlestick formations that make up
 * the bulk of "show me pattern X" requests (doji, hammer, harami, engulfing,
 * stars, soldiers/crows, kickers, tweezers…).
 *
 * Each pattern declares its CORE candles (the formation itself) plus the trend
 * it sits in. The assembler pads context candles around the core so the whole
 * chart is EXACTLY the requested candle count — this is how "bullish harami,
 * 7 candles" yields 7 candles with the 2-candle harami sitting inside a 5-candle
 * context. Geometry/labelling stays the engine's job; we only emit data.
 */

import type { Annotation, Candle, ChartSpec } from '../data/types';
import { allocateContext, type Dir, lastClose, trendRun } from './util';

const BASE = 500; // arbitrary price anchor; only relative shape matters on axis-less charts

/** Compact candle constructor. */
function C(o: number, h: number, l: number, c: number): Candle {
  return { o, h, l, c };
}

export interface MicroSpec {
  id: string;
  title: string;
  accent: string;            // word in the title rendered in the accent colour
  subtitle: string;
  category: 'single' | 'double' | 'triple';
  coreLen: number;
  preDir: Dir;
  postDir: Dir;
  preLabel?: string;
  postLabel?: string;
  /** the formation candles, beginning from `start` (last close of the set-up) */
  core: (rand: () => number, start: number) => Candle[];
  /** formation annotations; `pi` is the index of the first core candle */
  annotate: (pi: number) => Annotation[];
}

function arrowColor(dir: Dir): 'bullish' | 'bearish' | 'neutral' {
  return dir === 'up' ? 'bullish' : dir === 'down' ? 'bearish' : 'neutral';
}

/** Pad a fixed-size core with set-up + resolution context to hit `total` exactly. */
export function assembleMicro(rand: () => number, total: number, m: MicroSpec): ChartSpec {
  const want = Math.max(total || 0, m.coreLen);
  const { pre, post } = allocateContext(want, m.coreLen);

  const preRun = trendRun(rand, pre, BASE, m.preDir);
  const core = m.core(rand, lastClose(preRun, BASE));
  const postRun = trendRun(rand, post, core[core.length - 1].c, m.postDir);

  const candles = [...preRun, ...core, ...postRun];
  const pi = preRun.length;
  const lastI = candles.length - 1;

  const annotations: Annotation[] = [];
  if (preRun.length && m.preDir !== 'flat') {
    annotations.push({
      kind: 'trendArrow', fromIndex: 0, toIndex: pi - 1,
      direction: m.preDir === 'up' ? 'up' : 'down', color: arrowColor(m.preDir),
      label: m.preLabel ?? (m.preDir === 'up' ? 'Uptrend' : 'Downtrend'),
    });
  }
  annotations.push(...m.annotate(pi));
  if (postRun.length && m.postDir !== 'flat') {
    annotations.push({
      kind: 'trendArrow', fromIndex: pi + m.coreLen, toIndex: lastI,
      direction: m.postDir === 'up' ? 'up' : 'down', color: arrowColor(m.postDir),
      label: m.postLabel ?? 'Reversal',
    });
  }

  return {
    title: m.title,
    titleAccentWord: m.accent,
    subtitle: m.subtitle,
    candles,
    annotations,
    static: true,
  };
}

// ── helpers shared by several cores ───────────────────────────────────────────

const zone = (pi: number, len: number, color: 'bullish' | 'bearish' | 'neutral'): Annotation =>
  ({ kind: 'zone', fromIndex: pi, toIndex: pi + len - 1, color });

// ── the catalogue ──────────────────────────────────────────────────────────────

export const MICRO: MicroSpec[] = [
  // ----- single-candle -----
  {
    id: 'doji', title: 'DOJI', accent: 'DOJI', category: 'single', coreLen: 1,
    subtitle: 'Open ≈ close — perfect indecision between buyers and sellers',
    preDir: 'flat', postDir: 'flat',
    core: (_r, p) => [C(p, p + 6, p - 6, p + 0.3)],
    annotate: (pi) => [
      zone(pi, 1, 'neutral'),
      { kind: 'callout', index: pi, target: 'high', text: 'Upper shadow\nbulls tried', color: 'bullish', preferSides: ['top'] },
      { kind: 'callout', index: pi, target: 'low', text: 'Lower shadow\nbears tried', color: 'bearish', preferSides: ['bottom'] },
      { kind: 'callout', index: pi, target: 'body', text: 'Almost no body\n= indecision', color: 'neutral', preferSides: ['right', 'left'] },
    ],
  },
  {
    id: 'dragonfly_doji', title: 'DRAGONFLY DOJI', accent: 'DRAGONFLY', category: 'single', coreLen: 1,
    subtitle: 'Open = close at the top, long lower wick — bullish reversal',
    preDir: 'down', postDir: 'up',
    core: (_r, p) => [C(p, p + 1, p - 13, p + 0.2)],
    annotate: (pi) => [
      zone(pi, 1, 'bullish'),
      { kind: 'callout', index: pi, target: 'low', text: 'Long lower wick\nbuyers reclaim', color: 'bullish', preferSides: ['bottom', 'left'] },
    ],
  },
  {
    id: 'gravestone_doji', title: 'GRAVESTONE DOJI', accent: 'GRAVESTONE', category: 'single', coreLen: 1,
    subtitle: 'Open = close at the bottom, long upper wick — bearish reversal',
    preDir: 'up', postDir: 'down',
    core: (_r, p) => [C(p, p + 13, p - 1, p - 0.2)],
    annotate: (pi) => [
      zone(pi, 1, 'bearish'),
      { kind: 'callout', index: pi, target: 'high', text: 'Long upper wick\nsellers reject highs', color: 'bearish', preferSides: ['top', 'right'] },
    ],
  },
  {
    id: 'long_legged_doji', title: 'LONG-LEGGED DOJI', accent: 'LONG-LEGGED', category: 'single', coreLen: 1,
    subtitle: 'Tiny body, long wicks both ways — violent indecision',
    preDir: 'flat', postDir: 'flat',
    core: (_r, p) => [C(p, p + 11, p - 11, p + 0.4)],
    annotate: (pi) => [
      zone(pi, 1, 'neutral'),
      { kind: 'callout', index: pi, target: 'body', text: 'Wide range,\nflat close', color: 'neutral', preferSides: ['right', 'left'] },
    ],
  },
  {
    id: 'hammer', title: 'HAMMER', accent: 'HAMMER', category: 'single', coreLen: 1,
    subtitle: 'Long lower wick, small body at top — buyers rejected the sell-off',
    preDir: 'down', postDir: 'up',
    core: (_r, p) => [C(p, p + 2, p - 12, p + 1.6)],
    annotate: (pi) => [
      zone(pi, 1, 'bullish'),
      { kind: 'callout', index: pi, target: 'low', text: 'Long lower wick\nbuyers reject lows', color: 'bullish', preferSides: ['bottom', 'left'] },
    ],
  },
  {
    id: 'inverted_hammer', title: 'INVERTED HAMMER', accent: 'INVERTED', category: 'single', coreLen: 1,
    subtitle: 'Long upper wick, small body at bottom, after a fall — bullish reversal',
    preDir: 'down', postDir: 'up',
    core: (_r, p) => [C(p, p + 12, p - 1, p + 1.6)],
    annotate: (pi) => [
      zone(pi, 1, 'bullish'),
      { kind: 'callout', index: pi, target: 'high', text: 'Buyers test higher\nafter a downtrend', color: 'bullish', preferSides: ['top', 'right'] },
    ],
  },
  {
    id: 'hanging_man', title: 'HANGING MAN', accent: 'HANGING', category: 'single', coreLen: 1,
    subtitle: 'Hammer shape after a rally — long lower wick warns of a top',
    preDir: 'up', postDir: 'down',
    core: (_r, p) => [C(p + 1.6, p + 2, p - 12, p)],
    annotate: (pi) => [
      zone(pi, 1, 'bearish'),
      { kind: 'callout', index: pi, target: 'low', text: 'Sell-off intraday\nat the top', color: 'bearish', preferSides: ['bottom', 'left'] },
    ],
  },
  {
    id: 'shooting_star', title: 'SHOOTING STAR', accent: 'SHOOTING', category: 'single', coreLen: 1,
    subtitle: 'Long upper wick, small body at bottom — sellers rejected the rally',
    preDir: 'up', postDir: 'down',
    core: (_r, p) => [C(p, p + 12, p - 2, p - 1.6)],
    annotate: (pi) => [
      zone(pi, 1, 'bearish'),
      { kind: 'callout', index: pi, target: 'high', text: 'Long upper wick\nsellers reject highs', color: 'bearish', preferSides: ['top', 'right'] },
    ],
  },
  {
    id: 'bullish_marubozu', title: 'BULLISH MARUBOZU', accent: 'MARUBOZU', category: 'single', coreLen: 1,
    subtitle: 'Full-body green, no wicks — buyers in control open to close',
    preDir: 'flat', postDir: 'up',
    core: (_r, p) => [C(p, p + 16, p, p + 16)],
    annotate: (pi) => [
      zone(pi, 1, 'bullish'),
      { kind: 'callout', index: pi, target: 'body', text: 'No wicks\n= total conviction', color: 'bullish', preferSides: ['right', 'left'] },
    ],
  },
  {
    id: 'bearish_marubozu', title: 'BEARISH MARUBOZU', accent: 'MARUBOZU', category: 'single', coreLen: 1,
    subtitle: 'Full-body red, no wicks — sellers in control open to close',
    preDir: 'flat', postDir: 'down',
    core: (_r, p) => [C(p, p, p - 16, p - 16)],
    annotate: (pi) => [
      zone(pi, 1, 'bearish'),
      { kind: 'callout', index: pi, target: 'body', text: 'No wicks\n= total conviction', color: 'bearish', preferSides: ['right', 'left'] },
    ],
  },
  {
    id: 'spinning_top', title: 'SPINNING TOP', accent: 'SPINNING', category: 'single', coreLen: 1,
    subtitle: 'Small body, wicks both sides — buyers and sellers cancel out',
    preDir: 'flat', postDir: 'flat',
    core: (_r, p) => [C(p, p + 6, p - 6, p + 1)],
    annotate: (pi) => [
      zone(pi, 1, 'neutral'),
      { kind: 'callout', index: pi, target: 'body', text: 'Small body\n= stalemate', color: 'neutral', preferSides: ['right', 'left'] },
    ],
  },

  // ----- two-candle -----
  {
    id: 'bullish_harami', title: 'BULLISH HARAMI', accent: 'HARAMI', category: 'double', coreLen: 2,
    subtitle: 'Small green candle contained inside a large red body — reversal signal',
    preDir: 'down', postDir: 'up', postLabel: 'Reversal',
    core: (_r, p) => {
      const mO = p + 1, mC = p - 10;
      const bO = mC + 1.5, bC = bO + 3;
      return [C(mO, mO + 2, mC - 2, mC), C(bO, bC + 1, bO - 1, bC)];
    },
    annotate: (pi) => [
      zone(pi, 2, 'bullish'),
      { kind: 'bracket', fromIndex: pi, toIndex: pi + 1, text: 'child inside mother', color: 'bullish' },
    ],
  },
  {
    id: 'bearish_harami', title: 'BEARISH HARAMI', accent: 'HARAMI', category: 'double', coreLen: 2,
    subtitle: 'Small red candle contained inside a large green body — reversal signal',
    preDir: 'up', postDir: 'down', postLabel: 'Reversal',
    core: (_r, p) => {
      const mO = p - 1, mC = p + 10;
      const bO = mC - 1.5, bC = bO - 3;
      return [C(mO, mC + 2, mO - 2, mC), C(bO, bO + 1, bC - 1, bC)];
    },
    annotate: (pi) => [
      zone(pi, 2, 'bearish'),
      { kind: 'bracket', fromIndex: pi, toIndex: pi + 1, text: 'child inside mother', color: 'bearish' },
    ],
  },
  {
    id: 'bullish_harami_cross', title: 'BULLISH HARAMI CROSS', accent: 'CROSS', category: 'double', coreLen: 2,
    subtitle: 'Large red body followed by a doji inside it — stronger reversal',
    preDir: 'down', postDir: 'up', postLabel: 'Reversal',
    core: (_r, p) => {
      const mO = p + 1, mC = p - 10;
      const d = (mO + mC) / 2;
      return [C(mO, mO + 2, mC - 2, mC), C(d, d + 3, d - 3, d + 0.2)];
    },
    annotate: (pi) => [
      zone(pi, 2, 'bullish'),
      { kind: 'callout', index: pi + 1, target: 'body', text: 'Doji inside\nthe body', color: 'bullish', preferSides: ['right', 'top'] },
    ],
  },
  {
    id: 'bearish_harami_cross', title: 'BEARISH HARAMI CROSS', accent: 'CROSS', category: 'double', coreLen: 2,
    subtitle: 'Large green body followed by a doji inside it — stronger reversal',
    preDir: 'up', postDir: 'down', postLabel: 'Reversal',
    core: (_r, p) => {
      const mO = p - 1, mC = p + 10;
      const d = (mO + mC) / 2;
      return [C(mO, mC + 2, mO - 2, mC), C(d, d + 3, d - 3, d - 0.2)];
    },
    annotate: (pi) => [
      zone(pi, 2, 'bearish'),
      { kind: 'callout', index: pi + 1, target: 'body', text: 'Doji inside\nthe body', color: 'bearish', preferSides: ['right', 'bottom'] },
    ],
  },
  {
    id: 'bullish_engulfing', title: 'BULLISH ENGULFING', accent: 'ENGULFING', category: 'double', coreLen: 2,
    subtitle: 'Green body fully swallows the prior red body — strong reversal',
    preDir: 'down', postDir: 'up', postLabel: 'Upswing',
    core: (_r, p) => {
      const c1O = p + 1, c1C = p - 4;
      const c2O = c1C - 1, c2C = c1O + 3;
      return [C(c1O, c1O + 1, c1C - 1, c1C), C(c2O, c2C + 2, c2O - 2, c2C)];
    },
    annotate: (pi) => [
      zone(pi, 2, 'bullish'),
      { kind: 'bracket', fromIndex: pi, toIndex: pi + 1, text: 'Body covers body\n= valid engulfing', color: 'bullish' },
    ],
  },
  {
    id: 'bearish_engulfing', title: 'BEARISH ENGULFING', accent: 'ENGULFING', category: 'double', coreLen: 2,
    subtitle: 'Red body fully swallows the prior green body — strong reversal',
    preDir: 'up', postDir: 'down', postLabel: 'Downswing',
    core: (_r, p) => {
      const c1O = p - 1, c1C = p + 4;
      const c2O = c1C + 1, c2C = c1O - 3;
      return [C(c1O, c1C + 1, c1O - 1, c1C), C(c2O, c2O + 2, c2C - 2, c2C)];
    },
    annotate: (pi) => [
      zone(pi, 2, 'bearish'),
      { kind: 'bracket', fromIndex: pi, toIndex: pi + 1, text: 'Body covers body\n= valid engulfing', color: 'bearish' },
    ],
  },
  {
    id: 'piercing_line', title: 'PIERCING LINE', accent: 'PIERCING', category: 'double', coreLen: 2,
    subtitle: 'Gap-down candle closes back above the midpoint of a long red body — bullish reversal',
    preDir: 'down', postDir: 'up', postLabel: 'Reversal',
    core: (_r, p) => {
      const c1O = p + 1, c1C = p - 16;
      const mid = (c1O + c1C) / 2;
      const c2O = c1C - 4, c2C = mid + 3;
      return [C(c1O, c1O + 2, c1C - 2, c1C), C(c2O, c2C + 2, c2O - 2, c2C)];
    },
    annotate: (pi) => [
      zone(pi, 2, 'bullish'),
      { kind: 'level', fromIndex: pi, toIndex: pi + 1, atIndex: pi, target: 'body', label: '50% of body', color: 'neutral' },
      { kind: 'sideNote', index: pi + 1, text: 'closes above\nmidpoint', color: 'bullish' },
    ],
  },
  {
    id: 'dark_cloud_cover', title: 'DARK CLOUD COVER', accent: 'CLOUD', category: 'double', coreLen: 2,
    subtitle: 'Gap-up candle closes back below the midpoint of a long green body — bearish reversal',
    preDir: 'up', postDir: 'down', postLabel: 'Reversal',
    core: (_r, p) => {
      const c1O = p - 1, c1C = p + 16;
      const mid = (c1O + c1C) / 2;
      const c2O = c1C + 4, c2C = mid - 3;
      return [C(c1O, c1C + 2, c1O - 2, c1C), C(c2O, c2O + 2, c2C - 2, c2C)];
    },
    annotate: (pi) => [
      zone(pi, 2, 'bearish'),
      { kind: 'level', fromIndex: pi, toIndex: pi + 1, atIndex: pi, target: 'body', label: '50% of body', color: 'neutral' },
      { kind: 'sideNote', index: pi + 1, text: 'closes below\nmidpoint', color: 'bearish' },
    ],
  },
  {
    id: 'tweezer_top', title: 'TWEEZER TOP', accent: 'TWEEZER', category: 'double', coreLen: 2,
    subtitle: 'Two candles reject the exact same high — buyers fail twice',
    preDir: 'up', postDir: 'down', postLabel: 'Reversal',
    core: (_r, p) => {
      const top = p + 5;
      return [C(p - 2, top, p - 3, p + 3), C(p + 3, top, p - 4, p - 3)];
    },
    annotate: (pi) => [
      zone(pi, 2, 'bearish'),
      { kind: 'level', fromIndex: pi, toIndex: pi + 1, atIndex: pi, target: 'high', label: 'Matched highs', color: 'bearish' },
    ],
  },
  {
    id: 'tweezer_bottom', title: 'TWEEZER BOTTOM', accent: 'TWEEZER', category: 'double', coreLen: 2,
    subtitle: 'Two candles defend the exact same low — sellers fail twice',
    preDir: 'down', postDir: 'up', postLabel: 'Reversal',
    core: (_r, p) => {
      const bot = p - 5;
      return [C(p + 2, p + 3, bot, p - 3), C(p - 3, p + 4, bot, p + 3)];
    },
    annotate: (pi) => [
      zone(pi, 2, 'bullish'),
      { kind: 'level', fromIndex: pi, toIndex: pi + 1, atIndex: pi, target: 'low', label: 'Matched lows', color: 'bullish' },
    ],
  },
  {
    id: 'bullish_kicker', title: 'BULLISH KICKER', accent: 'KICKER', category: 'double', coreLen: 2,
    subtitle: 'Green candle gaps above the prior red open — violent sentiment flip',
    preDir: 'down', postDir: 'up', postLabel: 'Reversal',
    core: (_r, p) => {
      const c1O = p, c1C = p - 9;
      const c2O = c1O + 3, c2C = c2O + 13;
      return [C(c1O, c1O + 1, c1C - 1, c1C), C(c2O, c2C + 1, c2O - 1, c2C)];
    },
    annotate: (pi) => [
      zone(pi, 2, 'bullish'),
      { kind: 'callout', index: pi + 1, target: 'low', text: 'Opens ABOVE\nprior open (gap)', color: 'bullish', preferSides: ['left', 'bottom'] },
    ],
  },
  {
    id: 'bearish_kicker', title: 'BEARISH KICKER', accent: 'KICKER', category: 'double', coreLen: 2,
    subtitle: 'Red candle gaps below the prior green open — violent sentiment flip',
    preDir: 'up', postDir: 'down', postLabel: 'Reversal',
    core: (_r, p) => {
      const c1O = p, c1C = p + 9;
      const c2O = c1O - 3, c2C = c2O - 13;
      return [C(c1O, c1C + 1, c1O - 1, c1C), C(c2O, c2O + 1, c2C - 1, c2C)];
    },
    annotate: (pi) => [
      zone(pi, 2, 'bearish'),
      { kind: 'callout', index: pi + 1, target: 'high', text: 'Opens BELOW\nprior open (gap)', color: 'bearish', preferSides: ['left', 'top'] },
    ],
  },

  // ----- three-candle -----
  {
    id: 'morning_star', title: 'MORNING STAR', accent: 'MORNING', category: 'triple', coreLen: 3,
    subtitle: '3-candle reversal — long red, small star, strong green close back up',
    preDir: 'down', postDir: 'up', postLabel: 'Reversal',
    core: (_r, p) => {
      const c1 = C(p + 1, p + 2, p - 10, p - 8);
      const c2 = C(c1.c - 1, c1.c + 3, c1.c - 2, c1.c + 1.5);
      const c3 = C(c2.c, p + 1, c2.c - 1, p - 1);
      return [c1, c2, c3];
    },
    annotate: (pi) => [
      zone(pi, 3, 'bullish'),
      { kind: 'callout', index: pi + 1, target: 'low', text: 'Star\n(indecision)', color: 'neutral', preferSides: ['bottom'] },
    ],
  },
  {
    id: 'evening_star', title: 'EVENING STAR', accent: 'EVENING', category: 'triple', coreLen: 3,
    subtitle: '3-candle reversal — long green, small star, strong red close back down',
    preDir: 'up', postDir: 'down', postLabel: 'Reversal',
    core: (_r, p) => {
      const c1 = C(p - 1, p + 10, p - 2, p + 8);
      const c2 = C(c1.c + 1, c1.c + 3, c1.c - 2, c1.c - 1.5);
      const c3 = C(c2.c, c2.c + 1, p - 1, p + 1);
      return [c1, c2, c3];
    },
    annotate: (pi) => [
      zone(pi, 3, 'bearish'),
      { kind: 'callout', index: pi + 1, target: 'high', text: 'Star\n(indecision)', color: 'neutral', preferSides: ['top'] },
    ],
  },
  {
    id: 'morning_doji_star', title: 'MORNING DOJI STAR', accent: 'DOJI', category: 'triple', coreLen: 3,
    subtitle: 'Morning star whose middle candle is a doji — sharper bottom',
    preDir: 'down', postDir: 'up', postLabel: 'Reversal',
    core: (_r, p) => {
      const c1 = C(p + 1, p + 2, p - 10, p - 8);
      const d = c1.c - 1;
      const c2 = C(d, d + 2.5, d - 2.5, d + 0.2);
      const c3 = C(c2.c, p + 1, c2.c - 1, p - 1);
      return [c1, c2, c3];
    },
    annotate: (pi) => [
      zone(pi, 3, 'bullish'),
      { kind: 'callout', index: pi + 1, target: 'low', text: 'Doji star\n= exhaustion', color: 'neutral', preferSides: ['bottom'] },
    ],
  },
  {
    id: 'evening_doji_star', title: 'EVENING DOJI STAR', accent: 'DOJI', category: 'triple', coreLen: 3,
    subtitle: 'Evening star whose middle candle is a doji — sharper top',
    preDir: 'up', postDir: 'down', postLabel: 'Reversal',
    core: (_r, p) => {
      const c1 = C(p - 1, p + 10, p - 2, p + 8);
      const d = c1.c + 1;
      const c2 = C(d, d + 2.5, d - 2.5, d - 0.2);
      const c3 = C(c2.c, c2.c + 1, p - 1, p + 1);
      return [c1, c2, c3];
    },
    annotate: (pi) => [
      zone(pi, 3, 'bearish'),
      { kind: 'callout', index: pi + 1, target: 'high', text: 'Doji star\n= exhaustion', color: 'neutral', preferSides: ['top'] },
    ],
  },
  {
    id: 'three_white_soldiers', title: 'THREE WHITE SOLDIERS', accent: 'SOLDIERS', category: 'triple', coreLen: 3,
    subtitle: 'Three strong green candles, each higher — decisive bullish reversal',
    preDir: 'down', postDir: 'up', postLabel: 'Uptrend',
    core: (_r, p) => {
      const a = C(p, p + 7, p - 1, p + 6);
      const b = C(a.c - 1, a.c + 8, a.c - 2, a.c + 6.5);
      const c = C(b.c - 1, b.c + 8, b.c - 2, b.c + 6.5);
      return [a, b, c];
    },
    annotate: (pi) => [
      zone(pi, 3, 'bullish'),
      { kind: 'callout', index: pi + 1, target: 'body', text: 'Each opens inside,\ncloses higher', color: 'bullish', preferSides: ['left', 'top'] },
    ],
  },
  {
    id: 'three_black_crows', title: 'THREE BLACK CROWS', accent: 'CROWS', category: 'triple', coreLen: 3,
    subtitle: 'Three strong red candles, each lower — decisive bearish reversal',
    preDir: 'up', postDir: 'down', postLabel: 'Downtrend',
    core: (_r, p) => {
      const a = C(p, p + 1, p - 7, p - 6);
      const b = C(a.c + 1, a.c + 2, a.c - 8, a.c - 6.5);
      const c = C(b.c + 1, b.c + 2, b.c - 8, b.c - 6.5);
      return [a, b, c];
    },
    annotate: (pi) => [
      zone(pi, 3, 'bearish'),
      { kind: 'callout', index: pi + 1, target: 'body', text: 'Each opens inside,\ncloses lower', color: 'bearish', preferSides: ['left', 'bottom'] },
    ],
  },
  {
    id: 'three_inside_up', title: 'THREE INSIDE UP', accent: 'INSIDE', category: 'triple', coreLen: 3,
    subtitle: 'Bullish harami confirmed by a third green candle closing above the mother',
    preDir: 'down', postDir: 'up', postLabel: 'Reversal',
    core: (_r, p) => {
      const mO = p + 1, mC = p - 10;
      const bO = mC + 1.5, bC = bO + 3;
      const c3 = C(bC, mO + 2, bC - 1, mO + 1);
      return [C(mO, mO + 2, mC - 2, mC), C(bO, bC + 1, bO - 1, bC), c3];
    },
    annotate: (pi) => [
      zone(pi, 3, 'bullish'),
      { kind: 'bracket', fromIndex: pi, toIndex: pi + 1, text: 'harami', color: 'bullish' },
      { kind: 'sideNote', index: pi + 2, text: 'confirmation\ncandle', color: 'bullish' },
    ],
  },
  {
    id: 'three_inside_down', title: 'THREE INSIDE DOWN', accent: 'INSIDE', category: 'triple', coreLen: 3,
    subtitle: 'Bearish harami confirmed by a third red candle closing below the mother',
    preDir: 'up', postDir: 'down', postLabel: 'Reversal',
    core: (_r, p) => {
      const mO = p - 1, mC = p + 10;
      const bO = mC - 1.5, bC = bO - 3;
      const c3 = C(bC, bC + 1, mO - 2, mO - 1);
      return [C(mO, mC + 2, mO - 2, mC), C(bO, bO + 1, bC - 1, bC), c3];
    },
    annotate: (pi) => [
      zone(pi, 3, 'bearish'),
      { kind: 'bracket', fromIndex: pi, toIndex: pi + 1, text: 'harami', color: 'bearish' },
      { kind: 'sideNote', index: pi + 2, text: 'confirmation\ncandle', color: 'bearish' },
    ],
  },
  {
    id: 'three_outside_up', title: 'THREE OUTSIDE UP', accent: 'OUTSIDE', category: 'triple', coreLen: 3,
    subtitle: 'Bullish engulfing confirmed by a third green candle pushing higher',
    preDir: 'down', postDir: 'up', postLabel: 'Reversal',
    core: (_r, p) => {
      const c1O = p + 1, c1C = p - 4;
      const c2O = c1C - 1, c2C = c1O + 3;
      const c3 = C(c2C, c2C + 7, c2C - 1, c2C + 6);
      return [C(c1O, c1O + 1, c1C - 1, c1C), C(c2O, c2C + 2, c2O - 2, c2C), c3];
    },
    annotate: (pi) => [
      zone(pi, 3, 'bullish'),
      { kind: 'bracket', fromIndex: pi, toIndex: pi + 1, text: 'engulfing', color: 'bullish' },
      { kind: 'sideNote', index: pi + 2, text: 'confirmation\ncandle', color: 'bullish' },
    ],
  },
  {
    id: 'three_outside_down', title: 'THREE OUTSIDE DOWN', accent: 'OUTSIDE', category: 'triple', coreLen: 3,
    subtitle: 'Bearish engulfing confirmed by a third red candle pushing lower',
    preDir: 'up', postDir: 'down', postLabel: 'Reversal',
    core: (_r, p) => {
      const c1O = p - 1, c1C = p + 4;
      const c2O = c1C + 1, c2C = c1O - 3;
      const c3 = C(c2C, c2C + 1, c2C - 7, c2C - 6);
      return [C(c1O, c1C + 1, c1O - 1, c1C), C(c2O, c2O + 2, c2C - 2, c2C), c3];
    },
    annotate: (pi) => [
      zone(pi, 3, 'bearish'),
      { kind: 'bracket', fromIndex: pi, toIndex: pi + 1, text: 'engulfing', color: 'bearish' },
      { kind: 'sideNote', index: pi + 2, text: 'confirmation\ncandle', color: 'bearish' },
    ],
  },
  {
    id: 'abandoned_baby_bullish', title: 'ABANDONED BABY', accent: 'ABANDONED', category: 'triple', coreLen: 3,
    subtitle: 'Bullish: a gapped-away doji bottom isolated on both sides — rare, strong reversal',
    preDir: 'down', postDir: 'up', postLabel: 'Reversal',
    core: (_r, p) => {
      const c1 = C(p + 1, p + 2, p - 9, p - 7);
      const d = c1.l - 5;
      const c2 = C(d, d + 2, d - 2, d + 0.2);
      const c3O = c1.c + 1;
      const c3 = C(c3O, c3O + 9, c3O - 1, c3O + 8);
      return [c1, c2, c3];
    },
    annotate: (pi) => [
      zone(pi, 3, 'bullish'),
      { kind: 'callout', index: pi + 1, target: 'low', text: 'Doji gaps away\non both sides', color: 'neutral', preferSides: ['bottom'] },
    ],
  },
  {
    id: 'abandoned_baby_bearish', title: 'ABANDONED BABY', accent: 'ABANDONED', category: 'triple', coreLen: 3,
    subtitle: 'Bearish: a gapped-away doji top isolated on both sides — rare, strong reversal',
    preDir: 'up', postDir: 'down', postLabel: 'Reversal',
    core: (_r, p) => {
      const c1 = C(p - 1, p + 9, p - 2, p + 7);
      const d = c1.h + 5;
      const c2 = C(d, d + 2, d - 2, d - 0.2);
      const c3O = c1.c - 1;
      const c3 = C(c3O, c3O + 1, c3O - 9, c3O - 8);
      return [c1, c2, c3];
    },
    annotate: (pi) => [
      zone(pi, 3, 'bearish'),
      { kind: 'callout', index: pi + 1, target: 'high', text: 'Doji gaps away\non both sides', color: 'neutral', preferSides: ['top'] },
    ],
  },
];
