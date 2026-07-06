---
name: glossary-charts
version: 1.3.0
description: >-
  Generate branded share.market candlestick visuals for the Glossary video
  series, rendered with Remotion (React). TWO ways to use it: (1) name a
  candlestick/chart pattern + a candle count and get a finished candle-by-candle
  FORMING ANIMATION (mandatory; built on the Lightweight Charts
  `bollinger-squeeze-animated.html` mechanic) — "bullish harami, 7 candles"
  animates exactly 7 candles forming intrabar; 50+
  patterns built in (doji, hammer, harami, engulfing, stars, soldiers, kickers,
  tweezers, head & shoulders, double/triple top/bottom, cup & handle, triangles,
  flags, wedges, rounding bottom). (2) hand-author a ChartSpec for a custom
  trend explainer, phase-band regime chart, or zoom-out reveal (JPG frame
  sequence or MP4). Honours the prompt's candle count exactly. (3) options /
  derivatives explainers (call/put payoff, strike, premium, expiry, time decay,
  implied volatility) via the TradingView Lightweight Charts templates in
  `lightweight/`. NOT for tables or bar charts (those stay in the sector-wars
  engine), and NOT for full videos.
---

# Glossary Charts — branded candlestick segments (Remotion)

> ## ⚑ DEFAULT APPROACH — always use TradingView Lightweight Charts
>
> **Build every chart segment with the TradingView Lightweight Charts library
> approach in [`lightweight/`](lightweight/README.md) by default** — it *is*
> TradingView's own engine, so the output looks exactly like a real chart. Model
> new charts on `lightweight/cup-and-handle.html` / `support-resistance.html`
> (static, LWC library) or `lightweight/breakout-volume.html` (frame-driven canvas
> animation + MP4). See `lightweight/README.md` for render + MP4 commands.
>
> **🟢 EVERY candlestick pattern chart MUST be an animated candle-by-candle
> forming reveal — never a static image.** The reference mechanic is
> `lightweight/bollinger-squeeze-animated.html`: copy its `buildTickPath()` +
> `segs` frame timeline and adapt the data/annotations to the pattern. This
> applies to the fast path AND any hand-authored pattern segment. Static is only
> for non-pattern furniture (reference payoff diagrams, etc.).
>
> ### Options / derivatives explainers (calls, puts, expiry, decay, IV)
>
> A first-class family in `lightweight/`. **Real candlesticks** for the price
> history + **dashed projection paths** for the hypothetical outcomes + a `#ov`
> overlay canvas for the strike line, premium/expiry furniture and the ₹ math.
> Built templates:
>
> | File | What |
> |------|------|
> | `call-option-payoff-{animated,clean}.html` | long call: green path rises past strike (profit) / red flat below (worthless) |
> | `put-option-payoff-{animated,clean}.html`   | long put (mirror): strike **below** spot, green path **falls** (profit) / red flat above |
> | `call-option-payoff-diagram.html`           | reference-style hockey-stick payoff (P&L vs Nifty at expiry): red capped-loss tail + `−₹100`/`MAX LOSS` dashed arrow, break-even ₹24,300 zero-cross, green ray off the top-right = `MAX PROFIT UNLIMITED`. Canvas, frame-driven (still = full diagram, MP4 = reveal) |
> | `option-time-decay-animated.html`           | theta — premium area melts on a √(time-left) curve to ₹0 at expiry |
> | `call-option-land-analogy.html`             | concept analogy (NOT a chart) — property-token story on a frame-driven `<canvas>`: plot/coin/calendar/bars iconography, 7 VO-paced scenes (`S1..S7`) |
>
> When a term is best taught by an **everyday analogy rather than market data**
> (the property-token call, a "lock-in fee", etc.), build a pure-`<canvas>`
> frame-driven motion graphic in the brand palette (copy `call-option-land-analogy.html`)
> — same `renderFrame(n)`/`TOTAL_FRAMES` + `mp4.sh` contract, no LWC, no brand chrome.
>
> **Conventions that MUST hold (learned, non-negotiable):**
> - **VO-paced, one beat per sentence.** Timeline is a `B1..B6` frame-length block
>   at ~21s/630f. Outcomes reveal **sequentially** (profit story fully, *then* loss
>   story — the two paths never grow together) so the visual tracks the narration.
>   Retime by editing `B1..B6`; lay the VO straight over it.
> - **Required furniture:** a `NIFTY · TRADING AT ₹X` pill, a dated `EXPIRY · D Mon
>   YYYY` guide (derived from `times[LAST]`), the dashed `STRIKE` level, and
>   `PREMIUM PAID ₹X`. Then `Option value ₹V`, a `+₹N NET PROFIT` card and a
>   `−₹P LOSS ONLY` card.
> - **Colour = P&L, not price direction.** A put's *falling* profit path is GREEN.
> - **Two cuts each:** `*-animated` (annotated) and `*-clean` (clean plate — geometry
>   only, no text, for editors who add their own callouts; identical pacing).
> - Retarget via the inputs block at the top (`SPOT0`/`STRIKE`/`PREM`/`WIN`/`LOSE`,
>   or `TV0`/`DAYS`). Call payoff `= spot − STRIKE`; put payoff `= STRIKE − spot`.
> - **Edge gotcha:** the last bar's `timeToCoordinate` can return `null` at the
>   frame edge — always `?? fallback` it for the expiry guide and tip tags.
>
> **To make a new options segment, COPY the closest template** (call ⇄ put are
> mirrors) and change the inputs + card copy — do not hand-roll geometry. The
> README's "Options / derivatives explainers" section has the put / expiry / IV
> recipes. Render: `./lightweight/mp4.sh <file>.html out/<slug>.mp4`.
> **First edit after copying, every time:** delete every `chart.timeScale().fitContent()`
> and replace with the VR x-axis pin (see the NO SCROLL/RESCALE GLITCH rule below) — the
> payoff templates ship with the per-frame `fitContent()` bug. Then verify an early +
> mid-reveal frame, never just the final still.
>
> ### Reading a storyboard table — the Voice Over is the brief
> **The `Voice Over` is the source of truth.** Design the best possible visual for what
> the VO actually *says*, using Indian stock-market explainer conventions (NSE candles,
> option-chain/OI, premium/strike/expiry, ₹ lakhs, green-up/red-down, realistic charts).
> Take the VO seriously — its meaning, numbers and pacing (one beat per sentence) drive
> everything.
>
> **`Image to Share on Screen` and `Graph/Data Inputs` are HINTS, not a spec.** They are
> a non-designer's rough idea — you are NOT obliged to match them. If a clearer or more
> accurate visual serves the VO better, build that instead. Borrow any useful numbers/
> labels from them; override their layout freely. (`Text to Highlight`, `Type of Slide`,
> `S.No` are light cues only.)
>
> **Gate:** make a video for every row whose VO explains a concept that benefits from a
> chart/graphic. **Skip** pure talking-head / Avatar-only narration, subscribe/CTA and
> disclaimer rows. When unsure, the VO decides — if it describes price/OI/payoff/premium/
> an analogy, it gets a visual.
>
> Build directly — don't ask scope. **Always deliver BOTH cuts**: the annotated
> `<name>.html` AND a clean plate `<name>-clean.html` (identical geometry + pacing, clean
> = no text for the editor to caption over); render both to MP4. Use illustrative numbers
> true to the VO; never fabricate specific real-instrument prices.
>
> ### Brand palette (share.market — a PhonePe product) — USE ONLY THESE
> From the official Brand Book. Use brand colours only; never off-brand hexes.
> **Primary:** Smart Purple `#7555CB` · Space Purple `#2F1D59` · Clever White `#E9EDFF`
> · Stellar Blue `#98E5F4` · Atom Neon `#BCF141` · Money Green `#34A260`.
> **Extended:** Amaranth `#F03A68` (red/loss) · Mountain Medow `#16D678` · Atomic
> Tangerine `#FF945B` · Golden Tainoi `#FFBE63` · Heliotrope `#DB75FF` · Pale Magenta
> `#F887ED` · Light Slate Blue `#5B8FFF`.
> **Roles:** up/profit/intrinsic = Money Green `#34A260`; down/loss = Amaranth `#F03A68`;
> strike/accent/time-value = Smart Purple `#7555CB`; dark text/headline pills = Space
> Purple `#2F1D59`; background = Clever White `#E9EDFF` or white (NEVER dark). Type = **Sora**.
> Usage proportions ≈ 50% purple / 25% space purple / 15% clever white / 10% neon.
>
> ### Chart colour & realism conventions (Indian market — standard NSE)
> - **Candlesticks:** `green = up day` (close ≥ open), `red = down day`. A trend is
>   drawn **realistically — both red AND green candles**, netting in the trend
>   direction (an uptrend is mostly-green-with-some-red, a downtrend mostly-red-with-
>   some-green). **Never monochrome** (all-green/all-red looks fake). The pattern
>   engine + the canvas `genCandles(trend)` helper already do this.
> - **Open Interest / volume histograms:** drawn as bars **coloured by
>   period-over-period change — rising = green, falling = red** (same as OI-change on
>   NSE option-chain / broker charts). Not a single flat colour.
> - **Price is candlesticks, OI is volume-style bars** by default whenever a segment
>   shows price + OI together.
> All of this matches standard Indian-market charting (green up / red down).
> - **Background is ALWAYS white (`#FFFFFF`).** Never dark / `broadcastDark` on any
>   lightweight generation — not even when a storyboard cell says "dark background".
>   Override it to white.
> - **Price axis shows INTEGER Nifty prices — no decimals** (`24,000`, not
>   `24000.00`). LWC: set the candle/line series `priceFormat:{type:'price',
>   precision:0, minMove:1}`. Canvas: format axis labels with no decimal places.
> - **Candle proportions — make them read like a real chart:**
>   - **Thin and tall**, not short and fat. Candle width ≈ 0.6 of the slot; let the
>     body run tall (bump amplitude / tighten the price range so bodies aren't tiny).
>   - **Small, CONSISTENT gaps** between candles — uniform spacing, like an actual
>     trading chart. Gap = slot − body width; keep it even across all candles.
>   - **Pack the panel with enough candles** to fill the width rather than leaving
>     wide gaps. If a few fat candles leave big gaps, **add more candles** (e.g. ~16–20
>     packed thin ones) instead of widening them. A live/forming candle can be the
>     long one at the right edge.
>   - Canvas pattern: `slotW = (panelW − pad)/N`, `barWidth = slotW*0.6`, draw the
>     wick at the slot centre; raise `N` to fill the width. LWC: rely on `barSpacing`
>     + a tight `minP`/`maxP`. **In LWC, candle width follows the bar count** — too few
>     candles render fat; **add more candles (≈20+) to keep them thin**.
> - **🟢 MANDATORY — EVERY candlestick pattern chart ANIMATES candles forming intrabar
>   (tick-by-tick). NON-NEGOTIABLE.** There is no static candlestick pattern output any
>   more — a pattern chart is ALWAYS a frame-driven, candle-by-candle forming animation.
>   Use the TradingView **Lightweight Charts** mechanic from
>   `bollinger-squeeze-animated.html` as the reference — copy it, don't reinvent:
>   a `buildTickPath()` per candle (seeded intrabar walk open→dip→extreme→close) + a
>   frame `segs` timeline that reveals candles left→right, the live one sliced by `frac`
>   (`high/low` = running max/min of the slice), unrevealed slots kept as `{time}`
>   whitespace so x-positions stay put, plus `window.renderFrame`/`window.TOTAL_FRAMES`
>   + `mp4.sh`. Always use the LWC **library** (not hand-drawn canvas) for candle charts.
>   Deliver both cuts (`<name>.html` + `<name>-clean.html`) and render each to MP4.
>   - **🚫 NO WICK SNAP ON LOCK — the forming candle's last frame MUST equal the locked
>     candle.** Two coupled rules: (1) the live candle's `frac` must reach **1.0 on its
>     final frame** before the next candle starts (`liveFrac=(n-liveC*PER+1)/PER`, not
>     `/PER` off-by-one which tops out at `(PER-1)/PER`); (2) the tick path must **actually
>     reach the candle's true high AND low** (walk open→low→high→close for an up candle,
>     open→high→low→close for a down one — land exactly on each extreme, clamp to
>     `[low,high]`). If the path only dips partway, the wick **jumps longer the instant the
>     candle locks** to its stored OHLC — a high/low the body never visited appears from
>     nowhere. The running max/min of the revealed slice IS the wick, so it must trace where
>     the body actually went. `call-option-breakeven-animated.html` is the corrected reference.
> - **Frame gotcha:** when a frame-driven file's `TOTAL_FRAMES` changes, delete its
>   `out/<name>.frames/` dir before re-rendering — leftover stale frames get appended
>   into the MP4.
> - **🚫 NO SCROLL/RESCALE GLITCH — HARD RULE, NEVER SHIP A REVEAL ANIM WITHOUT IT.**
>   This is the #1 LWC animation bug. Two mandatory pins on EVERY frame-driven candle reveal:
>   1. **Pin the x-axis.** NEVER call `chart.timeScale().fitContent()` per frame — LWC pins
>      the newest bar to the right edge and scrolls older bars left, so early candles cluster
>      on the right and visibly slide as days reveal (worst jump = the moment a 2nd series'
>      first bar lands). Instead define `const VR={from:-0.7,to:N-0.3}`, set it once after the
>      initial `setData`, AND re-apply `chart.timeScale().setVisibleLogicalRange(VR)` at the
>      end of every `renderFrame` after each `setData`. All N slots stay full-width; candles
>      fill in place left→right.
>      - **⚠️ THE SHIPPED TEMPLATES VIOLATE THIS — fix it the instant you copy one.** The
>        `call-option-payoff-*.html` / `put-option-payoff-*.html` payoff templates call
>        `chart.timeScale().fitContent()` every frame (both at init and inside `renderFrame`).
>        Copy one verbatim and you inherit the glitch: the candles snap/balloon the frame the
>        projection path (a 2nd series) lands its first bar. It hides on a wide price scale and
>        breaks on a tight one (e.g. a 50-pt strike↔breakeven band). So **whenever you copy any
>        of these templates, immediately delete every `fitContent()` and replace it with the VR
>        pin above** — do not trust that a template is already correct. (`call-option-breakeven-*.html`
>        is the corrected reference.)
>   2. **Pin every y-axis.** Give EVERY series (each pane) a fixed
>      `autoscaleInfoProvider:()=>({priceRange:{minValue,maxValue}})` AND tighten its pane's
>      `priceScale().applyOptions({scaleMargins:{top,bottom}})`. An unpinned 2nd-pane
>      histogram/line autoscales to its single first data point, then re-fits as more arrive,
>      snapping the axis (e.g. 110→140) — another visible glitch.
>   **Checklist before any MP4:** inspect an EARLY frame (`out/<name>.frames/frame-0010.png`)
>   and the first-2nd-series-bar frame, not just the final still — the glitch only shows mid-reveal.
> - **Animation must ENACT the concept, not just appear.** Prefer motion that *performs*
>   the idea — a premium bar that **splits** into two parts, a time-value bar that
>   **shrinks** a slice each day, candles that **form** tick-by-tick, a profit path that
>   **grows**, a number that **counts**. A pre-arranged static composition that merely
>   fades in is weak. Test: if removing the motion leaves a still that tells the same
>   story, the animation isn't pulling its weight — redesign so the change over time *is*
>   the explanation.
>   - **Never a wall of one colour.** Even a strong trend has red pullbacks (and an
>     uptrend a few reds). Keep the per-candle noise ≥ the per-candle drift so reds
>     appear throughout — a long run of identical green/red candles looks fake. A big
>     move = bigger *bodies* (accelerating drift), still with pullbacks, not all-green.
>   - **Candle colour ≠ the other panel's colour.** Candle colour is always that
>     candle's close-vs-open (price direction). A volume/OI bar is coloured by ITS
>     OWN change. They are independent — e.g. green (up) candles above falling-red OI
>     bars is the correct, meaningful *short-covering* divergence; don't force them to
>     match.
>
> ### Visual hygiene — avoid these mistakes (always eyeball the still first)
> - **Arrows = ONE unified shape**: a rectangle shaft + a triangle head drawn as a
>   single filled polygon. Never a thick `lineTo` stroke with a separate triangle stuck
>   on the end (reads as a lollipop / mismatched head). Head width > shaft width.
> - **Padding inside boxes/cards/panels**: keep content (bars, arrows, labels) clear of
>   the edges — leave ~40px breathing room. Labels must never hug or cross the card
>   bottom/edge; shorten the bar/arrow and lift labels rather than letting them touch.
> - **Nothing clipped at the frame edge** — text and shapes stay fully inside 1080×1080;
>   right-align or clamp labels near the right axis; move a label into open space rather
>   than off-screen.
> - **No overlaps** — pills/labels must not sit on top of each other or on the live
>   candle/bar; place each in free space.
> - **Render the still and LOOK before the MP4.** Fix layout in the spec, never ship a
>   crowded or clipped frame.
>
> Only fall back to the Remotion path below when the user **explicitly** asks for
> it (e.g. "use Remotion", or the fast `pattern.sh` generator for a named pattern).
>
> **No brand chrome on these generations** — never add a title/heading or the
> share●market logo/watermark; the canvas is the chart + its own labels only.
> Branding is added later in final assembly.

