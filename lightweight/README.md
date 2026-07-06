# Lightweight Charts renderer (TradingView, pixel-exact)

An **alternative** renderer that uses TradingView's own
[Lightweight Charts](https://tradingview.github.io/lightweight-charts/) (v5) to
produce a chart that looks exactly like TradingView — because it *is* their
engine. Use this when the request is "make it look exactly like TradingView";
use the main Remotion skill only when explicitly asked. Every candlestick
pattern chart is built here as an ANIMATED candle-by-candle forming reveal
(reference: `bollinger-squeeze-animated.html`) — not a static still.

## What's shown (a feature tour)

`chart.html` is a single self-contained file exercising the v5 feature set:

- **Candlestick series** (brand green/red) on the main pane
- **Multiple panes** (v5): price · volume · RSI, with stretch factors
- **Moving averages** — SMA(20) + EMA(50) line series overlaid on price
- **Bollinger Bands** — upper / lower / dashed-mid line series
- **Volume** histogram series, coloured by candle direction, on its own pane
- **RSI(14)** line on its own pane with 70 / 30 price-line guides
- **Price lines** — horizontal Support / Resistance with axis labels
- **Series markers** — BUY (lowest low) and SELL (highest high) arrows
- **Text watermark**, custom HTML **legend**, grid, crosshair, dated time scale,
  right price scale

All values are computed from a deterministic seeded dataset, so the render is
reproducible. Colours come from the share.market palette.

> **This is the DEFAULT approach for the skill** — always build new chart
> segments with the TradingView Lightweight Charts library here, unless the user
> explicitly asks for the Remotion path. No brand logo/title on generations.

## Pattern examples (LWC library)

> **🟢 MANDATORY: every candlestick pattern chart is an ANIMATED candle-by-candle
> forming reveal — never a static still.** Build on
> `bollinger-squeeze-animated.html` (and `cup-and-handle-animated.html`):
> `buildTickPath()` per candle + a `segs` frame timeline, `window.renderFrame` /
> `window.TOTAL_FRAMES` + `mp4.sh`. Ship both an annotated cut and a `-clean`
> plate. The static `.html` examples below are geometry references only — adapt
> them into the animated form, don't ship them as finished pattern stills.

- `support-resistance.html` — flat support/resistance band on an organic walk.
- `cup-and-handle.html` — **cup & handle breakout** (1080×1080). Rounded cup →
  low-volume handle drifting under the rim → breakout candle closing above the
  `Resistance` price line on **2× the 20-day average volume** (breakout bar
  highlighted bright green; dotted avg guide). `CUP` / `HANDLE` / `BREAKOUT`
  markers. Edit the `R` rim, the `LIP/CUP/HANDLE/BREAK` segment lengths, and the
  seed to retarget. Render: `./lightweight/render.sh cup-and-handle.html out/ch.png`.
- `cup-and-handle-animated.html` — the same chart **animated to MP4** (LWC,
  frame-driven). Candles reveal left→right, each one forms intrabar (tick by
  tick), volume grows with it, and the `BREAKOUT` marker lands once the 2×-volume
  breakout candle locks above resistance. 231 frames / 7.7s.
  `./lightweight/mp4.sh cup-and-handle-animated.html out/cup-and-handle.mp4`
- `bollinger-squeeze-animated.html` — **VO segment: the Bollinger "squeeze."**
  Calm market → Bollinger Bands (20,2) narrow (`SQUEEZE FORMING`, inward arrows, a
  big `?` = direction unknown) → sharp move → bands expand (`BIG MOVE INCOMING`,
  outward arrows). LWC candles + 3 band line series; arrows/labels/"?" drawn on a
  `#ov` canvas overlay positioned via the chart's `priceToCoordinate` /
  `timeToCoordinate`. Fixed y-scale so band width reads as real volatility, not
  zoom. 288 frames / 9.6s.
  `./lightweight/mp4.sh bollinger-squeeze-animated.html out/bollinger-squeeze.mp4`

## Options / derivatives explainers (calls, puts, expiry, decay, IV)

A family for **options term explainers** — call/put payoffs, premium, strike,
expiry, time decay, implied volatility. All LWC (line / area series) + a `#ov`
overlay canvas for the strike line, path arrows and the ₹ math, frame-driven for
MP4. **No brand chrome.** Edit the small inputs block at the top of each file
(`SPOT0` / `STRIKE` / `PREM` / `WIN` / `LOSE`, or `TV0` / `DAYS`) to retarget the
numbers — every label, axis tag and the on-screen math derive from them.

- `call-option-payoff-animated.html` — **the scenario template (candlesticks).**
  *"Nifty TRADING AT 24,000, buy a 24,200 Call for ₹100. Rises to 24,500 → worth
  ₹300, net +₹200. Stays below the strike → expires worthless, −₹100 only."* Real
  **candles** build to "now", then the two outcomes diverge as **dashed projection
  paths** (green up past the dashed `STRIKE` price line, red flat below it), each
  with an arrowhead. Carries a `NIFTY · TRADING AT ₹24,000` pill, a dated
  `EXPIRY · 4 Aug 2024` guide (the real `times[LAST]` date), `STRIKE PRICE`,
  `PREMIUM PAID`, and two result cards (`₹300 − ₹100 = +₹200 NET PROFIT` green /
  `−₹100 LOSS ONLY` red). **Paced to the VO — one beat per sentence, profit story
  fully then loss story (the two paths never grow together):** candles → strike +
  premium → green path + `Option value ₹300` → profit card → red path + `Expires
  worthless` → loss card. 630 frames / 21s; retime via the `B1..B6` frame-length
  block. Lay the narration straight over it.
  - **`call-option-payoff-clean.html`** — same animation + identical VO pacing but
    **no text annotations** (no pills / cards / value tags / arrowheads); only the
    candles, a dashed strike level, a dashed expiry guide, and the two coloured
    paths. A clean plate for editors who add their own callouts in post.
    `./lightweight/mp4.sh call-option-payoff-clean.html out/call-clean.mp4`
- `put-option-payoff-animated.html` / `put-option-payoff-clean.html` — **the put
  mirror.** *"Nifty at 24,000, buy a 23,800 Put for ₹100. Falls to 23,500 → worth
  ₹300, net +₹200. Stays above the strike → worthless, −₹100 only."* Same VO-paced
  6-beat structure as the call, mirrored: strike sits **below** spot, the **green
  profit path falls** (a put gains as price drops — colour is P&L, not direction),
  the **red loss path stays flat above** the strike. `VALUE = STRIKE − spot`.
  `./lightweight/mp4.sh put-option-payoff-animated.html out/put-option.mp4`
  `./lightweight/mp4.sh put-option-payoff-clean.html out/put-clean.mp4`
- `call-option-land-analogy.html` — **concept analogy (pure canvas, NOT a chart).**
  The property-token story for a call: *"spot a plot for 50L, pay a 1L fee to lock
  the price, 3 months on it's 60L → buy at 50, +9L profit; if it falls, walk away,
  lose only the 1L fee."* 7 VO-paced scenes (land + ₹50L tag → expect-rise arrow →
  coin slides buyer→owner + `FEE LOCKED IN` → calendar flip to ₹60L → `₹60 − ₹50 −
  ₹1 = ₹9 LAKHS` → `₹1 LAKH` / `MAXIMUM LOSS FIXED` → `PROFIT PATH` vs `LOSS PATH`
  bars + `THIS IS A CALL OPTION`). No LWC — iconography (isometric plot, coin,
  calendar, people, bars) on a frame-driven `<canvas>` with the brand palette.
  850 frames / 28s. Use this style for **any term whose best explanation is an
  everyday analogy, not market data**; retime via the `S1..S7` block.
  `./lightweight/mp4.sh call-option-land-analogy.html out/land-analogy.mp4`
  - `call-option-land-analogy-clean.html` — clean plate: same scenes/pacing, **no
    text** (blank tag + calendar, unlabeled payoff bars), icons + motion only.
    Sparser than a chart clean plate since an analogy's text carries most meaning —
    gives editors the beat structure to caption.
    `./lightweight/mp4.sh call-option-land-analogy-clean.html out/land-analogy-clean.mp4`
