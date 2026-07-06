/**
 * Annotation layer. Consumes the typed Annotation specs, derives geometry from
 * the scales, and routes ALL text through the layout engine so labels never
 * overlap each other or the candles.
 *
 * Geometry rules (no-penetration, zone isolation, etc.) are implemented here as
 * pure functions of the scales — the spec only ever names candle indices.
 */

import React from 'react';
import { COLORS, FONT, GEO, ZONE_INK } from '../../brand/tokens';
import type { Annotation, Candle, TrendColor } from '../../data/types';
import { candleBox, type Scales } from '../scales';
import { layoutLabels, type Box, type LabelRequest, type PlacedLabel } from './layout';

function trendColor(t?: TrendColor): string {
  if (t === 'bullish') return COLORS.moneyGreen;
  if (t === 'bearish') return COLORS.amaranth;
  return COLORS.smartPurple;
}

/** SVG arrowhead points for a line ending at (x2,y2) coming from (x1,y1). */
function arrowHead(x1: number, y1: number, x2: number, y2: number, h = 16) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const lp = [x2 - h * (ux - uy * 0.45), y2 - h * (uy + ux * 0.45)];
  const rp = [x2 - h * (ux + uy * 0.45), y2 - h * (uy - ux * 0.45)];
  return `${x2},${y2} ${lp[0]},${lp[1]} ${rp[0]},${rp[1]}`;
}

interface Props {
  annotations: Annotation[];
  candles: Candle[];
  scales: Scales;
  /** opacity per annotation (phase gating); defaults to 1 */
  opacities?: number[];
}

