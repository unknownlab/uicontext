#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
hdiutil attach -readonly -nobrowse -mountpoint "$work/disk" "dist/uicontext-showcase-${1:-0.1.0-dev}-desktop-macos-arm64.dmg"
trap 'hdiutil detach "$work/disk" && rm -rf "$work"' EXIT
ditto "$work/disk/UiContext Showcase.app" "$work/Showcase.app"
hdiutil detach "$work/disk"
trap 'rm -rf "$work"' EXIT
codesign -dv --verbose=2 "$work/Showcase.app"
executable="$work/Showcase.app/Contents/MacOS/Showcase"
unset RN_GPUI_BUNDLE RN_GPUI_ASSETS_DIR RN_GPUI_TEST_DRIVER RN_GPUI_TEST_BUNDLE
(
  cd "$work"
  RN_GPUI_STARTUP_TRACE=1 RN_GPUI_SMOKE=1 RN_GPUI_SMOKE_TIMEOUT_MS=20000 "$executable" > startup.log 2>&1 || { tail -40 startup.log; exit 1; }
  grep -Fq 'Resources/index.bundle' startup.log
  grep -F 'RN_GPUI_SMOKE: first frame rendered' startup.log
)
node smoke.mjs "$executable"