- `put-option-farmer-analogy.html` / `put-option-farmer-analogy-clean.html` — **the
  put analogy (canvas).** Wheat-farmer hedge: *"100kg @ ₹300 = ₹30,000; pay a trader
  ₹1,000 to lock ₹300/kg; price crashes to ₹200 → trader still buys at ₹300, you save
  ₹10,000 − ₹1,000 = ₹9,000; if prices rise, sell in the market, lose only the
  ₹1,000."* Same 7-scene `S1..S7` structure as the call land-analogy, mirrored for
  **downside protection** (golden wheat field, red down-arrow, price-crash tag,
  `PROTECTED PATH` vs `LOSS PATH` bars, `A PUT OPTION`). Clean plate = icons + motion
  only.
  `./lightweight/mp4.sh put-option-farmer-analogy.html out/put-farmer.mp4`
  `./lightweight/mp4.sh put-option-farmer-analogy-clean.html out/put-farmer-clean.mp4`
- `call-option-summary.html` — **one-line summary card (canvas, NOT a chart).** Bold
  title `CALL OPTION = MARKET GOES UP · DOWNSIDE CAPPED FROM DAY ONE`, a tall green
  `UNLIMITED UPSIDE` arrow vs a hard red `MAXIMUM LOSS = PREMIUM PAID` floor —
  pure asymmetry contrast. ~10s. Use for a crisp definition/recap beat.
  `./lightweight/mp4.sh call-option-summary.html out/call-summary.mp4`
