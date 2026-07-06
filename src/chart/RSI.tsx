/**
 * RSI sub-panel — a momentum oscillator in its own pane below the price area,
 * exactly like TradingView: a 0–100 axis, dashed 70 / 30 guide lines, a faint
 * overbought/oversold tint, the RSI line, and a right-edge scale.
 *
 * Shares the price x-scale (so bars line up) but owns its own y-scale (0..100).
 */

import React from 'react';
import { COLORS, FONT } from '../brand/tokens';
import type { Series } from './indicators';
import type { Plot, Scales } from './scales';

const RSI_COLOR = COLORS.smartPurple;

interface Props {
  rsi: Series;
  scales: Scales;       // for the shared x-scale
  plot: Plot;           // the RSI panel rectangle
  period: number;
  gridColor: string;
  axisColor: string;
  textColor: string;
}

export const RSI: React.FC<Props> = ({ rsi, scales, plot, period, gridColor, axisColor, textColor }) => {
  const sy = (v: number) => plot.y + plot.h * (1 - v / 100);
  const y70 = sy(70);
  const y30 = sy(30);

  const pts: string[] = [];
  rsi.forEach((v, i) => { if (v != null) pts.push(`${scales.sx(i).toFixed(1)},${sy(v).toFixed(1)}`); });

  const labels = [70, 50, 30];

  return (
    <g>
      {/* panel frame */}
      <rect x={plot.x} y={plot.y} width={plot.w} height={plot.h} fill="none" stroke={gridColor} strokeWidth={1} />
      {/* overbought / oversold tint */}
      <rect x={plot.x} y={plot.y} width={plot.w} height={y70 - plot.y} fill={COLORS.amaranth} opacity={0.05} />
      <rect x={plot.x} y={y30} width={plot.w} height={plot.y + plot.h - y30} fill={COLORS.moneyGreen} opacity={0.05} />
      {/* guide lines */}
      <line x1={plot.x} y1={y70} x2={plot.x + plot.w} y2={y70} stroke={COLORS.amaranth} strokeWidth={1} strokeDasharray="6 4" opacity={0.7} />
      <line x1={plot.x} y1={y30} x2={plot.x + plot.w} y2={y30} stroke={COLORS.moneyGreen} strokeWidth={1} strokeDasharray="6 4" opacity={0.7} />
      {/* RSI line */}
      <polyline points={pts.join(' ')} fill="none" stroke={RSI_COLOR} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      {/* right-edge scale */}
      {labels.map((v) => (
        <text key={v} x={plot.x + plot.w + 8} y={sy(v) + 5} fill={textColor} fontFamily={FONT.family} fontWeight={FONT.weight.semibold} fontSize={15} textAnchor="start">
          {v}
        </text>
      ))}
      {/* legend */}
      <text x={plot.x + 6} y={plot.y + 20} fill={RSI_COLOR} fontFamily={FONT.family} fontWeight={FONT.weight.bold} fontSize={17} textAnchor="start">
        {`RSI ${period}`}
      </text>
    </g>
  );
};
