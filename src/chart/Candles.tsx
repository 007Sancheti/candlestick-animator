/**
 * Candle series — pure SVG rects + wicks, positioned entirely by the scales.
 * No manual pixel placement; candle width and spacing come from the slot math.
 */

import React from 'react';
import { COLORS, GEO } from '../brand/tokens';
import type { Candle } from '../data/types';
import { candleBox, type Scales } from './scales';

interface Props {
  candles: Candle[];
  scales: Scales;
  /** 0..1 entrance progress for a left-to-right draw-on; 1 = fully shown */
  progress?: number;
}

export const Candles: React.FC<Props> = ({ candles, scales, progress = 1 }) => {
  const [wStart, wEnd] = scales.window;
  const lo = Math.max(0, Math.floor(wStart) - 1);
  const hi = Math.min(candles.length - 1, Math.ceil(wEnd) + 1);
  const visibleCount = hi - lo + 1;

  return (
    <g>
      {Array.from({ length: visibleCount }, (_, k) => {
        const i = lo + k;
        const c = candles[i];
        if (!c) return null;

        // left-to-right reveal: each candle fades in over a small window
        const t = visibleCount > 1 ? k / (visibleCount - 1) : 0;
        const appear = Math.max(0, Math.min(1, (progress - t * 0.6) / 0.4));
        if (appear <= 0) return null;

        const bull = c.c >= c.o;
        const color = bull ? COLORS.bullish : COLORS.bearish;
        const box = candleBox(c, i, scales);
        const bodyTop = scales.sy(Math.max(c.o, c.c));
        const bodyBot = scales.sy(Math.min(c.o, c.c));
        const bodyH = Math.max(2, bodyBot - bodyTop);

        return (
          <g key={i} opacity={appear}>
            {/* wick */}
            <line
              x1={box.cx}
              y1={box.topY}
              x2={box.cx}
              y2={box.botY}
              stroke={color}
              strokeWidth={2}
            />
            {/* body */}
            <rect
              x={box.cx - scales.halfW}
              y={bodyTop}
              width={scales.halfW * 2}
              height={bodyH}
              fill={color}
              rx={2}
            />
          </g>
        );
      })}
    </g>
  );
};