This skill renders **one chart segment** as video frames, or **one static
pattern image**. The host/VO video and final assembly are handled elsewhere;
your job is to produce a clean, correctly laid-out candlestick visual.

There are **two paths**. Pick by what the request looks like:

- **Pattern → static image (the fast path).** The request names a pattern and
  (often) a candle count: *"bullish harami with 7 candles"*, *"a hammer"*,
  *"head and shoulders, 40 candles, dark"*. Use the generator — no spec
  authoring, no OHLC. Jump to **"Fast path"** below.
- **Custom ChartSpec (the authoring path).** The request is a bespoke trend
  explainer, a phase-band regime chart, or a zoom-out reveal grounded in real
  OHLC. Hand-author a spec. Read **"The one thing you author"** onward.

## Fast path — name a pattern, get a finished static chart

A video editor says *"bullish harami with 7 candles."* That's all you need:

```bash
./scripts/pattern.sh bullish_harami 7         # -> out/bullish_harami.png (exactly 7 candles)
./scripts/pattern.sh "shooting star"          # -> out/shooting_star.png  (default count)
./scripts/pattern.sh head_and_shoulders 40 --dark
./scripts/pattern.sh doji 9 --jpeg            # -> out/doji.jpg
./scripts/pattern.sh bull_flag 22 --seq       # -> JPG frame sequence for the engine
./scripts/pattern.sh hammer 8 --annotate      # -> WITH labels/arrows/zones
./scripts/pattern.sh bearish_harami 7 --tv    # -> TradingView look: grid + price scale, no heading/logo
```