- `put-option-summary.html` — **put one-line summary card (mirror of the call).** Bold
  `PUT OPTION = MARKET GOES DOWN · DOWNSIDE CAPPED FROM DAY ONE`, a red hard cap line
  `MAXIMUM LOSS = PREMIUM PAID` on top, a green arrow plunging **down** =
  `PROFIT IF MARKET FALLS`. ~10s.
  `./lightweight/mp4.sh put-option-summary.html out/put-summary.mp4`
- `call-option-payoff-diagram.html` — **the hockey-stick payoff (canvas, NOT a price
  chart).** P&L vs Nifty at expiry, modelled on the classic broker diagram: flat RED
  capped-loss tail + a dashed `MAX LOSS −₹100` arrow, kink at the strike, rise to the
  break-even ₹24,300 zero-cross, then a GREEN ray shooting off the top-right =
  `MAX PROFIT UNLIMITED`. This is the most *accurate* picture of the call's asymmetry
  (capped loss / unbounded gain). Frame-driven: still = full diagram, MP4 = left→right
  reveal. Edit `STRIKE`/`PREM` (break-even auto = strike+premium).
  `./lightweight/mp4.sh call-option-payoff-diagram.html out/call-payoff-diagram.mp4`
  - `call-option-payoff-diagram-clean.html` — clean plate: same hockey-stick geometry
    + reveal, no text (axes, ticks, red/green payoff line, both arrows only).
    `./lightweight/mp4.sh call-option-payoff-diagram-clean.html out/call-payoff-diagram-clean.mp4`
- `put-option-payoff-diagram.html` — **the put hockey-stick (call diagram mirrored).**
  P&L vs Nifty at expiry: flat RED capped-loss tail on the **right** + `−₹100 MAX LOSS`,
  kink at strike ₹23,800, red rise **leftward** to break-even ₹23,700 (strike − premium),
  GREEN ray up-**left** = `PROFIT RISES AS NIFTY FALLS`. (Labelled "rises", not
  "unlimited" — a put's profit is capped at strike−premium since price can't go below 0.)
  Frame-driven (still + reveal MP4). Edit `STRIKE`/`PREM`.
  `./lightweight/mp4.sh put-option-payoff-diagram.html out/put-payoff-diagram.mp4`
  - `put-option-payoff-diagram-clean.html` — clean plate: same mirrored geometry +
    reveal, no text.
    `./lightweight/mp4.sh put-option-payoff-diagram-clean.html out/put-payoff-diagram-clean.mp4`
  `./lightweight/mp4.sh call-option-payoff-animated.html out/call-option.mp4`
  — **Trading-at + expiry date are required furniture**: the `TRADING AT` pill and
  the dated `EXPIRY` guide are part of the template. Candlesticks are the default
  (easier for a layman to read price than a bare line); the hypothetical outcomes
  stay dashed lines because they are *possibilities*, not printed bars.
