/**
 * Grid + price scale — a TradingView-style backdrop: faint horizontal/vertical
 * gridlines and a right-hand price axis. Pure SVG derived from the scales, drawn
 * BEHIND the candles. Opt-in via `spec.showGrid` / `spec.priceAxis`.
 */

import React from 'react';
import { FONT } from '../brand/tokens';
import type { Scales, YDomain } from './scales';

/** "Nice" round tick values spanning [min,max]. */
function niceTicks(min: number, max: number, count = 6): number[] {
  const range = max - min || 1;
  const raw = range / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const start = Math.ceil(min / step) * step;
  const out: number[] = [];
  for (let v = start; v <= max + step * 0.001; v += step) out.push(v);
  return out;
}

function fmt(v: number, step: number): string {
  if (step >= 10) return Math.round(v).toString();
  if (step >= 1) return v.toFixed(0);
  return v.toFixed(1);
}

interface Props {
  scales: Scales;
  yDomain: YDomain;
  gridColor: string;
  axisColor: string;
  textColor: string;
  candleCount: number;
  priceAxis: boolean;
}

export const GridAxis: React.FC<Props> = ({ scales, yDomain, gridColor, axisColor, textColor, candleCount, priceAxis }) => {
  const { plot } = scales;
  const ticks = niceTicks(yDomain.min, yDomain.max);
  const step = ticks.length > 1 ? ticks[1] - ticks[0] : 1;

  // vertical gridlines every ~Nth candle
  const vStep = Math.max(1, Math.round(candleCount / 8));
  const verticals: number[] = [];
  for (let i = 0; i < candleCount; i += vStep) verticals.push(i);

  return (
    <g>
      {/* horizontal gridlines */}
      {ticks.map((t, i) => {
        const y = scales.sy(t);
        if (y < plot.y - 1 || y > plot.y + plot.h + 1) return null;
        return <line key={`h${i}`} x1={plot.x} y1={y} x2={plot.x + plot.w} y2={y} stroke={gridColor} strokeWidth={1} />;
      })}

      {/* vertical gridlines */}
      {verticals.map((idx, i) => {
        const x = scales.sx(idx);
        return <line key={`v${i}`} x1={x} y1={plot.y} x2={x} y2={plot.y + plot.h} stroke={gridColor} strokeWidth={1} />;
      })}

      {priceAxis && (
        <>
          {/* axis rule */}
          <line x1={plot.x + plot.w} y1={plot.y} x2={plot.x + plot.w} y2={plot.y + plot.h} stroke={axisColor} strokeWidth={1.5} />
          {/* price labels on the right */}
          {ticks.map((t, i) => {
            const y = scales.sy(t);
            if (y < plot.y - 1 || y > plot.y + plot.h + 1) return null;
            return (
              <g key={`p${i}`}>
                <line x1={plot.x + plot.w} y1={y} x2={plot.x + plot.w + 6} y2={y} stroke={axisColor} strokeWidth={1.5} />
                <text
                  x={plot.x + plot.w + 11}
                  y={y + 6}
                  fill={textColor}
                  fontFamily={FONT.family}
                  fontWeight={FONT.weight.semibold}
                  fontSize={18}
                  textAnchor="start"
                >
                  {fmt(t, step)}
                </text>
              </g>
            );
          })}
        </>
      )}
    </g>
  );
};