- **`--tv` (TradingView look).** Grid + right-hand price axis, and NO heading or
  watermark — just the chart. Use when the request wants a "real chart" / "like
  TradingView" / "only the chart". Candles stay brand green/red.
- **`--indicators` (technical analysis).** Adds the standard TradingView set:
  **Moving Average** (trend, orange overlay), **Bollinger Bands** (volatility,
  shaded channel + bands) and an **RSI** sub-panel (momentum, 70/30 zones).
  Implies the `--tv` look. Periods are 20 / 20,2 / 14, auto-fitted to small
  charts. Computed from the candle closes; defaults to ~60+ candles so the lines
  have lookback. For a generic "show me a chart with indicators", use the
  `market` pattern (a realistic series where all three breathe):
  `./scripts/pattern.sh market 90 --indicators`.
- **No annotations by default.** A pattern renders as clean candles only — no
  trend arrows, zones, callouts, brackets or level lines. Add them ONLY when the
  request explicitly asks for labels/markup, with `--annotate`. Don't add markup
  on your own initiative.
- **The candle count is honoured exactly.** `bullish_harami 7` is 7 candles: the
  2-candle harami sits inside a 5-candle context (set-up downtrend + resolution).
  The only floor is the pattern's structural minimum (a 2-candle pattern can't be
  drawn in 1). Macro chart patterns (H&S, cup, triangles…) scale their shape
  across whatever count you give — give them 24–40 candles to read well.
