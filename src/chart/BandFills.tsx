/**
 * Phase-band fills. Rendered BEHIND candles/volume so the shading sits under the
 * price action. Each band spans the full chart height (price + volume) so the
 * regime reads as one vertical zone. Band LABELS are drawn on top, in
 * Annotations.tsx, so they stay readable over the candles.
 */

import React from 'react';
import { ZONE_FILLS, GEO } from '../brand/tokens';
import type { Annotation, Candle } from '../data/types';
import { candleBox, type Plot, type Scales } from './scales';

interface Props {
  annotations: Annotation[];
  candles: Candle[];
  scales: Scales;
  /** full chart plot (price + volume), so a band spans both */
  fullPlot: Plot;
  opacities?: number[];
}

export const BandFills: React.FC<Props> = ({ annotations, candles, scales, fullPlot, opacities }) => {
  // Precompute each band's raw extent, then clamp shared edges to the midpoint
  // between adjacent bands so contiguous phases meet cleanly instead of bleeding.
  const bands = annotations
    .map((a, ai) => ({ a, ai }))
    .filter((e): e is { a: Extract<Annotation, { kind: 'phaseBand' }>; ai: number } => e.a.kind === 'phaseBand');

  return (
    <g>
      {bands.map(({ a, ai }, bi) => {
        const op = opacities?.[ai] ?? 1;
        if (op <= 0) return null;

        const bFrom = candleBox(candles[a.fromIndex], a.fromIndex, scales);
        const bTo = candleBox(candles[a.toIndex], a.toIndex, scales);
        let x1 = bFrom.cx - scales.halfW - GEO.zonePad;
        let x2 = bTo.cx + scales.halfW + GEO.zonePad;

        // share the boundary with the previous/next band at the candle midpoint
        const prev = bands[bi - 1]?.a;
        const next = bands[bi + 1]?.a;
        if (prev && prev.toIndex === a.fromIndex - 1) {
          x1 = (scales.sx(prev.toIndex) + scales.sx(a.fromIndex)) / 2;
        }
        if (next && next.fromIndex === a.toIndex + 1) {
          x2 = (scales.sx(a.toIndex) + scales.sx(next.fromIndex)) / 2;
        }
        x1 = Math.max(fullPlot.x, x1);
        x2 = Math.min(fullPlot.x + fullPlot.w, x2);

        return (
          <rect
            key={`band${ai}`}
            x={x1}
            y={fullPlot.y}
            width={x2 - x1}
            height={fullPlot.h}
            fill={ZONE_FILLS[a.fill]}
            opacity={op}
          />
        );
      })}
    </g>
  );
};