export const Annotations: React.FC<Props> = ({ annotations, candles, scales, opacities }) => {
  // --- 1. obstacles: every visible candle's bounding box ---
  const [wStart, wEnd] = scales.window;
  const lo = Math.max(0, Math.floor(wStart));
  const hi = Math.min(candles.length - 1, Math.ceil(wEnd));
  const obstacles: Box[] = [];
  for (let i = lo; i <= hi; i++) {
    const b = candleBox(candles[i], i, scales);
    obstacles.push({ x: b.x, y: b.topY, w: b.w, h: b.botY - b.topY });
  }

  // --- 2. build SVG shapes + collect label requests ---
  const shapes: React.ReactNode[] = [];
  const labelReqs: LabelRequest[] = [];
  const reqOwner: number[] = []; // label request index -> annotation index

  annotations.forEach((a, ai) => {
    const op = opacities?.[ai] ?? 1;
    if (op <= 0) return;
    const col = trendColor(a.kind === 'callout' || a.kind === 'sideNote' || a.kind === 'bracket' || a.kind === 'trendArrow' || a.kind === 'zone' || a.kind === 'level' ? a.color : undefined);

    if (a.kind === 'trendArrow') {
      // float OUTSIDE all candles in range (no-penetration rule)
      let extreme: number;
      if (a.direction === 'down') {
        extreme = Math.min(...range(a.fromIndex, a.toIndex).map((i) => scales.sy(candles[i].h))) - GEO.arrowClearance;
      } else {
        extreme = Math.max(...range(a.fromIndex, a.toIndex).map((i) => scales.sy(candles[i].l))) + GEO.arrowClearance;
      }
      const x1 = scales.sx(a.fromIndex);
      const x2 = scales.sx(a.toIndex);
      const y1 = a.direction === 'down'
        ? scales.sy(candles[a.fromIndex].h) - GEO.arrowClearance
        : scales.sy(candles[a.fromIndex].l) + GEO.arrowClearance;
      const y2 = a.direction === 'down'
        ? scales.sy(candles[a.toIndex].h) - GEO.arrowClearance
        : scales.sy(candles[a.toIndex].l) + GEO.arrowClearance;
      // pull both endpoints past the worst extreme so the shaft never clips a wick
      const sy1 = a.direction === 'down' ? Math.min(y1, extreme) : Math.max(y1, extreme);
      const sy2 = a.direction === 'down' ? Math.min(y2, extreme) : Math.max(y2, extreme);

      shapes.push(
        <g key={`ta${ai}`} opacity={op}>
          <line x1={x1} y1={sy1} x2={x2} y2={sy2} stroke={col} strokeWidth={3} strokeLinecap="round" />
          <polygon points={arrowHead(x1, sy1, x2, sy2, 18)} fill={col} />
        </g>,
      );
      if (a.label) {
        // label at the TAIL of the arrow
        labelReqs.push({
          id: `ta${ai}`,
          anchor: { x: x1, y: sy1 },
          lines: a.label.split('\n'),
          fontSize: 26,
          fontWeight: FONT.weight.bold,
          color: COLORS.smartPurple,
          preferSides: a.direction === 'down' ? ['top', 'left'] : ['bottom', 'left'],
        });
        reqOwner.push(ai);
      }
    }

    if (a.kind === 'zone') {
      // isolate to ONLY pattern candles; clamp away from neighbours
      const b1 = candleBox(candles[a.fromIndex], a.fromIndex, scales);
      const b2 = candleBox(candles[a.toIndex], a.toIndex, scales);
      const prevR = a.fromIndex > 0 ? candleBox(candles[a.fromIndex - 1], a.fromIndex - 1, scales).x + candleBox(candles[a.fromIndex - 1], a.fromIndex - 1, scales).w : -Infinity;
      const nextL = a.toIndex < candles.length - 1 ? candleBox(candles[a.toIndex + 1], a.toIndex + 1, scales).x : Infinity;
      const x1 = Math.max(b1.x - GEO.zonePad, prevR + GEO.zoneMinGap);
      const x2 = Math.min(b2.x + b2.w + GEO.zonePad, nextL - GEO.zoneMinGap);
      const hi2 = Math.min(...range(a.fromIndex, a.toIndex).map((i) => scales.sy(candles[i].h))) - GEO.zonePad;
      const lo2 = Math.max(...range(a.fromIndex, a.toIndex).map((i) => scales.sy(candles[i].l))) + GEO.zonePad;
      shapes.push(
        <rect
          key={`z${ai}`}
          x={x1}
          y={hi2}
          width={x2 - x1}
          height={lo2 - hi2}
          rx={7}
          fill="none"
          stroke={col}
          strokeWidth={2.2}
          strokeDasharray="8 5"
          opacity={op}
        />,
      );
      // register the zone as an obstacle so labels avoid it too
      obstacles.push({ x: x1, y: hi2, w: x2 - x1, h: lo2 - hi2 });
    }

    if (a.kind === 'callout') {
      const b = candleBox(candles[a.index], a.index, scales);
      const target = a.target ?? 'body';
      const ty = target === 'high' ? b.topY : target === 'low' ? b.botY : (scales.sy(candles[a.index].o) + scales.sy(candles[a.index].c)) / 2;
      labelReqs.push({
        id: `co${ai}`,
        anchor: { x: b.cx, y: ty },
        lines: a.text.split('\n'),
        fontSize: 22,
        fontWeight: FONT.weight.bold,
        color: col,
        preferSides: a.preferSides ?? (target === 'high' ? ['top', 'right', 'left'] : ['bottom', 'right', 'left']),
      });
      reqOwner.push(ai);
    }

    if (a.kind === 'sideNote') {
      const b = candleBox(candles[a.index], a.index, scales);
      const midY = (b.topY + b.botY) / 2;
      const x1 = b.x + b.w + 20;
      shapes.push(
        <g key={`sn${ai}`} opacity={op}>
          <line x1={x1} y1={midY} x2={x1 + 26} y2={midY} stroke={col} strokeWidth={2} />
          <polygon points={arrowHead(x1, midY, x1 + 26, midY, 9)} fill={col} />
        </g>,
      );
      labelReqs.push({
        id: `sn${ai}`,
        anchor: { x: x1 + 30, y: midY },
        lines: a.text.split('\n'),
        fontSize: 20,
        fontWeight: FONT.weight.bold,
        color: COLORS.heliotrope,
        align: 'left',
        preferSides: ['right', 'top', 'bottom'],
      });
      reqOwner.push(ai);
    }

    if (a.kind === 'bracket') {
      const b1 = candleBox(candles[a.fromIndex], a.fromIndex, scales);
      const b2 = candleBox(candles[a.toIndex], a.toIndex, scales);
      const by = Math.max(b1.botY, b2.botY) + 30;
      const mid = (b1.cx + b2.cx) / 2;
      shapes.push(
        <g key={`br${ai}`} opacity={op}>
          <line x1={b1.cx} y1={by - 8} x2={b1.cx} y2={by + 8} stroke={col} strokeWidth={2} />
          <line x1={b2.cx} y1={by - 8} x2={b2.cx} y2={by + 8} stroke={col} strokeWidth={2} />
          <line x1={b1.cx} y1={by} x2={b2.cx} y2={by} stroke={col} strokeWidth={2} />
          <line x1={mid} y1={by} x2={mid} y2={by + 12} stroke={col} strokeWidth={2} />
        </g>,
      );
      labelReqs.push({
        id: `br${ai}`,
        anchor: { x: mid, y: by + 14 },
        lines: a.text.split('\n'),
        fontSize: 20,
        fontWeight: FONT.weight.bold,
        color: col,
        preferSides: ['bottom'],
      });
      reqOwner.push(ai);
    }

    if (a.kind === 'level') {
      // a horizontal reference line at one price (neckline / support / midpoint)
      const src = candles[a.atIndex ?? a.fromIndex];
      const price = a.price ?? priceAt(src, a.target ?? 'close');
      const y = scales.sy(price);
      const x1 = scales.sx(a.fromIndex) - scales.halfW;
      const x2 = scales.sx(a.toIndex) + scales.halfW;
      shapes.push(
        <line key={`lv${ai}`} x1={x1} y1={y} x2={x2} y2={y} stroke={col} strokeWidth={2} strokeDasharray="7 5" opacity={op * 0.9} />,
      );
      // thin obstacle so labels don't sit on the line
      obstacles.push({ x: x1, y: y - 1, w: x2 - x1, h: 2 });
      if (a.label) {
        labelReqs.push({
          id: `lv${ai}`,
          anchor: { x: x2, y },
          lines: a.label.split('\n'),
          fontSize: 18,
          fontWeight: FONT.weight.bold,
          color: col,
          align: 'left',
          preferSides: ['right', 'top', 'bottom'],
        });
        reqOwner.push(ai);
      }
    }

    // phaseBand: fill is drawn by <BandFills> behind the candles; here we draw
    // the label at the TOP of the band with a readable backing, clamped to the
    // band's horizontal extent so it never spills into a neighbouring zone.
    if (a.kind === 'phaseBand') {
      const ink = ZONE_INK[a.fill];
      const bFrom = candleBox(candles[a.fromIndex], a.fromIndex, scales);
      const bTo = candleBox(candles[a.toIndex], a.toIndex, scales);
      let bx1 = bFrom.cx - scales.halfW - GEO.zonePad;
      let bx2 = bTo.cx + scales.halfW + GEO.zonePad;
      // share boundaries with adjacent phase bands at the candle midpoint
      const bandList = annotations.filter((x): x is Extract<Annotation, { kind: 'phaseBand' }> => x.kind === 'phaseBand');
      const myPos = bandList.findIndex((x) => x === a);
      const prevB = bandList[myPos - 1];
      const nextB = bandList[myPos + 1];
      if (prevB && prevB.toIndex === a.fromIndex - 1) bx1 = (scales.sx(prevB.toIndex) + scales.sx(a.fromIndex)) / 2;
      if (nextB && nextB.fromIndex === a.toIndex + 1) bx2 = (scales.sx(a.toIndex) + scales.sx(nextB.fromIndex)) / 2;
      bx1 = Math.max(scales.plot.x, bx1);
      bx2 = Math.min(scales.plot.x + scales.plot.w, bx2);
      const bandMid = (bx1 + bx2) / 2;
      const bandW = bx2 - bx1;

      const lines = a.sublabel ? [a.label, a.sublabel] : [a.label];
      const fs1 = 22;
      const fs2 = 14;
      // estimate backing size
      const w1 = a.label.length * fs1 * 0.62 + 6;
      const w2 = a.sublabel ? a.sublabel.length * fs2 * 0.55 + 6 : 0;
      const boxW = Math.min(bandW - 8, Math.max(w1, w2) + 24);
      const boxH = (a.sublabel ? fs1 + fs2 + 10 : fs1 + 6) + 12;
      const boxX = Math.max(bx1 + 4, Math.min(bandMid - boxW / 2, bx2 - boxW - 4));
      const boxY = scales.plot.y + 6;

      shapes.push(
        <g key={`pbl${ai}`} opacity={op}>
          <rect x={boxX} y={boxY} width={boxW} height={boxH} rx={8} fill={ink} opacity={0.16} />
          <rect x={boxX} y={boxY} width={boxW} height={boxH} rx={8} fill="none" stroke={ink} strokeWidth={1} opacity={0.5} />
          <text
            x={boxX + boxW / 2}
            y={boxY + fs1 + 2}
            fill={ink}
            fontFamily={FONT.family}
            fontWeight={FONT.weight.extrabold}
            fontSize={fs1}
            textAnchor="middle"
          >
            {a.label}
          </text>
          {a.sublabel && (
            <text
              x={boxX + boxW / 2}
              y={boxY + fs1 + fs2 + 6}
              fill={ink}
              fontFamily={FONT.family}
              fontWeight={FONT.weight.regular}
              fontSize={fs2}
              textAnchor="middle"
              opacity={0.85}
            >
              {a.sublabel}
            </text>
          )}
        </g>,
      );
    }
  });

  // --- 3. resolve all labels at once (collision-aware) ---
  const placed = layoutLabels(labelReqs, obstacles, scales.plot);

  return (
    <g>
      {shapes}
      {placed.map((p, k) => {
        const ai = reqOwner[k];
        const op = opacities?.[ai] ?? 1;
        return <LabelNode key={p.id} p={p} opacity={op} />;
      })}
    </g>
  );
};