- **Output is a candle-by-candle FORMING ANIMATION — MANDATORY, not static.**
  Build the segment on the `lightweight/bollinger-squeeze-animated.html` mechanic
  (LWC library, `buildTickPath()` + `segs` timeline, `window.renderFrame` /
  `window.TOTAL_FRAMES` + `mp4.sh`), adapting the candle data to the named pattern
  and count. Deliver both cuts (`<name>.html` annotated + `<name>-clean.html`
  clean plate) and render each to MP4. The `scripts/pattern.sh` / `remotion still`
  static path is deprecated for pattern charts — do not use it to emit a finished
  pattern still.
- **Names are loose.** `bullish_harami`, `"bullish harami"`, `harami`,
  `Bullish-Harami` all resolve. Aliases: `engulfing`, `hs`, `cup`, `pennant`,
  `saucer`, `range`, … (see `src/patterns/index.ts`).
- **50+ patterns**, every one documented in **`references/patterns.md`** with its
  bias, structure, and candle count — read it to pick the right pattern and
  count, or when a request uses a pattern you're unsure of. The builders live in
  `src/patterns/` (`micro.ts`, `macro.ts`).
- **Brand is locked.** Default background is `educationalWhite` (candles on
  white, no axes); `--dark` is `broadcastDark` (neon hero). Both use only brand
  colours — bullish green `#34A260`, bearish red `#F03A68`. Don't change them.