- `option-time-decay-animated.html` — **time decay / theta.** An ATM option's
  premium (purple area) melts on a √(time-left) curve — slow early, **off a
  cliff into expiry** (₹120 → ₹0). Milestone dots (`30 / 15 / 5 days left`),
  `Slow decay early` then `Decay accelerates` (red down-arrow), `EXPIRY · time
  value ₹0`. 264 frames / 8.8s.
  `./lightweight/mp4.sh option-time-decay-animated.html out/decay.mp4`

**Adapt the scenario file for the other lessons — don't hand-roll a new one:**

- **Put option** — same template, flipped: set the profit branch *below* the
  strike and the loss branch flat *above* it; `VALUE = STRIKE − spot`. Swap the
  card copy (a put gains as price falls). Strike line + premium are identical.
- **Expiry / moneyness** — the fork *is* expiry. Point a branch to land on either
  side of the `STRIKE` line to show ITM (intrinsic value) vs OTM (worthless). The
  `EXPIRY` guide and dashed strike line already carry the idea.
- **Implied volatility (IV)** — IV widens the *range of where price could land*.
  Reuse `bollinger-squeeze-animated.html` (it already animates a volatility
  cone narrowing/expanding): relabel the bands as a **high-IV vs low-IV premium
  cone**, or fork into wide green/red branches off the spot to show a fat IV
  premium vs a thin one. Same overlay-coordinate machinery.

## Premium = intrinsic + time value (theta) explainers

Canvas concept animations, each annotated + `-clean` plate (white bg, integer prices).
Built from a storyboard table (rows with `Graph/Data Inputs` filled):

- `pv-intrinsic-value.html` (row 2) — premium bar splits, INTRINSIC (green) lit / TIME (blue) dimmed.
- `pv-intrinsic-chart.html` (row 3) — Nifty 22,000 / strike 21,800 / 200-pt green gap = intrinsic 200.
- `pv-otm-zero-intrinsic.html` (row 4) — spot below strike → intrinsic = 0.
- `pv-time-value.html` (row 5) — same bar, TIME (blue) lit / intrinsic dimmed.
- `pv-time-value-drivers.html` (row 6) — more days + higher volatility → more time value.
- `pv-theta-daily-decay.html` (row 8) — flat price, time-value bars shrink every day (theta).
- `pv-theta-accelerates.html` (row 9) — decay curve gentle → steep red in the final days.
- `pv-buyer-two-battles.html` (row 10) — direction gate + time gate, both must align.
- `pv-seller-benefits.html` (row 11) — flat price, seller P&L staircases up daily.

Each: `./lightweight/mp4.sh <file>.html out/<file>.mp4` (+ the `-clean` variant).

## Open Interest (OI) explainers

- `oi-price-vs-oi-scenarios.html` — two stacked panels (price top, OI bottom), two
  scenarios in sequence: price ↑ + OI ↑ = `FRESH LONGS BUILDING` (green), then OI
  redraws down → price ↑ + OI ↓ = `SHORT COVERING` (amber). Canvas line charts.
  `./lightweight/mp4.sh oi-price-vs-oi-scenarios.html out/oi-scenarios.mp4`
  (clean plate: `oi-price-vs-oi-scenarios-clean.html`)
- `oi-price-alone-vs-price-oi.html` — side-by-side: left price-only (`INCOMPLETE
  PICTURE`) vs right price + OI (`FULLER PICTURE`). `OI adds the context price alone
  cannot give.`
  `./lightweight/mp4.sh oi-price-alone-vs-price-oi.html out/oi-compare.mp4`
  (clean plate: `oi-price-alone-vs-price-oi-clean.html`)

Price = **candlesticks** (realistic mixed red/green netting into the trend), OI =
**volume-style bars coloured by change** (rising = green, falling = red) — standard
NSE convention. Every OI segment ships an annotated cut + a `-clean` plate.

## Option buyer vs seller (risk asymmetry)

Bar/contrast concept animations (canvas), each with an annotated cut + a `-clean` plate.
Built from a storyboard table (rows with `Graph/Data Inputs` filled):