const LabelNode: React.FC<{ p: PlacedLabel; opacity: number }> = ({ p, opacity }) => {
  const lh = p.fontSize * FONT.lineHeight;
  const anchorX =
    p.align === 'left' ? p.box.x : p.align === 'right' ? p.box.x + p.box.w : p.box.x + p.box.w / 2;
  const textAnchor = p.align === 'left' ? 'start' : p.align === 'right' ? 'end' : 'middle';
  return (
    <g opacity={opacity}>
      {p.leader && (
        <line
          x1={p.leader.x1}
          y1={p.leader.y1}
          x2={p.leader.x2}
          y2={p.leader.y2}
          stroke={p.color}
          strokeWidth={1.5}
          opacity={0.5}
        />
      )}
      <text
        x={anchorX}
        y={p.box.y + p.fontSize}
        fill={p.color}
        fontFamily={FONT.family}
        fontWeight={p.fontWeight}
        fontSize={p.fontSize}
        textAnchor={textAnchor as 'start' | 'middle' | 'end'}
      >
        {p.lines.map((ln, i) => (
          <tspan key={i} x={anchorX} dy={i === 0 ? 0 : lh}>
            {ln}
          </tspan>
        ))}
      </text>
    </g>
  );
};

function range(a: number, b: number): number[] {
  const out: number[] = [];
  for (let i = a; i <= b; i++) out.push(i);
  return out;
}

function priceAt(c: Candle, target: 'high' | 'low' | 'open' | 'close' | 'body'): number {
  if (target === 'high') return c.h;
  if (target === 'low') return c.l;
  if (target === 'open') return c.o;
  if (target === 'close') return c.c;
  return (c.o + c.c) / 2;
}
