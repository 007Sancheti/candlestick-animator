# Pattern catalogue — the skill's master knowledge

This is the canonical list of every pattern the generator can draw, what each
one *means*, how many candles it needs, and how to ask for it. The builders that
encode this live in `src/patterns/` (`micro.ts` = 1–3 candle formations,
`macro.ts` = multi-bar chart structures, `index.ts` = name resolution).

> **Golden rule — the count is honoured.** Ask for `N` candles and you get
> exactly `N`. For a micro pattern the formation is its *core* (1, 2 or 3
> candles) and the rest is context (a set-up trend before, a resolution after),
> so "bullish harami, 7 candles" = a 2-candle harami inside 5 context candles =
> 7 total. The only floor is the structural minimum (you cannot draw a 2-candle
> harami in 1 candle — it clamps up to 2). Macro patterns scale their shape
> across whatever `N` you give (more candles = smoother shape).

## How to ask for one

```bash
./scripts/pattern.sh <pattern> [candleCount] [--dark] [--jpeg] [--seq] [--seed=N]
```

`<pattern>` accepts the id (`bullish_harami`), spaced text (`"bullish harami"`),
or a common alias (`harami`, `engulfing`, `hs`, `cup`…). Names are matched
loosely (case / spaces / dashes / a trailing "pattern" all ignored). Default
background is `educationalWhite` (candles on white, no axes); `--dark` switches
to `broadcastDark` (the neon hero look). **Both modes use only brand colours —
bullish `#34A260` green, bearish `#F03A68` red — never anything else.**

---

## Single-candle patterns (core = 1)

| id | bias | structure | reads as |
|----|------|-----------|----------|
| `doji` | neutral | open ≈ close, wicks both sides | indecision; trend may pause/turn |
| `long_legged_doji` | neutral | tiny body, long wicks both ways | violent indecision, wide range |
| `dragonfly_doji` | bullish | open = close at the top, long lower wick | sellers rejected, after a fall |
| `gravestone_doji` | bearish | open = close at the bottom, long upper wick | buyers rejected, after a rally |
| `hammer` | bullish | small body at top, long lower wick, after a downtrend | buyers reclaim the lows |
| `inverted_hammer` | bullish | small body at bottom, long upper wick, after a downtrend | buyers probe higher |
| `hanging_man` | bearish | hammer shape after an *uptrend* | late intraday sell-off warns of a top |
| `shooting_star` | bearish | small body at bottom, long upper wick, after an uptrend | sellers reject the highs |
| `bullish_marubozu` | bullish | full green body, no wicks | total buyer conviction open-to-close |
| `bearish_marubozu` | bearish | full red body, no wicks | total seller conviction open-to-close |
| `spinning_top` | neutral | small body, moderate wicks both sides | buyers and sellers cancel out |

The doji family differs only in where the body sits: middle (`doji` /
`long_legged_doji`), top (`dragonfly`), bottom (`gravestone`). Hammer vs hanging
man, and inverted hammer vs shooting star, are the **same candle shape** — the
trend they appear in flips the meaning, which is why the generator always draws
the correct set-up trend before the candle.

## Two-candle patterns (core = 2)

| id | bias | structure | reads as |
|----|------|-----------|----------|
| `bullish_harami` | bullish | small green inside a large prior red body | downtrend losing force |
| `bearish_harami` | bearish | small red inside a large prior green body | uptrend losing force |
| `bullish_harami_cross` | bullish | red body then a **doji** inside it | stronger harami (doji = exhaustion) |
| `bearish_harami_cross` | bearish | green body then a **doji** inside it | stronger harami |
| `bullish_engulfing` | bullish | green body fully covers prior red body | demand overwhelms supply |
| `bearish_engulfing` | bearish | red body fully covers prior green body | supply overwhelms demand |
| `piercing_line` | bullish | gap-down red, then green closes **above the 50% midpoint** of the red | failed breakdown |
| `dark_cloud_cover` | bearish | gap-up green, then red closes **below the 50% midpoint** of the green | failed breakout |
| `tweezer_top` | bearish | two candles reject the **same high** | buyers fail twice at a level |
| `tweezer_bottom` | bullish | two candles defend the **same low** | sellers fail twice at a level |
| `bullish_kicker` | bullish | red, then a green that **gaps above** the prior open | violent sentiment flip |
| `bearish_kicker` | bearish | green, then a red that **gaps below** the prior open | violent sentiment flip |

`harami` is "inside" (the second body is contained); `engulfing` is "outside"
(the second body contains the first) — they are mirror logic. Piercing /
dark-cloud are the "halfway" cousins: the second candle only reclaims past the
*midpoint* of the first body (the generator draws a `level` line at that 50%
mark). Kickers are the most violent — a gap with no overlap between the bodies.

## Three-candle patterns (core = 3)