- `bs-risk-asymmetry.html` (row 1, dark bg) — BUYER loss capped at 100% of premium (hard
  floor) vs SELLER loss breaking off the bottom edge (uncapped).
- `bs-buyer-unlimited-profit.html` (row 4) — green profit bar from the premium line up + arrow off-top.
- `bs-seller-uncapped-loss.html` (row 7) — small green premium received, red loss bar plunging off-bottom.
- `bs-seller-one-bad-trade.html` (row 9) — many small green premium bars, one big red loss wipes them.
- `bs-buyer-one-big-win.html` (row 10) — many small red losses, one big green win towers.
- `bs-profiles-compare.html` (row 11) — BUYER vs SELLER profile columns, equal weight, no winner.

Each: `./lightweight/mp4.sh <file>.html out/<file>.mp4` (+ the `-clean` variant).

## Animated tick-by-tick formations (canvas)

A second style lives here: **self-contained canvas animations that build each
candle live, tick by tick** (like a real-time chart printing the bar), pause,
then reveal the annotation. Pure `<canvas>` + brand palette, 1080×1080, looping.
Open in a browser and **screen-record** for the actual video clip; the PNG path
gives a single held-end-state frame.

- `evening-star-live.html` — the **template** animation: a 3-candle Evening Star
  with a highlighted GAP-UP zone. Copy it as the starting point for any new
  live-formation segment.
- `breakout-volume.html` — **VO segment: "Breakout + High Volume = Confirmed
  Move."** Top panel: candles tap a flat **RESISTANCE** line, then a long green
  **breakout** candle closes well above it (down-arrow + `CLOSE ABOVE
  RESISTANCE`). Bottom panel: volume bars with a dotted **20-day average** line;
  the breakout bar prints **2× average**, highlighted bright green with a `2× AVG`
  bracket. Bottom pill: `BREAKOUT + HIGH VOLUME = CONFIRMED`. Edit the `CANDLES`
  array (`o/h/l/c/v`, `breakout:true` on the last) + `R`/`AVG` to retarget.

Append `?still=1` to a live file to draw the final held frame deterministically
(used by `render.sh` for screenshots).

### Hard rule — NO brand chrome on these generations

**Never add a title/heading or the share●market brand logo/watermark to these
lightweight animation generations.** The full canvas is the chart (grid +
resistance + candles + volume + the segment's own labels/pill). Branding is
added later in final assembly, not here. Do not re-introduce a `drawHeader`,
title text, or watermark.

### MP4 export (deterministic, recommended)

The live files are **frame-driven**: they expose `window.TOTAL_FRAMES` and
`window.renderFrame(n)`, so a clean MP4 is captured frame-by-frame (no screen
recording, no wall-clock jitter):

```bash
npm i -D playwright            # one time; uses system Chrome, no browser download
./lightweight/mp4.sh                                   # -> out/breakout-volume.mp4 (7.3s, 1080×1080, 30fps)
./lightweight/mp4.sh breakout-volume.html out/bo.mp4
```

`mp4.sh` runs `capture.js` (Playwright → `out/<name>.frames/frame-%04d.png`) then
`ffmpeg` (h264 / yuv420p). The PNG frames also drop straight into the video
engine's frame ingest. Needs `ffmpeg` on PATH.

To make any new live animation MP4-able, drive its timeline from a frame index
and expose `window.TOTAL_FRAMES` + `window.renderFrame(n)` (see the bottom of
`breakout-volume.html` for the pattern).

## Render

```bash
./lightweight/render.sh                                  # -> out/lightweight.png (chart.html)
./lightweight/render.sh breakout-volume.html out/bo.png  # any HTML in this folder (still frame)
./lightweight/render.sh evening-star-live.html out/es.png
```

Needs Chrome/Chromium + internet (lib + font load from CDN). To preview/record
the animation live, just open the `.html` in a browser.

## Make it yours

- Swap the `genData(...)` call for real OHLCV (`{time, open, high, low, close, volume}`).
  `time` is `'YYYY-MM-DD'` or a UNIX timestamp.
- Toggle features by commenting out their block.
- For a fully offline / repeatable build, download
  `lightweight-charts.standalone.production.js` and the Sora font into this
  folder and point the two `<script>` / `<link>` tags at the local files.
