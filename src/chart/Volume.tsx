/**
 * Volume sub-panel. Bars share the candle x-positions (same `sx` from the price
 * scales) but use their own height scale within `volPlot`. Coloured by candle
 * direction, muted so they read as secondary to the price action.
 */

import React from 'react';
import { COLORS } from '../brand/tokens';
import type { Candle } from '../data/types';
import type { Plot, Scales } from './scales';

interface Props {
  candles: Candle[];
  scales: Scales;
  volPlot: Plot;
  progress?: number;
}

export const Volume: React.FC<Props> = ({ candles, scales, volPlot, progress = 1 }) => {
  const [wStart, wEnd] = scales.window;
  const lo = Math.max(0, Math.floor(wStart) - 1);
  const hi = Math.min(candles.length - 1, Math.ceil(wEnd) + 1);

  // max volume in the visible window sets the bar-height scale
  let maxV = 0;
  for (let i = Math.max(0, Math.floor(wStart)); i <= Math.min(candles.length - 1, Math.ceil(wEnd)); i++) {
    const v = candles[i].volume ?? 0;
    if (v > maxV) maxV = v;
  }
  if (maxV <= 0) return null;

  const visibleCount = hi - lo + 1;

  return (
    <g>
      {Array.from({ length: visibleCount }, (_, k) => {
        const i = lo + k;
        const c = candles[i];
        const v = c?.volume;
        if (v == null) return null;

        const t = visibleCount > 1 ? k / (visibleCount - 1) : 0;
        const appear = Math.max(0, Math.min(1, (progress - t * 0.6) / 0.4));
        if (appear <= 0) return null;

        const bull = c.c >= c.o;
        const color = bull ? COLORS.bullish : COLORS.bearish;
        const cx = scales.sx(i);
        const w = scales.halfW * 2 * 0.9;
        const h = (v / maxV) * volPlot.h * appear;
        const y = volPlot.y + volPlot.h - h;

        return (
          <rect
            key={i}
            x={cx - w / 2}
            y={y}
            width={w}
            height={Math.max(1, h)}
            fill={color}
            opacity={0.5 * appear}
            rx={1}
          />
        );
      })}
    </g>
  );
};
