#!/usr/bin/env bash
# Render ui/icons/icon-{16,32,48,128}.png from the logo SVGs with headless Chrome (transparent
# background), on macOS. Run node dev/export-icons.mjs first if the logo changed.
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for size in 16 32 48 128; do
  svg=ui/icons/logo.svg
  [ "$size" -le 32 ] && svg=ui/icons/logo-small.svg
  # The SVG inline in a page (an <img> may not be loaded before the screenshot); Chrome draws at least 500 px wide, so the PNG is cropped after
  { printf '<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block;margin:1px;width:%spx;height:%spx}</style>' "$size" "$size"
    cat "$svg"; } > "$tmp/icon.html"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --default-background-color=00000000 --window-size=500,500 \
    --screenshot="$tmp/full.png" "file://$tmp/icon.html" >/dev/null 2>&1
  # sips treats an offset of 0 0 as "centre", so the icon sits 1 px in and is cropped from 1 1
  sips --cropToHeightWidth "$size" "$size" --cropOffset 1 1 "$tmp/full.png" --out "ui/icons/icon-$size.png" >/dev/null
  echo "ui/icons/icon-$size.png"
done