- **Realistic by default.** Every chart pattern is generated with real market
  structure — uneven swings, varying amplitudes, volatility clustering, gaps, the
  odd shock — so it doesn't look mechanical. Pass `--ideal` (alias `--clean`,
  `--textbook`) for a clean, symmetric textbook rendering instead.
- **Deterministic.** Same `(pattern, count, seed)` ⇒ the same chart every time.
  Pass `--seed=N` to get a different but equally-valid arrangement.
- **Preview / browse** in Studio: `npm run studio` → open the **`Pattern`**
  composition and edit its props (`pattern`, `candleCount`, `mode`, `seed`).

If a pattern genuinely isn't in the catalogue, add it (see the bottom of
`references/patterns.md`) rather than hand-rolling a one-off spec — that keeps
the skill the single source of pattern truth.

## Why this skill exists (read this — it changes how you work)

The previous chart approach hand-computed every pixel: arrow clearances, label
offsets, zone padding, collision avoidance — all as arithmetic in the prompt.
That is exactly why charts came out with **arrows through candles and
overlapping text**. This skill removes that failure mode by construction:

- **You never write pixel coordinates.** You describe a chart as data — candles
  by OHLC, annotations by *candle index* and a *semantic anchor* (`high`, `low`,
  `body`). The engine derives all geometry from a scale function.
- **A layout engine owns collisions.** Every text label is placed by
  `src/chart/annotations/layout.ts`, which measures each label and resolves it
  into free space so labels never overlap each other (hard constraint) and avoid
  candles (soft constraint). You do not, and must not, position labels by hand.
- **Geometry rules are code, not instructions.** No-penetration trend arrows,
  zone isolation from neighbours, wick clearance — all live in
  `src/chart/annotations/Annotations.tsx` as pure functions of the scales.

**The implication for you:** to fix a bad chart, you edit the *spec* (the data)
or, rarely, a rule in the engine — never a magic pixel number. If you find
yourself wanting to nudge something by N pixels, that is a signal to adjust the
engine rule once, so every future chart benefits.

## The one thing you author: a `ChartSpec`

A chart is a single JSON object (typed in `src/data/types.ts`). Everything you
control is here. Minimal example (a static bullish engulfing):

