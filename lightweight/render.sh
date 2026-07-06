#!/usr/bin/env bash
# Render a lightweight HTML chart/animation to a PNG via headless Chrome.
#
#   ./lightweight/render.sh                                  -> out/lightweight.png (chart.html)
#   ./lightweight/render.sh out/tv.png                       -> chart.html to a custom path
#   ./lightweight/render.sh breakout-volume.html out/bo.png  -> any HTML in this folder
#   ./lightweight/render.sh evening-star-live.html out/es.png
#   CHROME="/path/to/chrome" BUDGET=9000 ./lightweight/render.sh ...
#
# For the ANIMATED files (breakout-volume, evening-star-live) the PNG is a single
# frame; bump BUDGET (virtual-time ms) so the capture lands on the held end state,
# or just open the file in a browser / screen-record it for the actual video.
#
# Needs Google Chrome / Chromium and internet (chart lib + Sora load from a CDN).
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"

# First positional arg ending in .html selects the source file.
HTML="$HERE/chart.html"
if [[ "${1:-}" == *.html ]]; then
  case "$1" in /*) HTML="$1";; *) HTML="$HERE/$1";; esac
  shift
fi

OUT="${1:-out/lightweight.png}"
mkdir -p "$(dirname "$OUT")"

CHROME="${CHROME:-}"
if [ -z "$CHROME" ]; then
  for c in google-chrome google-chrome-stable chromium chromium-browser \
           "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
           "/Applications/Chromium.app/Contents/MacOS/Chromium"; do
    if command -v "$c" >/dev/null 2>&1 || [ -x "$c" ]; then CHROME="$c"; break; fi
  done
fi
[ -n "$CHROME" ] || { echo "No Chrome/Chromium found. Set CHROME=/path/to/chrome"; exit 1; }

"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --window-size="${WIN:-1080,1080}" --virtual-time-budget="${BUDGET:-9000}" \
  --screenshot="$OUT" "file://$HTML?still=1"
echo "Saved -> $OUT"
