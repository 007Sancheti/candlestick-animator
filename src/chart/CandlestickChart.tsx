/**
 * CandlestickChart — the single component a composition renders.
 *
 * Owns the frame-driven animation:
 *   - zoom-out reveal (interpolates the visible window + refits Y),
 *   - candle draw-on,
 *   - per-phase annotation fade-in.
 * All layout is delegated to scales + the annotation layout engine.
 */

import React from 'react';
import { AbsoluteFill, continueRender, delayRender, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { MODE, GEO, type ModeName } from '../brand/tokens';
import { DotGrid, Title, Watermark } from '../brand/Brand';
import { loadSora } from '../brand/fonts';
import type { ChartSpec } from '../data/types';
import { Candles } from './Candles';
import { Volume } from './Volume';
import { BandFills } from './BandFills';
import { GridAxis } from './GridAxis';
import { RSI } from './RSI';
import { BB_COLOR, BollingerOverlay, IndicatorLegend, MAOverlay, maColor } from './IndicatorOverlays';
import { bollinger, closes as closesOf, rsi as rsiCalc, sma } from './indicators';
import { Annotations } from './annotations/Annotations';
import { domainForWindow, makeScales, type Plot } from './scales';

export const CandlestickChart: React.FC<{ spec: ChartSpec }> = ({ spec }) => {
  const [handle] = React.useState(() => delayRender('load-fonts'));
  React.useEffect(() => {
    loadSora();
    // give the face a tick to register before the first frame is captured
    const id = setTimeout(() => continueRender(handle), 120);
    return () => clearTimeout(id);
  }, [handle]);

  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const mode: ModeName = spec.mode ?? 'educationalWhite';
  const m = MODE[mode];

  const showTitle = spec.showTitle !== false;
  const showWatermark = spec.showWatermark !== false;
  const showGrid = !!spec.showGrid;
  const priceAxis = !!spec.priceAxis;

  // Insets scale with the canvas so the chart fits any aspect ratio. Top reserves
  // room for the title (collapsed when hidden); the right widens for a price axis.
  const leftInset = Math.round(width * 0.05) + 10;
  const rightInset = priceAxis ? 90 : Math.round(width * 0.06);
  const topInset = showTitle ? Math.max(120, Math.round(height * 0.14)) : Math.round(height * 0.05);
  const bottomInset = Math.round(height * 0.07);
  const fullPlot: Plot = {
    x: leftInset,
    y: topInset,
    w: width - leftInset - rightInset,
    h: height - topInset - bottomInset,
  };

  // Sub-panels stack at the bottom: a volume panel (when candles carry volume)
  // and/or an RSI panel (when the RSI indicator is on). The price area shrinks
  // to make room; everything else adapts to pricePlot automatically.
  const hasVolume = spec.candles.some((c) => c.volume != null);
  const ind = spec.indicators;
  const hasRSI = !!ind?.rsi;
  const panels: ('volume' | 'rsi')[] = [];
  if (hasVolume) panels.push('volume');
  if (hasRSI) panels.push('rsi');
  const nP = panels.length;
  const priceFrac = 1 - nP * GEO.volPanelFrac - (nP > 0 ? GEO.volGapFrac : 0);
  const pricePlot: Plot = { ...fullPlot, h: fullPlot.h * priceFrac };
  const panelH = fullPlot.h * GEO.volPanelFrac;
  const panelGap = fullPlot.h * 0.025;
  const panelRegionY = fullPlot.y + fullPlot.h * priceFrac + fullPlot.h * GEO.volGapFrac;
  const panelPlot = (name: 'volume' | 'rsi'): Plot => ({
    x: fullPlot.x,
    y: panelRegionY + panels.indexOf(name) * (panelH + panelGap),
    w: fullPlot.w,
    h: panelH,
  });
  const volPlot = panelPlot('volume');

  const lastIndex = spec.candles.length - 1;

  // Static charts (still-image / pattern output): skip the draw-on + fade so the
  // FIRST frame is already the finished chart. Zoom always animates.
  const isStatic = !!spec.static && !spec.zoom;

  // --- resolve the visible window + current phase from the zoom timeline ---
  let windowStart = 0;
  let currentPhase = 0;
  let drawProgress = 1;

  if (isStatic) {
    drawProgress = 1;
  } else if (spec.zoom && spec.zoom.phases.length) {
    const trans = spec.zoom.transition ?? 1.4;
    // build a piecewise timeline: [hold p0][trans][hold p1][trans]...
    const segs: { t0: number; t1: number; from: number; to: number; phase: number }[] = [];
    let t = 0;
    spec.zoom.phases.forEach((ph, i) => {
      segs.push({ t0: t, t1: t + ph.hold, from: ph.startIndex, to: ph.startIndex, phase: i });
      t += ph.hold;
      const next = spec.zoom!.phases[i + 1];
      if (next) {
        segs.push({ t0: t, t1: t + trans, from: ph.startIndex, to: next.startIndex, phase: i });
        t += trans;
      }
    });
    const tSec = frame / fps;
    const seg = segs.find((s) => tSec >= s.t0 && tSec < s.t1) ?? segs[segs.length - 1];
    const local = (tSec - seg.t0) / Math.max(1e-6, seg.t1 - seg.t0);
    const eased = local < 0.5 ? 2 * local * local : -1 + (4 - 2 * local) * local;
    windowStart = seg.from + (seg.to - seg.from) * eased;
    // phase becomes the destination once we're >50% through a transition
    currentPhase = seg.to !== seg.from && eased > 0.5 ? seg.phase + 1 : seg.phase;
  } else {
    // no zoom: draw-on over the first second
    drawProgress = interpolate(frame, [0, fps], [0, 1], { extrapolateRight: 'clamp' });
  }

  const win: [number, number] = [windowStart, lastIndex];

  // --- indicators (computed from closes) ---
  const vals = closesOf(spec.candles);
  const maSeries = (ind?.ma ?? []).map((p) => ({ period: p, series: sma(vals, p) }));
  const bands = ind?.bollinger ? bollinger(vals, ind.bollinger.period, ind.bollinger.mult) : null;
  const rsiSeries = ind?.rsi ? rsiCalc(vals, ind.rsi.period) : null;

  const yDom = domainForWindow(spec.candles, win[0], win[1]);
  // Bollinger bands can exceed candle highs/lows — widen the domain so they fit.
  if (bands) {
    const lo = Math.max(0, Math.floor(win[0]));
    const hi = Math.min(lastIndex, Math.ceil(win[1]));
    for (let i = lo; i <= hi; i++) {
      if (bands.upper[i] != null) yDom.max = Math.max(yDom.max, bands.upper[i] as number);
      if (bands.lower[i] != null) yDom.min = Math.min(yDom.min, bands.lower[i] as number);
    }
  }
  const scales = makeScales(pricePlot, win, yDom);

  // --- annotation opacities: phase-gated + fade in over 0.4s ---
  const annos = spec.annotations ?? [];
  const opacities = annos.map((_, i) => {
    const phaseOf = spec.annotationPhases?.[i] ?? 0;
    if (isStatic) return 1;
    if (!spec.zoom) return interpolate(frame, [fps * 0.6, fps * 1.0], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    if (currentPhase < phaseOf) return 0;
    return 1;
  });

  return (
    <AbsoluteFill
      style={{
        background: m.pageBg,
        fontFamily: 'Sora, sans-serif',
      }}
    >
      <DotGrid show={mode === 'broadcastDark'} />
      {showTitle && <Title title={spec.title} accentWord={spec.titleAccentWord} subtitle={spec.subtitle} mode={mode} />}
      {showWatermark && <Watermark mode={mode} />}

      <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
        {showGrid && (
          <GridAxis
            scales={scales}
            yDomain={yDom}
            gridColor={m.grid}
            axisColor={m.subtitle}
            textColor={m.subtitle}
            candleCount={spec.candles.length}
            priceAxis={priceAxis}
          />
        )}
        <BandFills annotations={annos} candles={spec.candles} scales={scales} fullPlot={fullPlot} opacities={opacities} />
        {bands && <BollingerOverlay bands={bands} scales={scales} />}
        {hasVolume && <Volume candles={spec.candles} scales={scales} volPlot={volPlot} progress={drawProgress} />}
        <Candles candles={spec.candles} scales={scales} progress={drawProgress} />
        {maSeries.length > 0 && <MAOverlay mas={maSeries} scales={scales} />}
        <Annotations annotations={annos} candles={spec.candles} scales={scales} opacities={opacities} />
        {rsiSeries && (
          <RSI rsi={rsiSeries} scales={scales} plot={panelPlot('rsi')} period={ind!.rsi!.period} gridColor={m.grid} axisColor={m.subtitle} textColor={m.subtitle} />
        )}
        {(bands || maSeries.length > 0) && (
          <IndicatorLegend
            items={[
              ...(bands ? [{ text: `BB ${ind!.bollinger!.period} ${ind!.bollinger!.mult}`, color: BB_COLOR }] : []),
              ...maSeries.map((ma, i) => ({ text: `MA ${ma.period}`, color: maColor(i) })),
            ]}
            x={pricePlot.x + 8}
            y={pricePlot.y + 24}
          />
        )}
      </svg>
    </AbsoluteFill>
  );
};