```jsonc
{
  "title": "BULLISH ENGULFING",
  "titleAccentWord": "ENGULFING",
  "subtitle": "A reversal signal at the bottom of a downtrend",
  "mode": "educationalWhite",          // default; white bg, no axes
  "candles": [ {"o":120,"h":121,"l":110,"c":111}, ... ],
  "annotations": [
    { "kind": "trendArrow", "fromIndex": 0, "toIndex": 4, "direction": "down", "color": "bearish", "label": "Downtrend" },
    { "kind": "zone", "fromIndex": 5, "toIndex": 6, "color": "bullish" },
    { "kind": "bracket", "fromIndex": 5, "toIndex": 6, "text": "Body covers body\n= valid engulfing", "color": "bullish" },
    { "kind": "sideNote", "index": 6, "text": "buyers\ntake control", "color": "bullish" },
    { "kind": "trendArrow", "fromIndex": 7, "toIndex": 9, "direction": "up", "color": "bullish", "label": "Upswing" }
  ]
}
```

### Annotation kinds (all reference candles by INDEX, never by pixel)

| kind          | what it draws                                                   | key fields |
|---------------|-----------------------------------------------------------------|-----------|
| `trendArrow`  | diagonal arrow floating OUTSIDE the candles (never crosses them) | `fromIndex`,`toIndex`,`direction`,`color`,`label?` |
| `zone`        | dashed rectangle around ONLY the named candles (auto-isolated from neighbours) | `fromIndex`,`toIndex`,`color` |
| `callout`     | curved-feel label pointing at one candle feature                | `index`,`target`(high/low/body),`text`,`color`,`preferSides?` |
| `sideNote`    | horizontal arrow + text to the right of a candle/zone           | `index`,`text`,`color` |
| `bracket`     | measurement bracket below two candles + label box (engulfing)   | `fromIndex`,`toIndex`,`text`,`color` |
| `level`       | horizontal reference line at one price (neckline / support / 50% midpoint) | `fromIndex`,`toIndex`,`price?` or `atIndex`+`target`,`label?`,`color` |
| `phaseBand`   | shaded vertical zone over a candle range + top label (regimes)  | `fromIndex`,`toIndex`,`fill`(blue/green/red/purple),`label`,`sublabel?` |

`color` is semantic: `"bullish"` (green), `"bearish"` (red), `"neutral"`
(purple). The engine maps these to brand hexes; never pass a raw hex. `phaseBand`
uses `fill` (a muted tint name) instead of `color`.

### Volume bars (automatic)

Add a `volume` number to candles and a volume sub-panel renders automatically
below the price area (bars coloured by candle direction). It's all-or-nothing
per chart — give every candle a `volume`, or none. The price scales and all
annotations adjust to the reduced price area on their own; you change nothing
else. Use volume whenever the segment talks about participation, conviction, or
distribution (most trend/phase explainers).

### Phase bands (regime zones)

`phaseBand` shades a contiguous range of candles to mark a regime — accumulation,
participation, distribution, or any labelled phase. Contiguous bands
(`toIndex` of one = `fromIndex - 1` of the next) automatically share a clean
boundary at the candle midpoint, so they tile without overlapping or gapping.
The band label sits at the top with a readable tinted backing.

### Zoom-out reveal (optional)

For "zoom out to see the real trend" segments, add a `zoom` block. The engine
eases the visible window between phases and refits the price axis automatically.
Gate annotations to phases with `annotationPhases` (array parallel to
`annotations`; value = the phase index at which each annotation appears):

```jsonc
"zoom": {
  "transition": 1.5,
  "phases": [
    { "startIndex": 55, "hold": 4.0 },   // phase 0: zoomed in
    { "startIndex": 30, "hold": 2.5 },   // phase 1: medium
    { "startIndex": 0,  "hold": 5.0 }    // phase 2: full history
  ]
},
"annotationPhases": [0, 1, 2]            // minor in phase 0, secondary in 1, primary in 2
```

See `examples/three-trends.json` for the complete worked example.

## Authoring a spec from a storyboard cell

A Glossary storyboard row gives you a **VO line**, an **on-screen text** column,
and a **visual description**. Your job is to turn the visual description into a
`ChartSpec`. The method is the same every time:

1. **Read the visual column for structure words.** "Uptrend / downtrend" → a
   `trendArrow`. "Zone / phase / shaded" → a `phaseBand`. "Pattern / engulfing /
   harami" → a `zone` (+ `bracket` for engulfing). "Zoom out" → a `zoom` block.
   "Volume bars" → add `volume` to candles. "Label X" / "annotation X" → a
   `callout` or the band's `label`/`sublabel`.
2. **Decide the candle count and shape.** Pattern charts: 8–12 candles. Trend /
   phase charts: 40–70 so the structure is visible. Build OHLC that *clearly*
   shows what the VO describes (a flat base really should look flat). If the
   segment names a real instrument, use the user's real OHLC instead.
3. **Map each visual element to one annotation**, referencing candles by index.
4. **Set the mode + size.** "Dark background" → `broadcastDark`. Educational
   pattern → leave default `educationalWhite`. Size from the segment (default
   square).
