import React from 'react';
import { Composition } from 'remotion';
import { CandlestickChart } from './chart/CandlestickChart';
import type { ChartSpec, PatternProps } from './data/types';
import { buildPatternSpec } from './patterns';
import threeTrends from '../examples/three-trends.json';

const FPS = 30;

/**
 * Duration is derived from the spec so a chart's length always matches its
 * animation. Static charts (still output) are a single second; zoom charts sum
 * their holds + transitions.
 */
function durationFrames(spec: ChartSpec, fps: number): number {
  if (spec.zoom?.phases?.length) {
    const trans = spec.zoom.transition ?? 1.4;
    const holds = spec.zoom.phases.reduce((s, p) => s + p.hold, 0);
    const transitions = (spec.zoom.phases.length - 1) * trans;
    return Math.ceil((holds + transitions + 0.5) * fps);
  }
  if (spec.static) return fps; // 1s; still output reads frame 0
  return Math.ceil(4 * fps);
}

/**
 * `Pattern` renders a named candlestick pattern. `calculateMetadata` builds the
 * spec from the props ONCE, injects it, and derives the canvas size — so a still
 * render (`remotion still Pattern out.png --props='{"pattern":"hammer"}'`) is a
 * finished, correctly-sized chart with no animation to scrub past.
 */
const PatternChart: React.FC<Record<string, unknown>> = (props) => {
  const p = props as unknown as PatternProps & { spec?: ChartSpec };
  const spec = p.spec ?? buildPatternSpec(p);
  return <CandlestickChart spec={spec} />;
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Author a spec by hand and pass --props=path/to/{spec:...}.json */}
      <Composition
        id="Chart"
        component={CandlestickChart}
        durationInFrames={durationFrames(threeTrends as unknown as ChartSpec, FPS)}
        fps={FPS}
        width={(threeTrends as unknown as ChartSpec).width ?? 1080}
        height={(threeTrends as unknown as ChartSpec).height ?? 1080}
        defaultProps={{ spec: threeTrends as unknown as ChartSpec }}
        calculateMetadata={({ props }) => {
          const spec = (props as { spec: ChartSpec }).spec;
          return {
            durationInFrames: durationFrames(spec, FPS),
            fps: FPS,
            width: spec.width ?? 1080,
            height: spec.height ?? 1080,
            props,
          };
        }}
      />

      {/* Generate a pattern from a name + candle count (the fast path). */}
      <Composition
        id="Pattern"
        component={PatternChart}
        durationInFrames={FPS}
        fps={FPS}
        width={1080}
        height={1080}
        defaultProps={{ pattern: 'bullish_harami', candleCount: 9, mode: 'educationalWhite', seed: 7 }}
        calculateMetadata={({ props }) => {
          const p = props as unknown as PatternProps;
          const spec = buildPatternSpec(p);
          return {
            durationInFrames: durationFrames(spec, FPS),
            fps: FPS,
            width: spec.width ?? 1080,
            height: spec.height ?? 1080,
            props: { ...props, spec },
          };
        }}
      />
    </>
  );
};
