#!/usr/bin/env bash
# Render a named candlestick pattern as a STATIC image (the common case for a
# video editor dropping a chart still into a segment).
#
#   ./scripts/pattern.sh bullish_harami 7          -> out/bullish_harami.png  (7 candles)
#   ./scripts/pattern.sh "shooting star"           -> out/shooting_star.png   (default count)
#   ./scripts/pattern.sh head_and_shoulders 40 --dark
#   ./scripts/pattern.sh doji 9 --jpeg             -> out/doji.jpg
#   ./scripts/pattern.sh bull_flag 22 --seq        -> out/bull_flag/frame-0001.jpeg (sequence)
#   ./scripts/pattern.sh hammer 8 --annotate       -> with labels/arrows/zones
#
# The candle count is honoured EXACTLY (down to the pattern's structural minimum).
# Annotations are OFF by default — pass --annotate to add labels/arrows/markup.
# Brand colours + background come from the chosen mode; default is educationalWhite.
set -euo pipefail

PATTERN="${1:?usage: pattern.sh <pattern> [candleCount] [--dark] [--jpeg] [--seq] [--annotate] [--seed=N]}"
shift || true

COUNT=0
MODE="educationalWhite"
FMT="png"
SEQ=0
SEED=7
ANNOTATE=false
TV=false
INDICATORS=false
REALISTIC=true
for a in "$@"; do
  case "$a" in
    --dark)                              MODE="broadcastDark" ;;
    --jpeg|--jpg)                        FMT="jpeg" ;;
    --seq|--sequence)                    SEQ=1 ;;
    --annotate|--annotations)            ANNOTATE=true ;;
    --tv|--tradingview|--chart-only)     TV=true ;;
    --indicators|--ta)                   INDICATORS=true ;;
    --ideal|--clean|--textbook)          REALISTIC=false ;;
    --seed=*)                            SEED="${a#*=}" ;;
    *) if [[ "$a" =~ ^[0-9]+$ ]]; then COUNT="$a"; fi ;;
  esac
done

SLUG="$(echo "$PATTERN" | tr '[:upper:] ' '[:lower:]_')"
mkdir -p out

TMP="$(mktemp).json"
printf '{"pattern":"%s","candleCount":%s,"mode":"%s","seed":%s,"annotate":%s,"tradingView":%s,"indicators":%s,"realistic":%s}' "$PATTERN" "$COUNT" "$MODE" "$SEED" "$ANNOTATE" "$TV" "$INDICATORS" "$REALISTIC" > "$TMP"

if [ "$SEQ" = "1" ]; then
  mkdir -p "out/$SLUG"
  npx remotion render Pattern "out/$SLUG/frame-%04d.jpeg" \
    --sequence --image-format=jpeg --jpeg-quality=95 --props="$TMP"
  echo "Frames -> out/$SLUG/"
else
  EXT="$FMT"; [ "$FMT" = "jpeg" ] && EXT="jpg"
  npx remotion still Pattern "out/$SLUG.$EXT" --image-format="$FMT" --props="$TMP"
  echo "Still -> out/$SLUG.$EXT"
fi
rm -f "$TMP"