5. **Render the JPG sequence, open frames, and verify** (no overlaps, arrows
   clear of candles, labels in-bounds).

### Worked example A — "Three simultaneous trends" (zoom reveal)

> Visual: *"Uptrend chart … broad upward primary trend spans the full chart.
> Inside it, medium counter-moves show secondary trends … tiny zigzags show
> minor trends. Zoom-out animation at the end reveals the big picture. Dark
> background."*

Structure words → spec:
- "zoom-out animation … reveals the big picture" → a `zoom` with 3 phases
  (minor → secondary → full), annotations gated to phases via `annotationPhases`.
- "primary trend spans the full chart" → one `trendArrow` up, index 0→last.
- "secondary trends / counter-moves" → `trendArrow` down over each correction.
- "minor trends / tiny zigzags" → a `callout` on a single candle in the zoomed-in
  phase.
- "dark background" → `mode: "broadcastDark"`.

Full spec: **`examples/three-trends.json`**.

### Worked example B — "Three phases of a trend" (bands + volume)

> Visual: *"Uptrend divided into three labelled zones. Zone 1 (flat, low
> volatility): ACCUMULATION, Smart Money Enters. Zone 2 (sharp rise, rising
> volume): PUBLIC PARTICIPATION. Zone 3 (extended high, rising volatility):
> DISTRIBUTION, Smart Money Exits. Each zone shaded a distinct muted colour.
> Volume bars. 'Retail Still Buying' annotation. Dark background."*

Structure words → spec:
- "three labelled zones … each shaded a distinct muted colour" → three
  contiguous `phaseBand`s (`blue`, `green`, `red`) with `label` + `sublabel`.
- "flat low-volatility" / "sharp rise" / "extended high, rising volatility" →
  shape the candles per phase: tiny sideways bodies, then strong green bodies,
  then choppy candles with long upper wicks.
- "rising volume" / "volume bars" → every candle gets a `volume` (low in phase 1,
  growing in phase 2, erratic-high in phase 3). The volume panel appears
  automatically.
- "'Retail Still Buying' annotation" → a `callout` on a phase-3 candle.
- "Smart money enters/exits" → the bands' `sublabel`s.
- The on-screen text "PRINCIPLE 3, THREE PHASES" → the chart `title` +
  `titleAccentWord`.

Full spec: **`examples/three-phases.json`**.

### The general mapping table

| Storyboard says…                        | Use…                                        |
|-----------------------------------------|---------------------------------------------|
| uptrend / downtrend / "the real trend"  | `trendArrow` (direction up/down)            |
| phase / zone / regime / "shaded area"   | `phaseBand` (contiguous bands tile cleanly) |
| pattern (harami, doji, hammer…)         | `zone` around the pattern candles           |
| engulfing pattern                       | `zone` + `bracket` ("body covers body")     |
| "buyers/sellers take control"           | `sideNote` to the right of the zone         |
| a single feature ("long wick", "gap")   | `callout` with `target` high/low/body       |
| "zoom out to reveal…"                   | `zoom` block + `annotationPhases`           |
| volume bars / "rising volume"           | `volume` on every candle (panel auto-adds)  |
| "dark background" / hero / broadcast    | `mode: "broadcastDark"`                     |
| on-screen title text                    | `title` + `titleAccentWord`                 |

## Workflow

1. **Read** `src/data/types.ts` (the schema) and skim
   `src/chart/annotations/Annotations.tsx` (so you know what each kind does).
2. **Author the spec** as `specs/<segment-slug>.json`. Get OHLC from the user's
   data/PDF — **do not invent prices.** If the segment is purely educational
   (illustrating a pattern shape, not a real instrument), synthesise candles
   that clearly show the pattern and say so in the subtitle.
3. **Choose the mode + size**: mode is `educationalWhite` (default — candles
   float on white, no axes, for pattern/term explainers) or `broadcastDark`
   (dark gradient + neon, only when the segment is explicitly a hero/broadcast
   moment). Set `width`/`height` for the segment's aspect ratio — default square
   1080×1080; use 1080×1350 or 1080×1920 if the segment calls for taller.
4. **Preview** in Remotion Studio while iterating:
   ```bash
   npm install            # first time only
   npm run studio         # opens the spec from examples; edit Root.tsx to load yours
   ```
   Or render a quick check (below).
5. **Render** for the pipeline:
   - **Frame sequence (JPG) — the primary output the engine ingests**, same as
     sector-wars `split_frames`:
     ```bash
     npx remotion render Chart out/<slug>/frame-%04d.jpeg \
       --sequence --image-format=jpeg --jpeg-quality=95 \
       --props=specs/<slug>.json
     ```
   - **Standalone MP4** (review / NLE only):
     ```bash
     npx remotion render Chart out/<slug>.mp4 --props=specs/<slug>.json
     ```
   `--props` must be a JSON file shaped `{ "spec": <ChartSpec> }` — see
   `scripts/render.sh` which wraps this and the `{spec:...}` envelope for you.
