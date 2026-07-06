#!/usr/bin/env bash
# Render a frame-driven lightweight animation to a clean MP4.
#
#   ./lightweight/mp4.sh                                   -> out/breakout-volume.mp4
#   ./lightweight/mp4.sh breakout-volume.html out/bo.mp4
#   FPS=30 ./lightweight/mp4.sh evening-star-live.html out/es.mp4   # (needs frame-driven HTML)
#
# Pipeline: Playwright screenshots every deterministic frame (1080×1080) ->
# ffmpeg encodes h264/yuv420p. The PNG frames are left in <out>.frames/ and also
# drop straight into the video engine's frame ingest.
#
# Needs: Google Chrome, `npm i -D playwright` (uses system Chrome, no download),
# and ffmpeg on PATH.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"

HTML="${1:-breakout-volume.html}"
OUT="${2:-out/${HTML%.html}.mp4}"
FPS="${FPS:-30}"
FRAMES="${OUT%.mp4}.frames"

mkdir -p "$(dirname "$OUT")"

# ensure Playwright is present (it has gone missing from node_modules before)
if [ ! -d "$ROOT/node_modules/playwright" ]; then
  echo "Installing playwright…"; ( cd "$ROOT" && npm i -D playwright >/dev/null 2>&1 )
fi

node "$HERE/capture.js" "$HTML" "$FRAMES"

ffmpeg -y -framerate "$FPS" -i "$FRAMES/frame-%04d.png" \
  -c:v libx264 -pix_fmt yuv420p -crf 18 -movflags +faststart "$OUT"
echo "Saved -> $OUT"
