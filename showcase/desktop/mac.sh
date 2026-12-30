#!/usr/bin/env bash
# Internal arm64 builds only. Re-seal relocated Mach-O files ad hoc, without a key or identity.
set -euo pipefail
: "${GPUI:?Path to Fabric host}" "${JSI:?Path to libjsi.dylib}" "${HERMES:?Path to libhermesvm.dylib}"
version=${1:-0.1.0-dev}
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+(-dev)?$ ]]
cd "$(dirname "$0")"
build=$(mktemp -d)
trap 'rm -rf "$build"' EXIT
app="$build/UiContext Showcase.app"
contents="$app/Contents"
mkdir -p "$contents"/{MacOS,Resources,Frameworks}
cp "$GPUI" "$contents/MacOS/Showcase"
cp "$JSI" "$HERMES" "$contents/Frameworks/"
cp dist/index.hbc "$contents/Resources/index.bundle"
cp ../../LICENSE "$contents/Resources/LICENSE"
for module in effect @effect/ui-native @react-native-gpui/core @react-native-gpui/hermes react-native react @formatjs/intl-*; do
  for dir in node_modules/$module; do
    mkdir -p "$contents/Resources/notices/${dir#node_modules/}"
    cp "$dir"/LICENSE* "$contents/Resources/notices/${dir#node_modules/}/"
  done
done
for file in "$contents"/{MacOS,Frameworks}/*; do
  chmod u+w "$file"
  lipo "$file" -verify_arch arm64
  while read -r path; do
    install_name_tool -delete_rpath "$path" "$file"
  done < <(otool -l "$file" | awk '/cmd LC_RPATH/{getline; getline; if ($2 ~ /^\//) print $2}')
  codesign --force --sign - "$file"
done
plutil -create xml1 "$contents/Info.plist"
for pair in CFBundleExecutable:Showcase CFBundleIdentifier:io.unknownlab.uicontext.showcase CFBundlePackageType:APPL CFBundleVersion:"${version%-dev}"; do
  plutil -insert "${pair%%:*}" -string "${pair#*:}" "$contents/Info.plist"
done
codesign --force --sign - "$app"
codesign --verify --deep --strict "$app"
hdiutil create -ov -format UDZO -volname 'UiContext Showcase' -srcfolder "$build" "dist/uicontext-showcase-$version-desktop-macos-arm64.dmg"