6. **Verify** (mandatory — this is where the old approach failed silently):
   - Open 2-3 rendered frames and LOOK. Confirm: no arrow crosses a candle body
     or wick; no two text labels overlap; no label is clipped at the frame edge;
     candles are fat and readable (8-12 for pattern charts).
   - If something's off, fix the **spec**, not pixels. Wrong candle count → edit
     `candles`. Label in an awkward spot → set `preferSides` on that annotation.
     A rule genuinely wrong for all charts → fix it once in the engine.

## Brand rules (enforced by `src/brand/tokens.ts`)

- **Colours** come only from the brand palette; bullish `#34A260`, bearish
  `#F03A68`, never swapped. Series/accent colours pull in order from `SERIES`.
- **Sora** is bundled in `public/fonts/` and loaded via `delayRender` so renders
  don't depend on a network fetch. Don't add Google-Fonts `<link>`s.
- **Educational charts have NO axes** — candles float on white, all context from
  candle shape + annotations. This is the default mode and the common case.
- **Watermark** (`share●market / A PhonePe Product`) renders top-right every
  frame. The title shows ONE accent word (`titleAccentWord`).
- **Currency** when shown: `₹`, Indian formatting (lakhs/crores).

## Output contract for the video engine

- **Frame sequence (JPG) is the primary, expected output** — it ingests exactly
  like the sector-wars engine's `split_frames`: zero-padded `frame-0001.jpeg …`
  loaded by the frame compositor. Render MP4 only for standalone review.
- **Canvas defaults to square 1080×1080** (the video is vertical, so a chart
  cut-in is square/squarish). The aspect ratio is **spec-driven** — set `width`
  and `height` in the spec per segment based on what the user/segment needs
  (1080×1080 square, 1080×1350 4:5, 1080×1920 full vertical). The plot insets
  and the label layout engine adapt automatically; you never re-tune anything.
- **30fps.** Duration is derived from the spec (sum of zoom holds + transitions,
  or 4s for static charts) so a segment's length always matches its animation.

## What NOT to do

- Don't write pixel coordinates anywhere in a spec.
- Don't hand-place labels or "nudge" them — that's the layout engine's job.
- Don't add new per-chart pixel rules to this file. Fix the engine once instead.
- Don't render tables or bar charts here — those belong to the sector-wars kit.
- Don't invent OHLC data for a real named instrument; use the user's numbers.

## File map

```
glossary-charts/
├── SKILL.md                     ← this file
├── package.json, tsconfig.json, remotion.config.ts
├── references/
│   └── patterns.md              ← MASTER pattern catalogue (50+, bias/structure/count)
├── public/fonts/                ← bundled Sora (Regular/SemiBold/Bold/ExtraBold)
├── src/
│   ├── index.ts, Root.tsx       ← Remotion entry + `Chart` and `Pattern` compositions
│   ├── brand/
│   │   ├── tokens.ts            ← colours, type, geometry constants (edit rules HERE)
│   │   ├── Brand.tsx            ← title / watermark / dot-grid
│   │   └── fonts.ts             ← deterministic Sora loading
│   ├── data/types.ts            ← ChartSpec + PatternProps schema (author against this)
│   ├── patterns/                ← the pattern brain (fast path)
│   │   ├── util.ts              ← seeded RNG, trend/segment builders, exact-count split
│   │   ├── micro.ts             ← 1–3 candle formations + the context assembler
│   │   ├── macro.ts             ← multi-bar chart structures (H&S, cup, triangles…)
│   │   └── index.ts             ← name/alias resolution + buildPatternSpec()
│   └── chart/
│       ├── scales.ts            ← index/price → pixel (pure)
│       ├── Candles.tsx          ← candle series renderer
│       ├── Volume.tsx           ← volume sub-panel (auto when candles have volume)
│       ├── BandFills.tsx        ← phase-band shading (behind candles)
│       ├── GridAxis.tsx         ← TradingView grid + right price scale (--tv)
│       ├── indicators.ts        ← pure SMA / Bollinger / RSI math
│       ├── IndicatorOverlays.tsx← MA + Bollinger overlays + legend (--indicators)
│       ├── RSI.tsx              ← RSI momentum sub-panel
│       ├── CandlestickChart.tsx ← top component (price/sub-panels, zoom, static, TV)
│       └── annotations/
│           ├── layout.ts        ← collision-aware label placement (the fix)
│           └── Annotations.tsx  ← arrows/zones/callouts/brackets/levels/band-labels
├── scripts/
│   ├── pattern.sh               ← pattern → STATIC image (the fast path)
│   └── render.sh                ← wraps remotion render + the {spec:...} envelope
└── examples/
    ├── three-trends.json        ← zoom-out reveal (worked example A)
    └── three-phases.json        ← phase bands + volume (worked example B)
```
