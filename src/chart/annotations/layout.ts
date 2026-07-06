/**
 * Label layout engine — THE fix for "text overlapping".
 *
 * Instead of hand-placing each label at a hard-coded pixel offset (the old
 * approach, which collided constantly), every label declares:
 *   - an anchor point (derived from a candle via the scales),
 *   - the text + font,
 *   - a list of preferred sides.
 *
 * This module estimates each label's box from font metrics (no DOM measurement,
 * so renders stay deterministic), then greedily places each one in the first
 * candidate position that:
 *   1. stays inside the plot bounds,
 *   2. does not overlap any obstacle (candles, zones, already-placed labels),
 *   3. keeps GEO.labelGap clearance from other labels.
 * If no candidate is collision-free it picks the least-bad one and clamps it
 * into bounds — so a label is never lost off-canvas and never silently stacks.
 */

import { FONT, GEO } from '../../brand/tokens';
import type { Side } from '../../data/types';
import type { Plot } from '../scales';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LabelRequest {
  id: string;
  anchor: { x: number; y: number };
  lines: string[];
  fontSize: number;
  fontWeight: number;
  color: string;
  align?: 'left' | 'center' | 'right';
  preferSides?: Side[];
}

export interface PlacedLabel extends LabelRequest {
  box: Box;
  /** leader line from anchor to the chosen box edge, if the box was pushed away */
  leader?: { x1: number; y1: number; x2: number; y2: number };
}

/** Estimate a text box from Sora metrics — generous, so spacing errs wide. */
export function measure(lines: string[], fontSize: number, fontWeight: number): { w: number; h: number } {
  const factor = FONT.widthFactor[fontWeight] ?? 0.6;
  const widest = lines.reduce((m, l) => Math.max(m, l.length), 0);
  return {
    w: widest * fontSize * factor + 6,
    h: lines.length * fontSize * FONT.lineHeight + 4,
  };
}

function overlaps(a: Box, b: Box, gap = 0): boolean {
  return !(
    a.x + a.w + gap <= b.x ||
    b.x + b.w + gap <= a.x ||
    a.y + a.h + gap <= b.y ||
    b.y + b.h + gap <= a.y
  );
}

function clampToPlot(box: Box, plot: Plot): Box {
  let { x, y } = box;
  x = Math.max(plot.x + 2, Math.min(x, plot.x + plot.w - box.w - 2));
  y = Math.max(plot.y + 2, Math.min(y, plot.y + plot.h - box.h - 2));
  return { ...box, x, y };
}

/** Candidate top-left for a given side, placed `standoff` away from the anchor. */
function candidateFor(side: Side, anchor: { x: number; y: number }, w: number, h: number, standoff: number): Box {
  switch (side) {
    case 'top':    return { x: anchor.x - w / 2, y: anchor.y - standoff - h, w, h };
    case 'bottom': return { x: anchor.x - w / 2, y: anchor.y + standoff,     w, h };
    case 'left':   return { x: anchor.x - standoff - w, y: anchor.y - h / 2, w, h };
    case 'right':  return { x: anchor.x + standoff,     y: anchor.y - h / 2, w, h };
    default:       return { x: anchor.x - w / 2, y: anchor.y + standoff,     w, h };
  }
}

/** Total overlap area of a box against all obstacles (for least-bad scoring). */
function overlapCost(box: Box, obstacles: Box[]): number {
  let cost = 0;
  for (const o of obstacles) {
    const ox = Math.max(0, Math.min(box.x + box.w, o.x + o.w) - Math.max(box.x, o.x));
    const oy = Math.max(0, Math.min(box.y + box.h, o.y + o.h) - Math.max(box.y, o.y));
    cost += ox * oy;
  }
  return cost;
}

/**
 * Place all labels. `obstacles` are fixed boxes (candle bounding boxes, zones)
 * the labels must avoid. Returns placements in the same order as requests.
 */
export function layoutLabels(
  requests: LabelRequest[],
  obstacles: Box[],
  plot: Plot,
): PlacedLabel[] {
  const placed: PlacedLabel[] = [];
  const placedBoxes: Box[] = [];

  for (const req of requests) {
    const { w, h } = measure(req.lines, req.fontSize, req.fontWeight);
    const sides = req.preferSides ?? ['top', 'bottom', 'right', 'left'];

    let best: Box | null = null;
    let bestCost = Infinity;

    // try each side at increasing standoff distances, so a crowded anchor
    // pushes labels progressively further out instead of stacking them
    for (let ring = 0; ring < 5 && bestCost > 0; ring++) {
      const standoff = GEO.labelStandoff + ring * (Math.max(w, h) + GEO.labelGap);
      for (const side of sides) {
        const cand = clampToPlot(candidateFor(side, req.anchor, w, h, standoff), plot);
        // label-vs-label overlap is a HARD constraint (the thing we must never do)
        const labelHit = placedBoxes.some((b) => overlaps(cand, b, GEO.labelGap));
        // candle overlap is soft — penalised but allowed if nothing else works
        const cost = overlapCost(cand, obstacles) + (labelHit ? 1e7 : 0);
        if (cost < bestCost) {
          bestCost = cost;
          best = cand;
        }
        if (cost === 0) break;
      }
    }

    const box = best ?? clampToPlot(candidateFor('top', req.anchor, w, h, GEO.labelStandoff), plot);
    placedBoxes.push(box);

    // leader line if the label centre drifted far from the anchor
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const drift = Math.hypot(cx - req.anchor.x, cy - req.anchor.y);
    const leader =
      drift > GEO.labelStandoff + Math.max(w, h)
        ? { x1: req.anchor.x, y1: req.anchor.y, x2: cx, y2: cy }
        : undefined;

    placed.push({ ...req, box, leader });
  }

  return placed;
}
