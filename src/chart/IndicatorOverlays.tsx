/**
 * Price-overlay indicators — Bollinger Bands (drawn behind the candles) and
 * moving-average lines (drawn in front), plus a TradingView-style legend in the
 * top-left of the plot. All geometry comes from the scales; colours come from
 * the brand palette only.
 */

import React from 'react';
import { COLORS, FONT } from '../brand/tokens';
import type { Candle } from '../data/types';
import type { Bands, Series } from './indicators';
import type { Scales } from './scales';

/** brand colours assigned to MA periods in order (distinct, on-brand) */
const MA_COLORS = [COLORS.atomicTangerine, COLORS.smartPurple, COLORS.mountainMeadow, COLORS.goldenTainoi];
export const BB_COLOR = COLORS.lightSlateBlue;

/** Build an SVG points string for a value series, skipping the null lookback. */
function points(series: Series, scales: Scales): string {
  const pts: string[] = [];
  series.forEach((v, i) => {
    if (v == null) return;
    pts.push(`${scales.sx(i).toFixed(1)},${scales.sy(v).toFixed(1)}`);
  });
  return pts.join(' ');
}

/** Bollinger Bands: shaded channel + upper/lower/mid lines. Render BEHIND candles. */
export const BollingerOverlay: React.FC<{ bands: Bands; scales: Scales }> = ({ bands, scales }) => {
  // closed band area: upper L→R, then lower R→L
  const up: string[] = [];
  const lo: string[] = [];
  bands.upper.forEach((v, i) => { if (v != null) up.push(`${scales.sx(i).toFixed(1)},${scales.sy(v).toFixed(1)}`); });
  for (let i = bands.lower.length - 1; i >= 0; i--) {
    const v = bands.lower[i];
    if (v != null) lo.push(`${scales.sx(i).toFixed(1)},${scales.sy(v).toFixed(1)}`);
  }
  const area = `${up.join(' ')} ${lo.join(' ')}`;
  return (
    <g>
      {up.length > 1 && <polygon points={area} fill={BB_COLOR} opacity={0.1} />}
      <polyline points={points(bands.upper, scales)} fill="none" stroke={BB_COLOR} strokeWidth={2} opacity={0.9} />
      <polyline points={points(bands.lower, scales)} fill="none" stroke={BB_COLOR} strokeWidth={2} opacity={0.9} />
      <polyline points={points(bands.mid, scales)} fill="none" stroke={BB_COLOR} strokeWidth={1.5} strokeDasharray="6 4" opacity={0.8} />
    </g>
  );
};

/** Moving-average lines. Render IN FRONT of candles. */
export const MAOverlay: React.FC<{ mas: { period: number; series: Series }[]; scales: Scales }> = ({ mas, scales }) => (
  <g>
    {mas.map((ma, i) => (
      <polyline key={ma.period} points={points(ma.series, scales)} fill="none" stroke={MA_COLORS[i % MA_COLORS.length]} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
    ))}
  </g>
);

interface LegendItem { text: string; color: string }

/** Top-left indicator legend, like TradingView's overlay labels. */
export const IndicatorLegend: React.FC<{ items: LegendItem[]; x: number; y: number }> = ({ items, x, y }) => (
  <g>
    {items.map((it, i) => (
      <text
        key={i}
        x={x}
        y={y + i * 26}
        fill={it.color}
        fontFamily={FONT.family}
        fontWeight={FONT.weight.bold}
        fontSize={19}
        textAnchor="start"
      >
        {it.text}
      </text>
    ))}
  </g>
);

export function maColor(i: number): string {
  return MA_COLORS[i % MA_COLORS.length];
}

export type { Candle };
