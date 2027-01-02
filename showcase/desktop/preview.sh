#!/usr/bin/env bash
# Build the driver-free 0.2.0 preview in an isolated archive of the release commit.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
[[ $(uname -sm) == 'Darwin arm64' ]]
: "${JSI:?Matching prebuilt libjsi.dylib}" "${NOTICES:?Reviewed third-party license inventory}"
work=$(mktemp -d /tmp/uicontext-preview.XXXXXXXX)
trap 'rm -rf "$work"' EXIT
work=$(cd "$work" && pwd -P)
git archive HEAD src examples/terminal showcase/shared showcase/desktop LICENSE | tar -xf - -C "$work"
mkdir -p showcase/desktop/dist
out=$PWD/showcase/desktop/dist
cd "$work/showcase/desktop"
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$work/target}"
export RUSTFLAGS="--remap-path-prefix=$HOME=/builder --remap-path-prefix=$work=/source"
export CXXFLAGS="-ffile-prefix-map=$HOME=/builder -ffile-prefix-map=$work=/source" CFLAGS="-ffile-prefix-map=$HOME=/builder -ffile-prefix-map=$work=/source"
export CARGO_PROFILE_RELEASE_LTO=off CARGO_PROFILE_RELEASE_CODEGEN_UNITS=16 CARGO_PROFILE_RELEASE_DEBUG=0 CARGO_PROFILE_RELEASE_OPT_LEVEL=1
export RN_GPUI_RENDERER=fabric
unset APPLE_SIGNING_IDENTITY RN_GPUI_TEST_DRIVER RN_GPUI_BUNDLE
node -e 'const fs=require("node:fs"),pkg=JSON.parse(fs.readFileSync("package.json")); delete pkg.type;pkg.version="0.1.0";fs.writeFileSync("package.json",JSON.stringify(pkg))'
bun install --ignore-scripts --frozen-lockfile
# NativeMetro resolves imports from the shared source tree before Metro runs.
ln -s "$PWD/node_modules" "$work/node_modules"
mkdir desktop dist
cp Cargo.lock desktop/
printf '%s\n' '{"name":"Showcase","displayName":"UiContext Showcase"}' > app.json
printf '%s\n' '{"identifier":"io.unknownlab.uicontext.showcase","productName":"UiContext Showcase","renderer":"fabric","icon":"assets/icon.png","bundle":{"targets":"all"}}' > desktop/desktop.json
printf '%s\n' 'module.exports = import("../metro.config.mjs").then(m=>m.default)' > desktop/metro.config.js
printf '%s\n' 'import "./main.ts"' > index.ts
mv babel.config.cjs babel.config.js
node_modules/.bin/react-native init-desktop --skip-install
node_modules/.bin/react-native run-desktop --release --renderer fabric --no-launch
cmp Cargo.lock desktop/Cargo.lock
hermes=$PWD/node_modules/@react-native-gpui/hermes/bin/darwin-arm64
(cd desktop/build && "$hermes/hermesc" -O -w -emit-binary -out ../../dist/index.hbc index.bundle)
export GPUI="$CARGO_TARGET_DIR/release/react-native-gpui-uicontext-showcase" HERMES="$hermes/release/libhermesvm.dylib"
bash mac.sh 0.2.0
cp dist/*.dmg "$out/"