| id | bias | structure | reads as |
|----|------|-----------|----------|
| `morning_star` | bullish | long red → small star (gap down) → strong green back up | bottom reversal |
| `evening_star` | bearish | long green → small star (gap up) → strong red back down | top reversal |
| `morning_doji_star` | bullish | morning star whose middle candle is a doji | sharper bottom |
| `evening_doji_star` | bearish | evening star whose middle candle is a doji | sharper top |
| `three_white_soldiers` | bullish | three rising green candles, each opens inside, closes higher | decisive reversal up |
| `three_black_crows` | bearish | three falling red candles, each opens inside, closes lower | decisive reversal down |
| `three_inside_up` | bullish | bullish harami + a third green candle confirming above the mother | confirmed reversal |
| `three_inside_down` | bearish | bearish harami + a third red candle confirming below the mother | confirmed reversal |
| `three_outside_up` | bullish | bullish engulfing + a third green candle pushing higher | confirmed reversal |
| `three_outside_down` | bearish | bearish engulfing + a third red candle pushing lower | confirmed reversal |
| `abandoned_baby_bullish` | bullish | long red → gapped-away doji **isolated on both sides** → gapped-up green | rare, strong bottom |
| `abandoned_baby_bearish` | bearish | long green → gapped-away doji isolated on both sides → gapped-down red | rare, strong top |

The "three inside" / "three outside" families are just a 2-candle pattern
(harami / engulfing) plus a confirmation candle — that's why the generator draws
the inner pattern with a bracket and labels the third candle "confirmation".

## Multi-bar chart patterns (drawn across many candles)

These have no fixed core; the shape is laid across the requested `N` (default in
brackets). Give them room — 24–40 candles read best.

| id | bias | structure | reads as |
|----|------|-----------|----------|
| `uptrend` (26) | bullish | higher highs + higher lows | bulls in control |
| `downtrend` (26) | bearish | lower highs + lower lows | bears in control |
| `sideways` (30) | neutral | oscillation between support & resistance | range / no trend |
| `head_and_shoulders` (32) | bearish | left shoulder, higher head, right shoulder, neckline break | major top reversal |
| `inverse_head_and_shoulders` (32) | bullish | mirror of H&S below a neckline | major bottom reversal |
| `double_top` (26) | bearish | two equal highs ("M") then breakdown | reversal at resistance |
| `double_bottom` (26) | bullish | two equal lows ("W") then breakout | reversal at support |
| `triple_top` (32) | bearish | three rejections at one level | strong resistance |
| `triple_bottom` (32) | bullish | three defences of one level | strong support |
| `cup_and_handle` (30) | bullish | rounded base, then a small consolidation, then breakout | continuation |
| `ascending_triangle` (26) | bullish | flat resistance, rising lows | continuation up |
| `descending_triangle` (26) | bearish | flat support, falling highs | continuation down |
| `symmetrical_triangle` (26) | neutral | converging highs and lows (also `pennant`) | coil before a break |
| `bull_flag` (22) | bullish | sharp pole, tight downward drift, breakout | continuation |
| `bear_flag` (22) | bearish | sharp drop, tight upward drift, breakdown | continuation |
| `rising_wedge` (26) | bearish | converging **upward** slopes | momentum fading |
| `falling_wedge` (26) | bullish | converging **downward** slopes | selling fading |
| `rounding_bottom` (34) | bullish | slow U-shaped base (also `saucer`) | gradual sellers→buyers shift |
| `range_breakout` (26) | bullish | tight range, then a candle **gaps up clear of resistance** (also `breakout`, `gap_up`) | demand overwhelms the level |
| `range_breakdown` (26) | bearish | tight range, then a candle **gaps down clear of support** (also `breakdown`, `gap_down`) | supply overwhelms the level |

The generator places the structural annotations automatically: necklines and
support/resistance as horizontal `level` lines, shoulders/tops/bottoms as
callouts, the breakout/breakdown as a trend arrow, consolidation areas (handle,
flag) as dashed zones.

---

## Picking a candle count

- **Pattern explainer (single formation):** the default (≈ core + 6) is good;
  bump to 8–12 for a roomier set-up trend. The pattern stays crisp because the
  context candles are deliberately gentle.
- **Chart structure (H&S, cup, triangles…):** 24–40. Below ~16 the shape gets
  cramped; the builder still honours the exact number, it just has less room.
- **"Exactly N":** whatever the storyboard/VO says. If the editor says "show a
  bullish engulfing with 5 candles," pass `5` and the chart has 5 candles.

## Adding or tuning a pattern

1. **Micro** (1–3 candle): add a `MicroSpec` to the `MICRO` array in
   `micro.ts` — declare `coreLen`, the set-up/resolution directions, a `core()`
   that returns exactly `coreLen` candles, and an `annotate(pi)` that labels
   them (indices are relative to `pi`, the first core candle).
2. **Macro** (multi-bar): add a builder + a `MACRO` entry in `macro.ts`. Use
   `splitCounts(N, weights, mins)` so segment lengths always sum to exactly `N`,
   or loop `N` times for a curve (see `triangleBuild` / `roundingBottomBuild`).
3. Add any aliases to `ALIASES` in `index.ts`.
4. Never hard-code a colour or a pixel — emit annotations by candle index and
   let the engine place them (that is the whole point of this skill).
