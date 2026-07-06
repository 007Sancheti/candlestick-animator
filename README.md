# Glossary Charts

Branded **share.market** candlestick visuals for the Glossary video series,
rendered with [Remotion](https://www.remotion.dev/). Two ways to use it:

1. **Pattern → static image.** Name a candlestick or chart pattern and a candle
   count; get a finished, annotated PNG/JPG. 50+ patterns built in.
2. **Custom ChartSpec → frames/MP4.** Hand-author a trend explainer, phase-band
   regime chart, or zoom-out reveal (JPG frame sequence for the engine, or MP4).

This is the reworked replacement for the old ECharts/HTML chart skill. It exists
to fix one specific, recurring failure: **arrows crossing candles and
overlapping text**. The fix is architectural — see "How it's different" below.

## Setup

```bash
npm install          # Node 18+; installs Remotion + React
npm run studio       # live preview at localhost:3000 (Chart + Pattern compositions)
```

System `ffmpeg` is required for MP4 output (frame/still output does not need it).
Remotion downloads its own headless Chromium on first render.

## Generate a pattern (static image)

```bash
./scripts/pattern.sh bullish_harami 7          # -> out/bullish_harami.png (exactly 7 candles)
./scripts/pattern.sh "shooting star"           # -> out/shooting_star.png  (default count)
./scripts/pattern.sh head_and_shoulders 40 --dark
./scripts/pattern.sh doji 9 --jpeg             # -> out/doji.jpg
```

The candle count is honoured **exactly** (down to the pattern's structural
minimum). Every pattern — bias, structure, candle count — is catalogued in
[`references/patterns.md`](references/patterns.md). Output is deterministic for a
given `(pattern, count, seed)`.

## Render a custom segment

```bash
# author a spec (see SKILL.md + src/data/types.ts), then:
./scripts/render.sh specs/my-segment.json            # -> out/my-segment.mp4
./scripts/render.sh specs/my-segment.json --sequence # -> out/my-segment/frame-0001.jpeg ...
```

## How it's different from the old skill (the important part)

| Old (ECharts + graphic layer) | New (this skill) |
|---|---|
| Annotations placed at hand-computed pixel offsets | Annotations reference candles by **index** + semantic anchor; engine derives geometry |
| Overlap avoidance = pixel rules in a 56KB prompt | Overlap avoidance = a **collision-resolving layout engine** (`src/chart/annotations/layout.ts`) |
| `convertToPixel` after render → timing races | Pure scale functions, computed before render → deterministic |
| Fix a bad chart by tweaking pixels | Fix a bad chart by editing the **data spec** |

The label layout engine measures every text label and places it in free space —
labels never overlap each other (hard constraint) and avoid candles (soft
constraint). Trend arrows are computed to float strictly outside the candle
bounding box. You describe *what* to annotate; the engine decides *where*.

## Where to start

- **`SKILL.md`** — how Claude Code (or you) drives this skill. Read first.
- **`references/patterns.md`** — the full pattern catalogue (50+) with bias,
  structure, and candle counts.
- **`src/patterns/`** — the pattern generator (the fast path).
- **`src/data/types.ts`** — the `ChartSpec` schema you author against.
- **`examples/three-trends.json`** — a complete zoom-out reveal example.
- **`src/chart/annotations/layout.ts`** — the collision resolver, if you want to
  understand or tune placement behaviour.

## Brand assets

Sora (SIL OFL) is bundled in `public/fonts/`. The watermark, palette, and layout
rules follow the share.market brand book. Brand assets are share.market /
PhonePe property — share only within authorized teams.
