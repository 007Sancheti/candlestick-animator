/**
 * Brand chrome: title (one accent word), wordmark watermark, dot-grid.
 * Pure presentation; reads the active MODE preset.
 *
 * Placeholder wordmark — set your own brand name + tagline here.
 */

import React from 'react';
import { AbsoluteFill } from 'remotion';
import { COLORS, FONT, MODE, type ModeName } from './tokens';

const BRAND = { name: 'candlecast', dot: '●', tagline: 'chart animations' };

export const DotGrid: React.FC<{ show: boolean }> = ({ show }) =>
  show ? (
    <AbsoluteFill
      style={{
        backgroundImage: `radial-gradient(circle, rgba(99,102,241,0.22) 1px, transparent 1px)`,
        backgroundSize: '28px 28px',
        pointerEvents: 'none',
      }}
    />
  ) : null;

export const Watermark: React.FC<{ mode: ModeName }> = ({ mode }) => {
  const m = MODE[mode];
  return (
    <div style={{ position: 'absolute', top: 28, right: 40, textAlign: 'right' }}>
      <div style={{ fontFamily: FONT.family, fontWeight: 700, fontSize: 22, color: m.watermark, letterSpacing: '-0.02em' }}>
        {BRAND.name.slice(0, BRAND.name.length / 2 | 0)}
        <span style={{ color: COLORS.green }}>{BRAND.dot}</span>
        {BRAND.name.slice(BRAND.name.length / 2 | 0)}
      </div>
      <div style={{ fontFamily: FONT.family, fontWeight: 400, fontSize: 11, color: 'rgba(150,150,170,0.7)' }}>
        {BRAND.tagline}
      </div>
    </div>
  );
};

export const Title: React.FC<{ title: string; accentWord?: string; subtitle?: string; mode: ModeName; opacity?: number }> = ({
  title,
  accentWord,
  subtitle,
  mode,
  opacity = 1,
}) => {
  const m = MODE[mode];
  const parts = accentWord
    ? title.split(new RegExp(`(${accentWord})`, 'i'))
    : [title];
  return (
    <div style={{ position: 'absolute', top: 32, left: 48, opacity }}>
      <div
        style={{
          fontFamily: FONT.family,
          fontWeight: 800,
          fontSize: 42,
          letterSpacing: '-0.025em',
          textTransform: 'uppercase',
          color: m.title,
          lineHeight: 1,
        }}
      >
        {parts.map((p, i) =>
          accentWord && p.toLowerCase() === accentWord.toLowerCase() ? (
            <span key={i} style={{ color: m.titleAccent }}>
              {p}
            </span>
          ) : (
            <span key={i}>{p}</span>
          ),
        )}
      </div>
      {subtitle && (
        <div style={{ fontFamily: FONT.family, fontWeight: 400, fontSize: 14, marginTop: 8, color: m.subtitle }}>
          {subtitle}
        </div>
      )}
    </div>
  );
};
