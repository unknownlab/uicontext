#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p dist
export NODE_ENV=production RN_GPUI_RENDERER=fabric
node_modules/.bin/react-native bundle --entry-file main.ts --config metro.config.mjs --dev false --platform desktop --max-workers 2 --assets-dest dist --bundle-output dist/index.bundle
"${HERMESC:?Set HERMESC to the matching Hermes compiler}" -O -w -emit-binary -out dist/index.hbc dist/index.bundle
