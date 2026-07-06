#!/usr/bin/env bash
# Render a Glossary chart segment.
#   ./scripts/render.sh specs/my-segment.json            -> MP4
#   ./scripts/render.sh specs/my-segment.json --sequence -> JPG frame sequence
#
# Wraps the spec file in the { "spec": ... } envelope Remotion expects on --props.
set -euo pipefail

SPEC="${1:?usage: render.sh <spec.json> [--sequence]}"
MODE="${2:-mp4}"
SLUG="$(basename "$SPEC" .json)"
TMP="$(mktemp).json"

node -e "const fs=require('fs');fs.writeFileSync('$TMP',JSON.stringify({spec:JSON.parse(fs.readFileSync('$SPEC','utf8'))}))"

mkdir -p out
if [ "$MODE" = "--sequence" ]; then
  mkdir -p "out/$SLUG"
  npx remotion render Chart "out/$SLUG/frame-%04d.jpeg" \
    --sequence --image-format=jpeg --jpeg-quality=95 --props="$TMP"
  echo "Frames -> out/$SLUG/"
else
  npx remotion render Chart "out/$SLUG.mp4" --props="$TMP"
  echo "Video -> out/$SLUG.mp4"
fi
rm -f "$TMP"
